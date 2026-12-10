"""Outreach send-queue dispatch runtime.

The public compatibility entrypoint still lives in ``api.admin_prospecting``.
This module owns the dispatcher body so worker/runtime code can move away from
the large admin route module without changing behavior.
"""
from __future__ import annotations

import os

from datetime import datetime
from typing import Any

from services.outreach_safety_service import (
    LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID,
    LOCALOS_B2B_EMAIL_SENDER_IDENTITY,
    LOCALOS_B2B_EMAIL_WORKSTREAM_TYPE,
    block_queue_item_after_preflight,
    count_localos_b2b_email_daily_activity,
    localos_b2b_email_daily_limit,
    localos_b2b_platform_campaign_ids,
    persist_preflight_result,
    record_sender_health_event,
    record_touch_learning_event,
    run_dispatch_preflight,
)


def _preflight_and_dispatch(p, item, *, author_reply_sync_started_at=None):
    """Native preflight plus permission/lifecycle fence across the provider call."""
    conn = p.get_db_connection()
    held = []
    try:
        cur = conn.cursor()
        queue_id = str(item.get("id") or "")
        preflight = run_dispatch_preflight(
            cur, queue_id, author_reply_sync_started_at=author_reply_sync_started_at)
        if preflight.get("allowed"):
            try:
                item = bind_preflight_dispatch_item(item, preflight)
            except ValueError as exc:
                preflight = {**preflight, "allowed": False, "reason_code": str(exc)}
        checked = preflight.get("item") or {}
        policy = checked.get("policy_json") or {}
        if preflight.get("allowed") and policy.get("approval_mode") == "ai_rules":
            from services.outreach_ai_authorization import load, AuthorizationBusy
            try:
                grant = load(cur, policy.get("ai_authorization_id"))
                if not grant:
                    preflight = {**preflight, "allowed": False, "reason_code": "ai_rules_authorization_revoked_or_changed"}
                else:
                    rules = grant["rules"]
                    process = rules["process"]
                    keys = [f"ai-outreach:{rules['sender_account_id']}:{process['type']}:{process['id']}"]
                    if process["type"] == "automation":
                        keys.append(f"agent-pause-fence:{process['id']}")
                    for key in keys:
                        cur.execute("SELECT pg_try_advisory_lock(hashtext(%s)) AS acquired", (key,))
                        if not (cur.fetchone() or {}).get("acquired"):
                            raise AuthorizationBusy("ai_rules_permission_busy")
                        held.append(key)
                    # Explicit final read under BOTH fences. The previous load
                    # also held process row locks, but do not rely on that detail
                    # for admission of an external action.
                    current = load(cur, policy.get("ai_authorization_id"), require_running=True)
                    if not current or str(current['id']) != str(grant['id']):
                        preflight = {**preflight, "allowed": False, "reason_code": "ai_rules_authorization_revoked_or_changed"}
            except AuthorizationBusy:
                preflight = {**preflight, "allowed": False, "reason_code": "ai_rules_permission_busy", "retryable": True}
        persist_preflight_result(cur, queue_id, preflight)
        if not preflight.get("allowed"):
            block_queue_item_after_preflight(cur, queue_id, preflight)
        # Persist the existing dispatch attempt before network I/O. Session
        # fences survive this commit but are ALWAYS released below, also on error.
        conn.commit()
        result = p._dispatch_outreach_queue_item(item) if preflight.get("allowed") else None
        return item, preflight, result
    finally:
        try:
            conn.rollback()
            if held:
                cur = conn.cursor()
                for key in reversed(held):
                    cur.execute("SELECT pg_advisory_unlock(hashtext(%s))", (key,))
        finally:
            conn.close()


def bind_preflight_dispatch_item(item: dict[str, Any], preflight: dict[str, Any]) -> dict[str, Any]:
    """Use freshly validated campaign bytes/recipient, never the claim snapshot."""
    checked = preflight.get("item") or {}
    approval_mode = (checked.get("policy_json") or {}).get("approval_mode")
    payload = preflight.get("validated_dispatch_payload")
    template_mode = approval_mode in {"author_template", "riderra_template"}
    error_prefix = approval_mode if template_mode else "campaign"
    if (not isinstance(payload, dict) or payload.get("id") != str(item.get("id") or "")
            or not payload.get("approved_text")):
        raise ValueError(f"{error_prefix}_dispatch_payload_missing")
    if template_mode:
        if not payload.get("email"):
            raise ValueError(f"{error_prefix}_dispatch_payload_missing")
    elif (payload.get("channel") not in {"email", "telegram", "vk"}
            or not payload.get("contact_value")):
        raise ValueError("campaign_dispatch_payload_missing")
    bound = {**item, **payload}
    bound.pop("sent_label", None)
    label = (checked.get("policy_json") or {}).get("sent_label")
    if label:
        bound["sent_label"] = label
    return bound


def _reconcile_riderra_followup_sent(cursor: Any, p: Any, *, queue_id: str, touch_id: str) -> None:
    """Set exactly one Riderra follow-up into its real post-send state.

    This is intentionally narrower than normal lifecycle reopening: only a
    record that reached the protected Riderra follow-up dispatcher may move
    from a system ``closed_lost/no_reply`` closure to ``waiting_reply``.  A
    human reply, refusal, or unresolved attention state leaves the row
    untouched.
    """
    cursor.execute(
        """
        SELECT q.sent_at, q.provider_message_id, c.id AS campaign_id, c.last_reply_at,
               c.policy_json, ws.id AS workstream_id
          FROM outreachsendqueue q
          JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
          JOIN outreach_campaigns c ON c.id=t.campaign_id
          JOIN lead_workstreams ws ON ws.id=c.workstream_id
         WHERE q.id=%s AND t.id=%s
           AND c.business_id='edbd961a-273f-4f15-836e-33aacc0aa0e3'
           AND c.policy_json->>'approval_mode'='riderra_followup'
         FOR UPDATE OF q, c, ws
        """,
        (queue_id, touch_id),
    )
    row = cursor.fetchone()
    if not row:
        return
    row = dict(row)
    # A final race with an inbound answer is never converted into a pending
    # follow-up task.  The normal reply sync owns the reply state instead.
    if row.get("last_reply_at") is not None:
        return
    cursor.execute(
        """
        UPDATE lead_workstreams ws
           SET status='contacted', lifecycle_status='waiting_reply',
               status_reason=NULL, selected_channel='email',
               last_contact_at=%s, last_contact_channel='email',
               last_contact_comment=NULL,
               next_action_at=%s + INTERVAL '4 days',
               next_step='Проверить ответ', state_changed_at=NOW(), updated_at=NOW()
         WHERE ws.id=%s
           AND ws.lifecycle_status='closed_lost'
           AND ws.status_reason='no_reply'
        """,
        (row.get("sent_at"), row.get("sent_at"), row["workstream_id"]),
    )
    if cursor.rowcount != 1:
        # The lifecycle changed after dispatch admission.  Preserve the
        # provider evidence but do not create a check task against a state we
        # no longer own.
        return
    # This profile owns a bound existing reply-check task.  The generic touch
    # projection is only an append-only note and may lack a room, so it is not
    # sufficient for an actual sent+four-days response check.
    cursor.execute("SAVEPOINT riderra_followup_yougile_projection")
    try:
        from services.riderra_followup_tracking_service import enqueue_confirmed_followup_response_check
        enqueue_confirmed_followup_response_check(cursor, queue_id=queue_id)
        cursor.execute("RELEASE SAVEPOINT riderra_followup_yougile_projection")
    except Exception as projection_error:
        cursor.execute("ROLLBACK TO SAVEPOINT riderra_followup_yougile_projection")
        cursor.execute("RELEASE SAVEPOINT riderra_followup_yougile_projection")
        cursor.execute(
            """
            INSERT INTO outreach_campaign_events(id,campaign_id,touch_id,event_type,reason_code,payload_json,created_at)
            VALUES(%s,%s,%s,'yougile_projection_failed','riderra_followup_postsend',%s,NOW())
            """,
            (str(p.uuid.uuid4()), row["campaign_id"], touch_id,
             p.Json({"error": str(projection_error)[:500], "queue_id": queue_id})),
        )


def dispatch_due_outreach_queue(
    batch_size: int = 20,
    batch_id: str | None = None,
    force_ready: bool = False,
    queue_id: str | None = None,
    campaign_only: bool = False,
    allowed_business_ids: list[str] | None = None,
    allow_platform: bool = False,
    allowed_platform_campaign_ids: list[str] | None = None,
    max_daily_outreach_batch: int | None = None,
    blocked_sender_ids: list[str] | None = None,
    author_reply_sync_started_at: datetime | None = None,
) -> dict[str, Any]:
    """Dispatch queued/retry outreach items to the configured outbound provider."""
    from api import admin_prospecting as p

    requested_batch_size = max(1, min(int(batch_size or 20), 200))
    safe_batch_size = requested_batch_size
    cohort_business_ids = sorted({
        str(item or "").strip()
        for item in (allowed_business_ids or [])
        if str(item or "").strip()
    })
    platform_campaign_ids = sorted({str(item).strip() for item in (allowed_platform_campaign_ids or []) if str(item).strip()})
    blocked_senders = sorted({
        str(item or "").strip()
        for item in (blocked_sender_ids or [])
        if str(item or "").strip()
    })
    if campaign_only and not allow_platform and not platform_campaign_ids and not cohort_business_ids:
        return {
            "success": True,
            "batch_id": batch_id,
            "queue_id": queue_id,
            "picked": 0,
            "sent": 0,
            "delivered": 0,
            "retry": 0,
            "dlq": 0,
            "failed": 0,
            "blocked": 0,
            "results": [],
            "reason_code": "dispatch_cohort_not_configured",
        }
    conn = p.get_db_connection()
    try:
        cur = conn.cursor()
        cur.execute(
            """
            SELECT COUNT(*) AS count
            FROM outreachsendqueue queue
            LEFT JOIN outreach_campaign_touches touch ON touch.id = queue.campaign_touch_id
            LEFT JOIN outreach_campaigns campaign ON campaign.id = touch.campaign_id
            LEFT JOIN lead_workstreams workstream ON workstream.id = queue.workstream_id
            LEFT JOIN prospectingleads lead ON lead.id = queue.lead_id
            LEFT JOIN creator_profiles creator
              ON lead.source_external_id = 'creator:' || creator.id::text
            WHERE queue.sent_at >= CURRENT_DATE
              AND queue.delivery_status IN (%s, %s)
              AND NOT COALESCE(
                  workstream.workstream_type = 'creator_collaboration'
                  AND campaign.sender_mode = 'localos_for_partner'
                  AND creator.id IS NOT NULL,
                  FALSE
              )
            """,
            (p.QUEUE_STATUS_SENT, p.QUEUE_STATUS_DELIVERED),
        )
        sent_row = cur.fetchone()
        sent_today = int(
            (sent_row.get("count") if hasattr(sent_row, "get") else sent_row[0] if sent_row else 0)
            or 0
        )
        supervised_daily_cap = max(
            1,
            min(
                int(max_daily_outreach_batch or os.getenv("OUTREACH_B2B_DAILY_LIMIT") or p.MAX_DAILY_OUTREACH_BATCH),
                300,
            ),
        )
        legacy_remaining = max(0, supervised_daily_cap - sent_today)
        author_only_due = legacy_remaining <= 0
        localos_extended_campaign_ids = sorted(
            set(platform_campaign_ids) & localos_b2b_platform_campaign_ids()
        )
        localos_extended_remaining = 0
        if localos_extended_campaign_ids:
            localos_extended_remaining = max(
                0,
                localos_b2b_email_daily_limit()
                - count_localos_b2b_email_daily_activity(cur),
            )
        if not author_only_due:
            safe_batch_size = min(requested_batch_size, legacy_remaining)
        elif (
            localos_extended_remaining
            and localos_b2b_email_daily_limit() > supervised_daily_cap
        ):
            # The query may also contain author/Riderra lanes. Bounding the
            # whole claim is conservative, but prevents a twenty-row claim
            # from parking nineteen LocalOS rows when only one slot remains.
            safe_batch_size = min(requested_batch_size, localos_extended_remaining)
        if localos_extended_campaign_ids and localos_extended_remaining:
            safe_batch_size = min(safe_batch_size, localos_extended_remaining)
        query = """
            WITH cohort_activity AS (
                SELECT
                    CASE
                      WHEN history_campaign.scope_type='platform' THEN 'platform'
                      WHEN history_campaign.scope_type='business' THEN 'business:' || history_campaign.business_id::text
                      ELSE 'legacy'
                    END AS cohort_key,
                    MAX(history.dispatch_started_at) AS last_dispatch_at
                FROM outreachsendqueue history
                LEFT JOIN outreach_campaign_touches history_touch ON history_touch.id=history.campaign_touch_id
                LEFT JOIN outreach_campaigns history_campaign ON history_campaign.id=history_touch.campaign_id
                WHERE history.dispatch_started_at IS NOT NULL
                GROUP BY 1
            ), candidates AS (
                SELECT
                    q.id,
                    COALESCE(q.next_retry_at,q.created_at) AS due_at,
                    CASE
                      WHEN candidate_campaign.scope_type='platform' THEN 'platform'
                      WHEN candidate_campaign.scope_type='business' THEN 'business:' || candidate_campaign.business_id::text
                      ELSE 'legacy'
                    END AS cohort_key
                FROM outreachsendqueue q
                JOIN outreachsendbatches b ON b.id = q.batch_id
                LEFT JOIN outreach_campaign_touches candidate_touch ON candidate_touch.id=q.campaign_touch_id
                LEFT JOIN outreach_campaigns candidate_campaign ON candidate_campaign.id=candidate_touch.campaign_id
                WHERE b.status = %s
                  AND (q.scheduled_at IS NULL OR q.scheduled_at <= NOW())
                  AND NOT EXISTS (
                      SELECT 1 FROM outreach_suppressions s
                      WHERE s.lead_id = q.lead_id
                        AND (s.workstream_id IS NULL OR s.workstream_id = q.workstream_id)
                        AND (s.expires_at IS NULL OR s.expires_at > NOW())
                  )
                  AND NOT EXISTS (
                      SELECT 1
                      FROM outreachsendqueue previous
                      WHERE previous.lead_id = q.lead_id
                        AND previous.id <> q.id
                        -- Picking may defer to the protected final preflight only
                        -- for a declared failed-route replacement. Final preflight
                        -- revalidates the live closed grant and exact bounce proof.
                        AND previous.id::text <> ALL(CASE WHEN candidate_campaign.business_id='edbd961a-273f-4f15-836e-33aacc0aa0e3' AND candidate_campaign.policy_json->>'approval_mode'='riderra_template' AND candidate_campaign.policy_json->'riderra_template_record'->'bounce_recovery'='{"campaign_id":"3e1d01c6-310a-4403-9e6c-e35b99a3862b","queue_id":"8479c5ee-75c5-4298-ac19-87e8fa56abd9","lead_id":"5222c1cd-e75e-403f-9ec4-d64c97268087","workstream_id":"aa9851fe-1a87-4016-a4ae-8db7c8741637","old_recipient":"reservations@belkatours.ma","original_recipient":"contact@belkatours.ma","recipient":"sales@belkatours-dmc.com","bounce_event_id":"provider-audit:gmail:1a1a0fec472d965e","failed_chain":[{"campaign_id":"f74757af-082d-409c-894e-c10ed1f91161","queue_id":"24e2f123-ff36-400f-8d80-03c116dd0d1d","old_recipient":"contact@belkatours.ma","provider_message_id":"<179369419018.1.11174360156881528901@gmail.com>","bounce_event_id":"provider-audit:gmail:1a1a081547d5c009"},{"campaign_id":"3e1d01c6-310a-4403-9e6c-e35b99a3862b","queue_id":"8479c5ee-75c5-4298-ac19-87e8fa56abd9","old_recipient":"reservations@belkatours.ma","provider_message_id":"<179370241039.1.3124682084326604359@gmail.com>","bounce_event_id":"provider-audit:gmail:1a1a0fec472d965e"}],"authorization_reference":"codex:01a080aa-f3ca-7fe2-8e8d-d560a9f634b7/2026-11-03-two-companies-round2-explicit-recovery"}'::jsonb THEN ARRAY['24e2f123-ff36-400f-8d80-03c116dd0d1d','8479c5ee-75c5-4298-ac19-87e8fa56abd9'] WHEN candidate_campaign.business_id='edbd961a-273f-4f15-836e-33aacc0aa0e3' AND candidate_campaign.policy_json->>'approval_mode'='riderra_template' AND candidate_campaign.policy_json->'riderra_template_record'->'bounce_recovery'='{"campaign_id":"dce0b490-7b5e-44d1-a877-dcc7363f8123","queue_id":"09439292-3e4b-4b97-8376-d85d2acaf899","lead_id":"c24bfb1b-1c91-49a7-b64a-10096d6deb4e","workstream_id":"81697a0a-2d0b-4fb0-907e-3764d16c6eca","old_recipient":"informes@aspem.org.pe","original_recipient":"info@aspemviajes.pe","recipient":"gerencia@aspemperu.org.pe","bounce_event_id":"email:5e9ce7db-44d1-49dc-9aed-b35ed7174089:all:29016","authorization_reference":"codex:01a080aa-f3ca-7fe2-8e8d-d560a9f634b7/2026-11-03-two-companies-round2-explicit-recovery","failed_chain":[{"campaign_id":"bf02836d-a006-45ff-bbea-0f637d255c34","queue_id":"8951a36b-06c9-441b-bc5d-8339acf2a5c1","old_recipient":"info@aspemviajes.pe","provider_message_id":"<179369410941.1.15470672734935104735@gmail.com>","bounce_event_id":"email:5e9ce7db-44d1-49dc-9aed-b35ed7174089:all:28872"},{"campaign_id":"dce0b490-7b5e-44d1-a877-dcc7363f8123","queue_id":"09439292-3e4b-4b97-8376-d85d2acaf899","old_recipient":"informes@aspem.org.pe","provider_message_id":"<179370316096.1.6370720289059742180@gmail.com>","bounce_event_id":"email:5e9ce7db-44d1-49dc-9aed-b35ed7174089:all:29016"}]}'::jsonb THEN ARRAY['8951a36b-06c9-441b-bc5d-8339acf2a5c1','09439292-3e4b-4b97-8376-d85d2acaf899'] ELSE ARRAY[COALESCE(CASE WHEN candidate_campaign.business_id='edbd961a-273f-4f15-836e-33aacc0aa0e3' AND candidate_campaign.policy_json->>'approval_mode'='riderra_template' THEN candidate_campaign.policy_json->'riderra_template_record'->'bounce_recovery'->>'queue_id' ELSE NULL END,'')] END)
                        AND previous.sent_at > NOW() - INTERVAL '12 hours'
                        AND previous.delivery_status IN ('sent', 'delivered')
                  )
                  AND (
                      q.campaign_touch_id IS NULL
                      OR EXISTS (
                          SELECT 1
                          FROM outreach_campaign_touches t
                          JOIN outreach_campaigns c ON c.id = t.campaign_id
                          WHERE t.id = q.campaign_touch_id
                            AND t.status IN ('approved', 'scheduled', 'queued')
                            AND c.status IN ('approved', 'active')
                      )
                  )
        """
        params: list[Any] = [p.BATCH_APPROVED]
        if batch_id:
            query += " AND q.batch_id = %s"
            params.append(batch_id)
        if queue_id:
            query += " AND q.id = %s"
            params.append(queue_id)
        if blocked_senders:
            placeholders = ",".join(["%s"] * len(blocked_senders))
            query += f" AND q.sender_account_id IS NOT NULL AND q.sender_account_id NOT IN ({placeholders})"
            params.extend(blocked_senders)
        if localos_extended_campaign_ids and not localos_extended_remaining:
            placeholders = ",".join(["%s"] * len(localos_extended_campaign_ids))
            query += f"""
                AND NOT EXISTS (
                    SELECT 1
                    FROM outreach_campaign_touches exhausted_touch
                    JOIN outreach_campaigns exhausted_campaign
                      ON exhausted_campaign.id = exhausted_touch.campaign_id
                    JOIN lead_workstreams exhausted_workstream
                      ON exhausted_workstream.id = q.workstream_id
                    JOIN outreach_sender_accounts exhausted_sender
                      ON exhausted_sender.id = q.sender_account_id
                    WHERE exhausted_touch.id = q.campaign_touch_id
                      AND q.channel = 'email'
                      AND q.sender_account_id = %s
                      AND exhausted_sender.scope_type = 'platform'
                      AND exhausted_sender.business_id IS NULL
                      AND exhausted_sender.channel = 'email'
                      AND lower(exhausted_sender.sender_identity) = %s
                      AND exhausted_workstream.workstream_type = %s
                      AND exhausted_campaign.scope_type = 'platform'
                      AND exhausted_campaign.business_id IS NULL
                      AND exhausted_campaign.id IN ({placeholders})
                )
            """
            params.extend(
                [
                    LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID,
                    LOCALOS_B2B_EMAIL_SENDER_IDENTITY,
                    LOCALOS_B2B_EMAIL_WORKSTREAM_TYPE,
                    *localos_extended_campaign_ids,
                ]
            )
        if author_only_due:
            localos_extended_clause = ""
            localos_extended_params: list[Any] = []
            if (
                localos_extended_remaining
                and localos_extended_campaign_ids
                and localos_b2b_email_daily_limit() > supervised_daily_cap
            ):
                placeholders = ",".join(["%s"] * len(localos_extended_campaign_ids))
                localos_extended_clause = f"""
                        OR
                        (q.channel = 'email'
                         AND q.sender_account_id = %s
                         AND author_sender.id = %s
                         AND author_sender.scope_type = 'platform'
                         AND author_sender.business_id IS NULL
                         AND author_sender.channel = 'email'
                         AND lower(author_sender.sender_identity) = %s
                         AND author_workstream.workstream_type = %s
                         AND author_campaign.scope_type = 'platform'
                         AND author_campaign.business_id IS NULL
                         AND author_campaign.id IN ({placeholders}))
                """
                localos_extended_params = [
                    LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID,
                    LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID,
                    LOCALOS_B2B_EMAIL_SENDER_IDENTITY,
                    LOCALOS_B2B_EMAIL_WORKSTREAM_TYPE,
                    *localos_extended_campaign_ids,
                ]
            query += f"""
                AND EXISTS (
                    SELECT 1
                    FROM outreach_campaign_touches author_touch
                    JOIN outreach_campaigns author_campaign ON author_campaign.id = author_touch.campaign_id
                    JOIN lead_workstreams author_workstream ON author_workstream.id = q.workstream_id
                    JOIN prospectingleads author_lead ON author_lead.id = q.lead_id
                    LEFT JOIN outreach_sender_accounts author_sender ON author_sender.id = q.sender_account_id
                    LEFT JOIN creator_profiles author_creator
                      ON author_lead.source_external_id = 'creator:' || author_creator.id::text
                    WHERE author_touch.id = q.campaign_touch_id
                      AND (
                        (author_workstream.workstream_type = 'creator_collaboration'
                         AND author_campaign.sender_mode = 'localos_for_partner'
                         AND author_creator.id IS NOT NULL)
                        OR
                        (author_workstream.workstream_type = 'client_partnership'
                         AND author_campaign.business_id = 'edbd961a-273f-4f15-836e-33aacc0aa0e3'
                         AND author_campaign.policy_json->>'approval_mode' IN ('riderra_template','ai_rules'))
                        {localos_extended_clause}
                      )
                )
            """
            params.extend(localos_extended_params)
        if campaign_only:
            query += " AND q.campaign_touch_id IS NOT NULL"
            cohort_clauses: list[str] = []
            if allow_platform:
                cohort_clauses.append("campaign.scope_type = 'platform'")
            if not allow_platform and platform_campaign_ids:
                placeholders = ",".join(["%s"] * len(platform_campaign_ids))
                cohort_clauses.append(f"(campaign.scope_type = 'platform' AND campaign.id IN ({placeholders}))")
                params.extend(platform_campaign_ids)
            if cohort_business_ids:
                placeholders = ",".join(["%s"] * len(cohort_business_ids))
                cohort_clauses.append(
                    f"(campaign.scope_type = 'business' AND campaign.business_id IN ({placeholders}))"
                )
                params.extend(cohort_business_ids)
            query += f"""
                AND EXISTS (
                    SELECT 1
                    FROM outreach_campaign_touches cohort_touch
                    JOIN outreach_campaigns campaign ON campaign.id = cohort_touch.campaign_id
                    WHERE cohort_touch.id = q.campaign_touch_id
                      AND ({' OR '.join(cohort_clauses)})
                )
            """
        query += """
                  AND (
                    q.delivery_status = %s
        """
        params.append(p.QUEUE_STATUS_QUEUED)
        if force_ready:
            query += """
                    OR q.delivery_status = %s
            """
            params.append(p.QUEUE_STATUS_RETRY)
        else:
            query += """
                    OR (
                        q.delivery_status = %s
                        AND q.next_retry_at IS NOT NULL
                        AND q.next_retry_at <= NOW()
                    )
            """
            params.append(p.QUEUE_STATUS_RETRY)
        fairness_enabled = campaign_only and (len(cohort_business_ids) + (1 if allow_platform else 0)) > 1
        order_clause = (
            "candidate.cohort_rank ASC, activity.last_dispatch_at ASC NULLS FIRST, candidate.due_at ASC, candidate.id ASC"
            if fairness_enabled
            else "candidate.due_at ASC, candidate.id ASC"
        )
        query += f"""
                  )
            ), ranked_candidates AS (
                SELECT candidates.*,
                       ROW_NUMBER() OVER (PARTITION BY cohort_key ORDER BY due_at,id) AS cohort_rank
                FROM candidates
            ), due AS (
                SELECT q.id
                FROM outreachsendqueue q
                JOIN ranked_candidates candidate ON candidate.id=q.id
                LEFT JOIN cohort_activity activity ON activity.cohort_key=candidate.cohort_key
                ORDER BY {order_clause}
                LIMIT %s
                FOR UPDATE OF q SKIP LOCKED
            )
            UPDATE outreachsendqueue q
            SET delivery_status = %s,
                attempts = COALESCE(q.attempts, 0) + 1,
                last_attempt_at = NOW(),
                dispatch_started_at = NOW(),
                idempotency_key = COALESCE(q.idempotency_key, 'outreach:' || q.id::text),
                updated_at = NOW()
            FROM due
            WHERE q.id = due.id
            RETURNING q.id, q.batch_id, q.lead_id, q.draft_id, q.channel, q.delivery_status,
                      q.attempts, q.provider_message_id, q.error_text
        """
        params.extend(
            [
                safe_batch_size,
                p.QUEUE_STATUS_SENDING,
            ]
        )
        cur.execute(
            query,
            params,
        )
        claimed = [dict(row) for row in cur.fetchall()]
        if claimed:
            queue_ids = [str(row.get("id") or "") for row in claimed if str(row.get("id") or "")]
            if queue_ids:
                placeholders = ",".join(["%s"] * len(queue_ids))
                cur.execute(
                    f"""
                    SELECT
                        q.id,
                        q.sender_account_id,
                        q.campaign_touch_id,
                        q.idempotency_key,
                        q.dispatch_started_at,
                        q.scheduled_at,
                        touch.subject,
                        touch.message_brief_json AS email_message_brief,
                        contact.contact_type,
                        contact.normalized_value AS contact_value,
                        l.name AS lead_name,
                        l.phone,
                        COALESCE(contact.normalized_value, l.email) AS email,
                        l.telegram_url,
                        l.whatsapp_url,
                        l.selected_channel,
                        d.approved_text,
                        d.generated_text
                    FROM outreachsendqueue q
                    LEFT JOIN outreachmessagedrafts d ON d.id = q.draft_id
                    LEFT JOIN prospectingleads l ON l.id = q.lead_id
                    LEFT JOIN outreach_campaign_touches touch ON touch.id = q.campaign_touch_id
                    LEFT JOIN lead_contact_points contact ON contact.id = touch.contact_point_id
                    WHERE q.id IN ({placeholders})
                    """,
                    tuple(queue_ids),
                )
                detail_map = {str(row.get("id") or ""): dict(row) for row in cur.fetchall()}
                for row in claimed:
                    row_id = str(row.get("id") or "")
                    details = detail_map.get(row_id) or {}
                    row.update(
                        {
                            "lead_name": details.get("lead_name"),
                            "sender_account_id": details.get("sender_account_id"),
                            "campaign_touch_id": details.get("campaign_touch_id"),
                            "idempotency_key": details.get("idempotency_key"),
                            "dispatch_started_at": details.get("dispatch_started_at"),
                            "scheduled_at": details.get("scheduled_at"),
                            "subject": details.get("subject"),
                            "email_reply_context": (details.get("email_message_brief") or {}).get("email_reply_context"),
                            "contact_type": details.get("contact_type"),
                            "contact_value": details.get("contact_value"),
                            "phone": details.get("phone"),
                            "email": details.get("email"),
                            "telegram_url": details.get("telegram_url"),
                            "whatsapp_url": details.get("whatsapp_url"),
                            "selected_channel": details.get("selected_channel"),
                            "approved_text": details.get("approved_text"),
                            "generated_text": details.get("generated_text"),
                        }
                    )
        conn.commit()

        summary = {
            "success": True,
            "batch_id": batch_id,
            "queue_id": queue_id,
            "picked": len(claimed),
            "sent": 0,
            "delivered": 0,
            "retry": 0,
            "dlq": 0,
            "failed": 0,
            "blocked": 0,
            "results": [],
        }
        if not claimed:
            return summary

        for item in claimed:
            queue_id = str(item.get("id") or "")
            lead_id = str(item.get("lead_id") or "")
            attempt_no = int(item.get("attempts") or 1)
            item, preflight, dispatch_result = _preflight_and_dispatch(
                p, item, author_reply_sync_started_at=author_reply_sync_started_at)
            if not preflight.get("allowed"):
                summary["retry" if preflight.get("retryable") else "blocked"] += 1
                summary["results"].append({"queue_id": queue_id, "lead_id": lead_id,
                    "channel": item.get("channel"), "attempt_no": attempt_no,
                    "delivery_status": "retry" if preflight.get("retryable") else "blocked",
                    "reason_code": preflight.get("reason_code")})
                continue
            delivery_status = str(dispatch_result.get("delivery_status") or p.QUEUE_STATUS_FAILED).strip().lower()
            provider_message_id = dispatch_result.get("provider_message_id")
            provider_name = dispatch_result.get("provider_name")
            provider_account_id = dispatch_result.get("provider_account_id")
            recipient_kind = dispatch_result.get("recipient_kind")
            recipient_value = dispatch_result.get("recipient_value")
            error_code = str(dispatch_result.get("error_code") or "").strip().lower()
            error_text = str(dispatch_result.get("error_text") or "").strip()[:500] or None
            if error_code.endswith("send_uncertain"):
                error_text = f"{error_code}: {error_text or 'provider outcome requires verification'}"[:500]
            retryable = bool(dispatch_result.get("retryable", True))

            update_conn = p.get_db_connection()
            try:
                update_cur = update_conn.cursor()
                if delivery_status in {p.QUEUE_STATUS_SENT, p.QUEUE_STATUS_DELIVERED}:
                    update_cur.execute(
                        """
                        UPDATE outreachsendqueue
                        SET delivery_status = %s,
                            provider_message_id = %s,
                            provider_name = %s,
                            provider_account_id = %s,
                            recipient_kind = %s,
                            recipient_value = %s,
                            error_text = NULL,
                            sent_at = COALESCE(sent_at, NOW()),
                            next_retry_at = NULL,
                            dlq_at = NULL,
                            updated_at = NOW()
                        WHERE id = %s
                        """,
                        (
                            delivery_status,
                            provider_message_id,
                            provider_name,
                            provider_account_id,
                            recipient_kind,
                            recipient_value,
                            queue_id,
                        ),
                    )
                    update_cur.execute(
                        """
                        UPDATE prospectingleads
                        SET status = %s,
                            updated_at = NOW()
                        WHERE id = %s
                        """,
                        ("sent", lead_id),
                    )
                    if item.get("campaign_touch_id"):
                        update_cur.execute(
                            """
                            UPDATE outreach_campaign_touches
                            SET status = %s,
                                delivery_json = delivery_json || %s,
                                updated_at = NOW()
                            WHERE id = %s
                            """,
                            (
                                "delivered" if delivery_status == p.QUEUE_STATUS_DELIVERED else "sent",
                                p.Json({"provider_name": provider_name, "provider_message_id": provider_message_id}),
                                item["campaign_touch_id"],
                            ),
                        )
                        record_touch_learning_event(
                            update_cur,
                            touch_id=str(item["campaign_touch_id"]),
                            outcome_type="delivered" if delivery_status == p.QUEUE_STATUS_DELIVERED else "sent",
                            payload={
                                "provider_name": provider_name,
                                "provider_message_id": provider_message_id,
                            },
                        )
                        update_cur.execute(
                            """
                            INSERT INTO outreach_campaign_events (
                                id, campaign_id, touch_id, event_type, reason_code,
                                payload_json, created_at
                            )
                            SELECT %s, touch.campaign_id, touch.id,
                                   'dispatch_reply_race', 'provider_returned_after_reply',
                                   jsonb_build_object(
                                       'queue_id', queue.id,
                                       'dispatch_started_at', queue.dispatch_started_at,
                                       'reply_at', campaign.last_reply_at,
                                       'provider_message_id', %s
                                   ), NOW()
                            FROM outreachsendqueue queue
                            JOIN outreach_campaign_touches touch ON touch.id = queue.campaign_touch_id
                            JOIN outreach_campaigns campaign ON campaign.id = touch.campaign_id
                            WHERE queue.id = %s
                              AND campaign.last_reply_at IS NOT NULL
                              AND queue.dispatch_started_at IS NOT NULL
                              AND campaign.last_reply_at >= queue.dispatch_started_at
                            """,
                            (str(p.uuid.uuid4()), provider_message_id, queue_id),
                        )
                        update_cur.execute(
                            """
                            UPDATE outreach_campaigns c
                            SET status = 'completed', updated_at = NOW()
                            WHERE c.id = (
                                SELECT campaign_id FROM outreach_campaign_touches WHERE id = %s
                            )
                              AND c.status IN ('approved', 'active')
                              AND NOT EXISTS (
                                  SELECT 1 FROM outreach_campaign_touches t
                                  WHERE t.campaign_id = c.id
                                    AND t.status IN ('draft', 'approved', 'scheduled', 'queued', 'manual', 'paused')
                              )
                            """,
                            (item["campaign_touch_id"],),
                        )
                        update_cur.execute(
                            """
                            INSERT INTO outreach_campaign_events (
                                id, campaign_id, touch_id, event_type, payload_json, created_at
                            )
                            SELECT %s, campaign_id, id, 'touch_sent', %s, NOW()
                            FROM outreach_campaign_touches WHERE id = %s
                            """,
                            (
                                str(p.uuid.uuid4()),
                                p.Json({"provider_name": provider_name, "provider_message_id": provider_message_id}),
                                item["campaign_touch_id"],
                            ),
                        )
                        _reconcile_riderra_followup_sent(
                            update_cur,
                            p,
                            queue_id=queue_id,
                            touch_id=str(item["campaign_touch_id"]),
                        )
                        # Provider receipt must survive a temporary CRM/outbox
                        # failure. The existing minute hook repairs tracking only.
                        update_cur.execute("SAVEPOINT acquisition_sent_tracking")
                        try:
                            from services.riderra_acquisition_sent_tracking import reconcile_confirmed_acquisition_send
                            reconcile_confirmed_acquisition_send(update_cur, queue_id=queue_id)
                        except Exception:
                            update_cur.execute("ROLLBACK TO SAVEPOINT acquisition_sent_tracking")
                            print("[RIDERRA_ACQUISITION] sent_tracking_pending", flush=True)
                        finally:
                            update_cur.execute("RELEASE SAVEPOINT acquisition_sent_tracking")
                    if item.get("campaign_touch_id"):
                        update_cur.execute("SAVEPOINT sent_actions_projection")
                        try:
                            from services.outreach_sent_actions import track_sent_actions
                            track_sent_actions(update_cur, queue_id)
                            update_cur.execute("RELEASE SAVEPOINT sent_actions_projection")
                        except Exception:
                            update_cur.execute("ROLLBACK TO SAVEPOINT sent_actions_projection")
                            update_cur.execute("RELEASE SAVEPOINT sent_actions_projection")
                            from services.outreach_campaign_service import record_campaign_event
                            update_cur.execute("SELECT campaign_id FROM outreach_campaign_touches WHERE id=%s", (item["campaign_touch_id"],))
                            failed_tracking_campaign = update_cur.fetchone()["campaign_id"]
                            record_campaign_event(
                                update_cur, str(failed_tracking_campaign),
                                "sent_actions_sync_failed", actor_id=None,
                                touch_id=str(item["campaign_touch_id"]),
                                reason_code="TRACKING_REPAIR_REQUIRED",
                                payload={"queue_id": queue_id, "provider_message_id": provider_message_id},
                            )
                    if delivery_status == p.QUEUE_STATUS_DELIVERED:
                        summary["delivered"] += 1
                    else:
                        summary["sent"] += 1
                else:
                    retry_delay = p._outreach_retry_delay_for_attempt(attempt_no) if retryable else None
                    exhausted = (attempt_no >= p.OUTREACH_SEND_MAX_ATTEMPTS or retry_delay is None) and retryable
                    if not retryable:
                        next_status = p.QUEUE_STATUS_FAILED
                        next_retry_at = None
                        dlq_at_sql = "NULL"
                    elif exhausted:
                        next_status = p.QUEUE_STATUS_DLQ
                        next_retry_at = None
                        dlq_at_sql = "NOW()"
                        summary["dlq"] += 1
                    else:
                        next_status = p.QUEUE_STATUS_RETRY
                        next_retry_at = p.datetime.now(p.timezone.utc) + retry_delay
                        dlq_at_sql = "NULL"
                        summary["retry"] += 1
                    update_cur.execute(
                        f"""
                        UPDATE outreachsendqueue
                        SET delivery_status = %s,
                            provider_message_id = %s,
                            provider_name = %s,
                            provider_account_id = %s,
                            recipient_kind = %s,
                            recipient_value = %s,
                            error_text = %s,
                            next_retry_at = %s,
                            dlq_at = {dlq_at_sql},
                            updated_at = NOW()
                        WHERE id = %s
                        """,
                        (
                            next_status,
                            provider_message_id,
                            provider_name,
                            provider_account_id,
                            recipient_kind,
                            recipient_value,
                            error_text,
                            next_retry_at,
                            queue_id,
                        ),
                    )
                    update_cur.execute(
                        """
                        UPDATE prospectingleads
                        SET status = %s,
                            updated_at = NOW()
                        WHERE id = %s
                        """,
                        (p.CHANNEL_SELECTED, lead_id),
                    )
                    if item.get("campaign_touch_id"):
                        update_cur.execute(
                            """
                            INSERT INTO outreach_campaign_events (
                                id, campaign_id, touch_id, event_type, reason_code,
                                payload_json, created_at
                            )
                            SELECT %s, campaign_id, id, 'touch_delivery_failed', %s, %s, NOW()
                            FROM outreach_campaign_touches WHERE id = %s
                            """,
                            (
                                str(p.uuid.uuid4()), next_status,
                                p.Json({"error": error_text, "retryable": retryable, "attempt": attempt_no}),
                                item["campaign_touch_id"],
                            ),
                        )
                        if next_status in {p.QUEUE_STATUS_FAILED, p.QUEUE_STATUS_DLQ}:
                            update_cur.execute(
                                "UPDATE outreach_campaign_touches SET status = 'failed', delivery_json = delivery_json || %s, updated_at = NOW() WHERE id = %s",
                                (p.Json({"error": error_text, "queue_status": next_status}), item["campaign_touch_id"]),
                            )
                            record_touch_learning_event(
                                update_cur,
                                touch_id=str(item["campaign_touch_id"]),
                                outcome_type="delivery_failed",
                                payload={
                                    "error": error_text,
                                    "queue_status": next_status,
                                    "provider_name": provider_name,
                                },
                            )
                    if item.get("sender_account_id") and delivery_status not in {
                        p.QUEUE_STATUS_SENT,
                        p.QUEUE_STATUS_DELIVERED,
                    }:
                        error_lower = str(error_text or "").lower()
                        health_event_type = (
                            "auth_invalid" if any(token in error_lower for token in ("auth", "unauthorized", "session revoked"))
                            else "blocked" if any(token in error_lower for token in ("blocked", "banned"))
                            else "flood_wait" if "flood" in error_lower
                            else "rate_limit" if any(token in error_lower for token in ("rate limit", "too many requests", "429"))
                            else "bounce" if any(token in error_lower for token in ("bounce", "mailbox", "address rejected"))
                            else "delivery_failed"
                        )
                        flood_wait_seconds = 0
                        record_sender_health_event(
                            update_cur,
                            sender_account_id=str(item["sender_account_id"]),
                            event_type=health_event_type,
                            provider_code=str(provider_name or ""),
                            touch_id=str(item.get("campaign_touch_id") or "") or None,
                            metrics={"error": error_text, "flood_wait_seconds": flood_wait_seconds},
                        )
                    summary["failed"] += 1
                update_conn.commit()
            except Exception:
                update_conn.rollback()
                raise
            finally:
                update_conn.close()

            summary["results"].append(
                {
                    "queue_id": queue_id,
                    "lead_id": lead_id,
                    "channel": item.get("channel"),
                    "attempt_no": attempt_no,
                    "delivery_status": delivery_status,
                    "provider_message_id": provider_message_id,
                    "provider_name": provider_name,
                    "provider_account_id": provider_account_id,
                    "recipient_kind": recipient_kind,
                    "recipient_value": recipient_value,
                    "error_text": error_text,
                }
            )
            if len(claimed) > 1 and queue_id != str(claimed[-1].get("id") or ""):
                delay_seconds = p.random.uniform(p.OUTREACH_SEND_DELAY_MIN_SEC, p.OUTREACH_SEND_DELAY_MAX_SEC)
                health_status = str((preflight.get("item") or {}).get("health_status") or "healthy")
                if health_status == "degraded":
                    delay_seconds *= 2.0
                elif health_status == "warning":
                    delay_seconds *= 1.5
                if delay_seconds > 0:
                    p.time.sleep(delay_seconds)
        return summary
    finally:
        conn.close()
