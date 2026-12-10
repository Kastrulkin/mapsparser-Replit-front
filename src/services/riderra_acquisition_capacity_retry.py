"""Safely resume capacity-paused Riderra acquisition queue items.

This is maintenance for existing native queue rows, not a dispatcher.  It only
releases a pause that was durably proven to happen in native preflight before
provider I/O.  The normal dispatcher performs the complete preflight again.
"""
from __future__ import annotations

import uuid
from collections import Counter
from typing import Any

from psycopg2.extras import Json

from services.riderra_template_authorization_service import BUSINESS_ID


CAPACITY_REASONS = frozenset({
    "riderra_daily_limit_reached",
    "sender_daily_limit_reached",
})
MAX_RETRY_ITEMS = 20
MAX_ATTENTION_SCAN_ITEMS = 200


def _bounded_limit(value: int) -> int:
    requested = value if type(value) is int else 1
    return max(1, min(requested, MAX_RETRY_ITEMS))


def _bounded_attention_limit(value: int) -> int:
    requested = value if type(value) is int else 1
    return max(1, min(requested, MAX_ATTENTION_SCAN_ITEMS))


def _candidate_rows(cursor: Any, limit: int, *, lock: bool) -> list[dict[str, Any]]:
    lock_clause = "FOR UPDATE OF q, t, c SKIP LOCKED" if lock else ""
    cursor.execute(
        """
        SELECT q.id AS queue_id, q.sender_account_id, q.dispatch_started_at,
               q.preflight_reason AS queue_preflight_reason,
               q.error_text AS queue_error_text, q.lead_id, q.workstream_id,
               q.recipient_key AS queue_recipient_key,
               t.id AS touch_id, t.campaign_id, t.preflight_reason AS touch_preflight_reason,
               c.policy_json, c.approved_snapshot_hash, c.last_reply_at,
               c.recipient_key AS campaign_recipient_key,
               j.id AS continuation_job_id, j.payload_json AS outreach_config,
               j.result_json AS continuation_state, j.user_id AS actor_user_id,
               r.id AS automation_run_id, r.blueprint_id,
               r.blueprint_version_id, v.runtime_config_json,
               sender.status AS sender_status, sender.health_status,
               sender.outreach_enabled AS sender_outreach_enabled,
               sender.capabilities_json AS sender_capabilities
        FROM outreachsendqueue q
        JOIN outreachsendbatches batch ON batch.id = q.batch_id AND batch.status = 'approved'
        JOIN outreach_campaign_touches t ON t.id = q.campaign_touch_id
        JOIN outreach_campaigns c ON c.id = t.campaign_id
        JOIN outreachmessagedrafts draft
          ON draft.id = q.draft_id
         AND draft.id::text = t.draft_id::text
         AND draft.status = 'approved'
         AND draft.approved_text = t.generated_text
         AND draft.generated_text = t.generated_text
        JOIN lead_workstreams ws
          ON ws.id = q.workstream_id
         AND ws.id = c.workstream_id
         AND ws.client_business_id = %s
         AND ws.workstream_type = 'client_partnership'
        JOIN operator_async_jobs j
          ON j.id = c.policy_json->>'continuation_job_id'
         AND j.business_id = c.business_id
         AND j.kind = 'outreach_continue'
         AND j.status IN ('queued', 'running', 'completed')
        JOIN agent_runs r
          ON r.id::text = j.result_json->>'agent_run_id'
         AND r.business_id = c.business_id
        JOIN agent_blueprints b
          ON b.id = r.blueprint_id
         AND b.business_id = r.business_id
         AND b.status = 'active'
         AND b.metadata_json->>'active_version_id' = r.blueprint_version_id
        JOIN agent_blueprint_versions v
          ON v.id = r.blueprint_version_id
         AND v.blueprint_id = b.id
         AND v.execution_mode = 'scheduled'
         AND v.trigger IN ('schedule.daily', 'schedule.weekly')
         AND jsonb_exists(v.capability_allowlist_json, 'outreach.continue')
         AND v.runtime_config_json->'riderra_acquisition'->>'schema' = 'riderra_acquisition_v1'
         AND j.result_json->'riderra_acquisition' = v.runtime_config_json->'riderra_acquisition'
        JOIN agent_trigger_run_links trigger_link
          ON trigger_link.run_id = r.id
         AND trigger_link.blueprint_id = b.id
         AND trigger_link.blueprint_version_id = v.id
         AND trigger_link.status = 'run_started'
        JOIN agent_trigger_events trigger_event
          ON trigger_event.id = trigger_link.trigger_event_id
         AND trigger_event.business_id = r.business_id
         AND trigger_event.blueprint_id = b.id
         AND trigger_event.blueprint_version_id = v.id
         AND trigger_event.run_id = r.id
         AND trigger_event.source = 'scheduler'
         AND trigger_event.event_type = v.trigger
         AND trigger_event.status = 'run_started'
        JOIN outreach_sender_accounts sender
          ON sender.id = q.sender_account_id
         AND sender.status = 'connected'
         AND COALESCE(sender.health_status, 'healthy') NOT IN ('paused', 'blocked')
         AND sender.outreach_enabled = TRUE
         AND sender.capabilities_json->>'direct_send' = 'true'
         AND sender.capabilities_json->>'reply_sync' = 'true'
        WHERE c.business_id = %s
          AND c.status = 'paused'
          AND c.approved_at IS NOT NULL
          AND NULLIF(c.approved_snapshot_hash, '') IS NOT NULL
          AND c.policy_json->>'approval_mode' = 'ai_rules'
          AND NULLIF(c.policy_json->>'ai_authorization_id', '') IS NOT NULL
          AND NULLIF(c.policy_json->>'continuation_job_id', '') IS NOT NULL
          AND j.result_json->'campaign_results'->(c.workstream_id::text)->>'campaign_id' = c.id::text
          AND t.status = 'paused'
          AND t.channel = 'email'
          AND t.sequence_index = 0
          AND t.approved_text = t.generated_text
          AND q.delivery_status = 'paused'
          AND q.sent_at IS NULL
          AND NULLIF(q.provider_message_id, '') IS NULL
          AND q.dispatch_started_at IS NOT NULL
          AND lower(COALESCE(q.error_text, '')) NOT LIKE '%%send_uncertain%%'
          AND q.preflight_reason IN ('riderra_daily_limit_reached', 'sender_daily_limit_reached')
          AND q.error_text = q.preflight_reason
          AND t.preflight_reason = q.preflight_reason
          AND c.stop_reason = q.preflight_reason
          AND c.needs_attention_reason = q.preflight_reason
          AND c.last_reply_at IS NULL
          AND EXISTS (
              SELECT 1
              FROM outreach_campaign_events proof
              WHERE proof.campaign_id = c.id
                AND proof.touch_id = t.id
                AND proof.event_type = 'touch_preflight_blocked'
                AND proof.reason_code = q.preflight_reason
                AND proof.created_at >= q.dispatch_started_at
          )
          AND NOT EXISTS (
              SELECT 1 FROM outreach_inbound_events inbound
              WHERE inbound.lead_id = q.lead_id
                AND (inbound.is_human = TRUE
                     OR inbound.stops_campaign = TRUE
                     OR inbound.classification IN ('bounce', 'permanent_delivery_failure'))
          )
          AND NOT EXISTS (
              SELECT 1 FROM outreach_suppressions suppression
              WHERE (suppression.expires_at IS NULL OR suppression.expires_at > NOW())
                AND (
                    suppression.lead_id = q.lead_id
                    OR suppression.workstream_id = q.workstream_id
                    OR (NULLIF(suppression.recipient_key, '') IS NOT NULL
                        AND suppression.recipient_key IN (q.recipient_key, c.recipient_key))
                )
          )
        ORDER BY q.created_at, q.id
        LIMIT %s
        """ + lock_clause,
        (BUSINESS_ID, BUSINESS_ID, limit),
    )
    return [dict(row) for row in cursor.fetchall()]


def _sender_remaining(cursor: Any, sender_account_id: str, daily_limit: int) -> int:
    cursor.execute(
        """
        SELECT COUNT(*) AS reserved
        FROM outreachsendqueue
        WHERE sender_account_id = %s
          AND COALESCE(sent_at, dispatch_started_at, scheduled_at, created_at) >= CURRENT_DATE
          AND (
              delivery_status IN ('queued', 'sending', 'sent', 'delivered')
              OR lower(COALESCE(error_text, '')) LIKE '%%send_uncertain%%'
              OR sent_at IS NOT NULL
          )
        """,
        (sender_account_id,),
    )
    row = dict(cursor.fetchone() or {})
    reserved = row.get("reserved")
    if type(reserved) is not int:
        return 0
    return max(0, max(1, daily_limit) - reserved)


def _campaign_and_touches(
    cursor: Any,
    campaign_id: str,
    *,
    lock: bool,
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    lock_clause = " FOR UPDATE" if lock else ""
    cursor.execute(
        "SELECT * FROM outreach_campaigns WHERE id = %s" + lock_clause,
        (campaign_id,),
    )
    campaign = dict(cursor.fetchone() or {})
    cursor.execute(
        "SELECT * FROM outreach_campaign_touches WHERE campaign_id = %s ORDER BY sequence_index" + lock_clause,
        (campaign_id,),
    )
    return campaign, [dict(row) for row in cursor.fetchall()]


def _reactivate(cursor: Any, row: dict[str, Any], reason: str) -> bool:
    cursor.execute(
        """
        WITH queue_update AS (
            UPDATE outreachsendqueue
            SET delivery_status = 'queued', error_text = NULL,
                preflight_at = NULL, preflight_reason = NULL,
                next_retry_at = NULL, dispatch_started_at = NULL,
                scheduled_at = NOW(), updated_at = NOW()
            WHERE id = %s AND delivery_status = 'paused'
              AND sent_at IS NULL AND NULLIF(provider_message_id, '') IS NULL
              AND error_text = %s AND preflight_reason = %s
              AND lower(COALESCE(error_text, '')) NOT LIKE '%%send_uncertain%%'
              AND EXISTS (
                  SELECT 1
                  FROM outreach_campaign_touches current_touch
                  JOIN outreach_campaigns current_campaign
                    ON current_campaign.id = current_touch.campaign_id
                  WHERE current_touch.id = %s
                    AND current_touch.campaign_id = %s
                    AND current_touch.status = 'paused'
                    AND current_touch.preflight_reason = %s
                    AND current_campaign.status = 'paused'
                    AND current_campaign.stop_reason = %s
                    AND current_campaign.needs_attention_reason = %s
              )
            RETURNING id
        ), touch_update AS (
            UPDATE outreach_campaign_touches
            SET status = 'scheduled', preflight_at = NULL,
                preflight_reason = NULL, updated_at = NOW()
            WHERE id = %s AND status = 'paused' AND preflight_reason = %s
              AND EXISTS (SELECT 1 FROM queue_update)
            RETURNING id
        ), campaign_update AS (
            UPDATE outreach_campaigns
            SET status = 'approved', stop_reason = NULL,
                needs_attention_reason = NULL, updated_at = NOW()
            WHERE id = %s AND status = 'paused'
              AND stop_reason = %s AND needs_attention_reason = %s
              AND EXISTS (SELECT 1 FROM touch_update)
            RETURNING id
        )
        SELECT EXISTS(SELECT 1 FROM queue_update) AS queue_updated,
               EXISTS(SELECT 1 FROM touch_update) AS touch_updated,
               EXISTS(SELECT 1 FROM campaign_update) AS campaign_updated
        """,
        (
            row["queue_id"], reason, reason,
            row["touch_id"], row["campaign_id"], reason, reason, reason,
            row["touch_id"], reason,
            row["campaign_id"], reason, reason,
        ),
    )
    updated = dict(cursor.fetchone() or {})
    if not all(updated.get(key) for key in ("queue_updated", "touch_updated", "campaign_updated")):
        return False
    cursor.execute(
        """
        INSERT INTO outreach_campaign_events(
            id, campaign_id, touch_id, event_type, reason_code, payload_json, created_at
        ) VALUES (%s, %s, %s, 'capacity_retry_queued', %s, %s, NOW())
        """,
        (
            str(uuid.uuid4()), row["campaign_id"], row["touch_id"], reason,
            Json({"queue_id": str(row["queue_id"]), "external_dispatch_performed": False}),
        ),
    )
    return True


def _mark_attention(cursor: Any, row: dict[str, Any], reason: str) -> None:
    """Remove a non-retryable row from the capacity lane without unpausing it."""
    cursor.execute(
        """
        UPDATE outreach_campaigns
        SET stop_reason = %s, needs_attention_reason = %s, updated_at = NOW()
        WHERE id = %s AND status = 'paused'
          AND stop_reason IN ('riderra_daily_limit_reached', 'sender_daily_limit_reached')
          AND needs_attention_reason IN ('riderra_daily_limit_reached', 'sender_daily_limit_reached')
        """,
        (reason, reason, row["campaign_id"]),
    )


def _validated_candidate(
    cursor: Any,
    row: dict[str, Any],
    *,
    lock: bool,
) -> tuple[dict[str, Any] | None, str]:
    """Apply the identical reviewed-version and campaign proof in both callers."""
    reason = str(row.get("queue_preflight_reason") or "")
    if reason not in CAPACITY_REASONS:
        return None, "capacity_proof_changed"
    runtime = row.get("runtime_config_json") or {}
    outreach_config = runtime.get("outreach_config")
    acquisition = runtime.get("riderra_acquisition")
    from services import riderra_acquisition_automation as acquisition_service

    try:
        acquisition_service.validate_persisted(
            acquisition,
            outreach_config,
            business_id=BUSINESS_ID,
        )
    except (TypeError, ValueError):
        return None, "reviewed_automation_changed"
    if acquisition.get("relationship_role") == "buyer":
        refresh_pricebook = getattr(acquisition_service, "ensure_current_pricebook", None)
        if not callable(refresh_pricebook):
            return None, "pricebook_refresh_unavailable"
        try:
            # False means the canonical snapshot was already fresh; only an
            # exception is a refresh failure.  This never sends outreach.
            refresh_pricebook(
                cursor,
                acquisition=acquisition,
                config=outreach_config,
                actor_id=str(row.get("actor_user_id") or ""),
            )
        except (PermissionError, RuntimeError, TypeError, ValueError):
            return None, "pricebook_refresh_unavailable"
    campaign, touches = _campaign_and_touches(
        cursor,
        str(row["campaign_id"]),
        lock=lock,
    )
    from services.outreach_safety_service import approval_snapshot_hash

    if (
        len(touches) != 1
        or approval_snapshot_hash(campaign, touches) != campaign.get("approved_snapshot_hash")
    ):
        return None, "approval_snapshot_changed"
    policy = campaign.get("policy_json") or {}
    from services.outreach_ai_authorization import AuthorizationBusy
    from services.outreach_ai_campaigns import validate

    try:
        grant = validate(
            cursor,
            campaign=campaign,
            touches=touches,
            authorization_id=str(policy.get("ai_authorization_id") or ""),
            job_id=str(policy.get("continuation_job_id") or ""),
        )
    except AuthorizationBusy:
        return None, "ai_rules_permission_busy"
    if not grant:
        return None, "ai_rules_revoked_or_changed"
    grant_limit = (grant.get("rules") or {}).get("daily_limit")
    policy_limit = policy.get("daily_limit")
    if (
        type(grant_limit) is not int
        or grant_limit < 1
        or type(policy_limit) is not int
        or policy_limit < 1
    ):
        return None, "sender_daily_limit_invalid"
    return {
        "grant": grant,
        "campaign": campaign,
        "touches": touches,
        "effective_sender_daily_limit": min(grant_limit, policy_limit),
    }, ""


def safe_capacity_wait_campaign_ids(
    cursor: Any,
    *,
    limit: int = MAX_ATTENTION_SCAN_ITEMS,
) -> list[str]:
    """Return only capacity waits proven safe enough to omit from attention.

    This does not mutate queue, touch, campaign, or authorization state and
    performs no capacity reservation or dispatch.  The shared validation may
    refresh canonical price-book evidence before checking the existing grant.
    It remains useful while today's sending capacity is zero.
    """
    candidates = _candidate_rows(
        cursor,
        _bounded_attention_limit(limit),
        lock=False,
    )
    safe_ids: list[str] = []
    for row in candidates:
        validated, _ = _validated_candidate(cursor, row, lock=False)
        if validated:
            campaign_id = str(row.get("campaign_id") or "")
            if campaign_id and campaign_id not in safe_ids:
                safe_ids.append(campaign_id)
    return safe_ids


def retry_capacity_paused_acquisition(cursor: Any, *, limit: int = MAX_RETRY_ITEMS) -> dict[str, Any]:
    """Return proven pre-SMTP capacity pauses to the existing native queue."""
    bounded_limit = _bounded_limit(limit)
    cursor.execute(
        "SELECT pg_advisory_xact_lock(hashtext(%s))",
        ("riderra:buyer-daily:Europe/Moscow",),
    )
    from services.riderra_systematic_outreach_service import remaining_daily_capacity

    available = remaining_daily_capacity(cursor)
    if available < 1:
        return {
            "considered": 0,
            "requeued": 0,
            "remaining_daily_capacity": 0,
            "external_dispatch_performed": False,
        }

    candidates = _candidate_rows(cursor, min(bounded_limit, available), lock=True)

    skipped: Counter[str] = Counter()
    requeued: list[str] = []
    for row in candidates:
        reason = str(row.get("queue_preflight_reason") or "")
        validated, invalid_reason = _validated_candidate(cursor, row, lock=True)
        if not validated:
            skipped[invalid_reason] += 1
            if invalid_reason not in {"capacity_proof_changed", "ai_rules_permission_busy"}:
                _mark_attention(cursor, row, invalid_reason)
            continue
        sender_id = str(row.get("sender_account_id") or "")
        effective_limit = validated["effective_sender_daily_limit"]
        if _sender_remaining(cursor, sender_id, effective_limit) < 1:
            skipped["sender_daily_limit_reached"] += 1
            continue
        if _reactivate(cursor, row, reason):
            available -= 1
            requeued.append(str(row["queue_id"]))
        else:
            skipped["state_changed"] += 1
        if available < 1:
            break
    return {
        "considered": len(candidates),
        "requeued": len(requeued),
        "queue_ids": requeued,
        "remaining_daily_capacity": available,
        "skipped": dict(skipped),
        "external_dispatch_performed": False,
    }
