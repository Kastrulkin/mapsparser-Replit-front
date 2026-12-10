"""Project confirmed Riderra acquisition sends into CRM and task tracking.

This module never dispatches a message.  It accepts only a native provider
receipt already recorded by the sole dispatcher and can be replayed safely by
the existing maintenance tick.
"""
from __future__ import annotations

import hashlib
import uuid
from typing import Any

from psycopg2.extras import Json

from services.riderra_template_authorization_service import BUSINESS_ID, SENDER_ACCOUNT_ID


MAX_PENDING_ITEMS = 20
SUCCESS_EVENT = "riderra_acquisition_sent_tracked"
ATTEMPT_EVENT = "riderra_acquisition_sent_tracking_attempt"
TRACKING_BLOCKER = "riderra_acquisition_sent_tracking_pending"


def _bounded_limit(value: int) -> int:
    requested = value if type(value) is int else 1
    return max(1, min(requested, MAX_PENDING_ITEMS))


def _load_confirmed_send(cursor: Any, queue_id: str, *, lock: bool) -> dict[str, Any]:
    lock_clause = "FOR UPDATE OF q" if lock else ""
    cursor.execute(
        """
        SELECT q.id AS queue_id, q.lead_id, q.workstream_id, q.channel,
               q.sender_account_id, q.provider_message_id, q.sent_at,
               q.delivery_status, q.recipient_key AS queue_recipient_key,
               t.id AS touch_id, t.campaign_id, t.sequence_index,
               t.generated_text, t.approved_text,
               c.policy_json, c.room_id, c.last_reply_at,
               c.recipient_key AS campaign_recipient_key,
               ws.status AS workstream_status,
               ws.lifecycle_status, ws.workstream_type,
               lead.name AS lead_name,
               job.id AS continuation_job_id, job.user_id AS actor_user_id,
               job.payload_json AS outreach_config,
               run.id AS automation_run_id, run.blueprint_id,
               run.blueprint_version_id, version.runtime_config_json
        FROM outreachsendqueue q
        JOIN outreach_campaign_touches t ON t.id = q.campaign_touch_id
        JOIN outreach_campaigns c
          ON c.id = t.campaign_id
         AND c.lead_id = q.lead_id
         AND c.id::text = (
             SELECT event.campaign_id::text
             FROM outreach_campaign_events event
             WHERE event.campaign_id = c.id
               AND event.touch_id = t.id
               AND event.event_type = 'touch_sent'
               AND event.payload_json->>'provider_message_id' = q.provider_message_id
             ORDER BY event.created_at DESC
             LIMIT 1
         )
        JOIN lead_workstreams ws
          ON ws.id = q.workstream_id
         AND ws.id = c.workstream_id
         AND ws.lead_id = q.lead_id
         AND ws.client_business_id = %s
         AND ws.workstream_type = 'client_partnership'
        JOIN prospectingleads lead ON lead.id = q.lead_id
        JOIN operator_async_jobs job
          ON job.id = c.policy_json->>'continuation_job_id'
         AND job.business_id = c.business_id
         AND job.kind = 'outreach_continue'
        JOIN agent_runs run
          ON run.id::text = job.result_json->>'agent_run_id'
         AND run.business_id = c.business_id
        JOIN agent_blueprints blueprint
          ON blueprint.id = run.blueprint_id
         AND blueprint.business_id = run.business_id
        JOIN agent_blueprint_versions version
          ON version.id = run.blueprint_version_id
         AND version.blueprint_id = blueprint.id
         AND version.execution_mode = 'scheduled'
         AND version.trigger IN ('schedule.daily', 'schedule.weekly')
         AND jsonb_exists(version.capability_allowlist_json, 'outreach.continue')
         AND version.runtime_config_json->'riderra_acquisition'->>'schema' = 'riderra_acquisition_v1'
         AND job.result_json->'riderra_acquisition' = version.runtime_config_json->'riderra_acquisition'
        JOIN agent_trigger_run_links trigger_link
          ON trigger_link.run_id = run.id
         AND trigger_link.blueprint_id = blueprint.id
         AND trigger_link.blueprint_version_id = version.id
         AND trigger_link.status = 'run_started'
        JOIN agent_trigger_events trigger_event
          ON trigger_event.id = trigger_link.trigger_event_id
         AND trigger_event.business_id = run.business_id
         AND trigger_event.blueprint_id = blueprint.id
         AND trigger_event.blueprint_version_id = version.id
         AND trigger_event.run_id = run.id
         AND trigger_event.source = 'scheduler'
         AND trigger_event.event_type = version.trigger
         AND trigger_event.status = 'run_started'
        WHERE q.id = %s
          AND q.sender_account_id = %s
          AND q.delivery_status IN ('sent', 'delivered')
          AND q.sent_at IS NOT NULL
          AND NULLIF(q.provider_message_id, '') IS NOT NULL
          AND q.channel = 'email'
          AND t.channel = 'email'
          AND t.sequence_index = 0
          AND c.business_id = %s
          AND c.policy_json->>'approval_mode' = 'ai_rules'
          AND NULLIF(c.policy_json->>'ai_authorization_id', '') IS NOT NULL
          AND NULLIF(c.policy_json->>'continuation_job_id', '') IS NOT NULL
          AND job.result_json->'campaign_results'->(c.workstream_id::text)->>'campaign_id' = c.id::text
        LIMIT 1
        """ + lock_clause,
        (BUSINESS_ID, queue_id, SENDER_ACCOUNT_ID, BUSINESS_ID),
    )
    row = cursor.fetchone()
    return dict(row) if row else {}


def _already_tracked(cursor: Any, row: dict[str, Any]) -> bool:
    cursor.execute(
        """
        SELECT 1
        FROM outreach_campaign_events
        WHERE campaign_id = %s AND touch_id = %s
          AND event_type = %s
          AND payload_json->>'queue_id' = %s
          AND payload_json->>'provider_message_id' = %s
        LIMIT 1
        """,
        (
            row["campaign_id"], row["touch_id"], SUCCESS_EVENT,
            row["queue_id"], row["provider_message_id"],
        ),
    )
    return cursor.fetchone() is not None


def _ensure_room(cursor: Any, row: dict[str, Any]) -> dict[str, Any]:
    cursor.execute(
        """SELECT id FROM sales_rooms
           WHERE workstream_id = %s AND business_id IS DISTINCT FROM %s
           ORDER BY created_at LIMIT 1""",
        (row["workstream_id"], BUSINESS_ID),
    )
    if cursor.fetchone():
        raise RuntimeError("riderra_acquisition_sales_room_business_mismatch")
    cursor.execute(
        """SELECT id, slug FROM sales_rooms
           WHERE workstream_id = %s AND business_id = %s
           ORDER BY created_at LIMIT 1""",
        (row["workstream_id"], BUSINESS_ID),
    )
    existing = cursor.fetchone()
    if existing:
        room = dict(existing)
        cursor.execute(
            "UPDATE outreach_campaigns SET room_id = %s WHERE id = %s",
            (room["id"], row["campaign_id"]),
        )
        return room
    from services.outreach_relationship_service import prepare_private_room

    room = prepare_private_room(
        cursor,
        campaign_id=row["campaign_id"],
        preview={
            "lead_id": row["lead_id"],
            "workstream_id": row["workstream_id"],
            "sender_mode": "client_business",
            "decision": {},
            "evidence": [],
            "selected_offer": {},
            "selected_trust": {},
        },
        context={
            "client_business_id": BUSINESS_ID,
            "lead_name": row.get("lead_name") or "Riderra outreach contact",
            "workstream_type": row.get("workstream_type") or "client_partnership",
            "partnership_match": {},
        },
        user_id=row["actor_user_id"],
    )
    if not room or not room.get("id"):
        raise RuntimeError("riderra_acquisition_sales_room_unavailable")
    return room


def _record_room_message(cursor: Any, row: dict[str, Any], room_id: str) -> None:
    idempotency_key = (
        f"riderra-acquisition:{row['queue_id']}:{row['provider_message_id']}"
    )
    body = row.get("approved_text") or row.get("generated_text") or ""
    cursor.execute(
        """
        INSERT INTO sales_room_messages (
            id, room_id, author_type, body_text, direction, source_channel,
            provider_event_id, campaign_id, campaign_touch_id, delivery_status,
            occurred_at, delivered_at, idempotency_key, accepted_at, processed_at,
            content_sha256, archive_status, content_retention_until,
            metadata_retention_until, created_at
        ) VALUES (
            %s, %s, 'owner', %s, 'outbound', %s, %s, %s, %s,
            %s, %s, %s, %s, %s, %s, %s, 'pending',
            NOW() + INTERVAL '1 year', NOW() + INTERVAL '2 years', NOW()
        )
        ON CONFLICT DO NOTHING
        RETURNING id
        """,
        (
            str(uuid.uuid4()), room_id, body,
            row["channel"], row["provider_message_id"], row["campaign_id"],
            row["touch_id"], row["delivery_status"], row["sent_at"],
            row["sent_at"] if row["delivery_status"] == "delivered" else None,
            idempotency_key, row["sent_at"], row["sent_at"],
            hashlib.sha256(body.encode("utf-8")).hexdigest(),
        ),
    )
    inserted = cursor.fetchone()
    if not inserted:
        return
    cursor.execute(
        """
        INSERT INTO sales_room_events (id, room_id, event_type, metadata_json, created_at)
        VALUES (%s, %s, 'provider_message_recorded', %s, NOW())
        """,
        (
            str(uuid.uuid4()), room_id,
            Json({
                "queue_id": row["queue_id"],
                "provider_message_id": row["provider_message_id"],
                "campaign_id": row["campaign_id"],
                "touch_id": row["touch_id"],
                "sent_at": row["sent_at"].isoformat(),
                "provenance": "provider_observed",
            }),
        ),
    )


def _advance_workstream_if_safe(cursor: Any, row: dict[str, Any]) -> bool:
    cursor.execute(
        """
        UPDATE lead_workstreams ws
        SET status = 'contacted', lifecycle_status = 'waiting_reply',
            status_reason = NULL, selected_channel = %s,
            last_contact_at = %s, last_contact_channel = %s,
            next_action_at = %s + INTERVAL '4 days',
            next_step = 'Проверить ответ',
            state_changed_at = GREATEST(COALESCE(state_changed_at, %s), %s),
            updated_at = NOW()
        WHERE ws.id = %s
          AND (ws.last_contact_at IS NULL OR ws.last_contact_at <= %s)
          AND COALESCE(ws.lifecycle_status, '') NOT IN (
              'replied', 'converted', 'closed_lost', 'suppressed', 'not_relevant'
          )
          AND COALESCE(ws.status, '') NOT IN (
              'paused', 'replied', 'responded', 'converted', 'closed_lost',
              'suppressed', 'not_relevant', 'disqualified'
          )
          AND NOT EXISTS (
              SELECT 1 FROM outreach_campaigns current_campaign
              WHERE current_campaign.id = %s AND current_campaign.last_reply_at IS NOT NULL
          )
          AND NOT EXISTS (
              SELECT 1 FROM outreach_inbound_events inbound
              WHERE inbound.lead_id = %s
                AND (
                    inbound.is_human = TRUE
                    OR inbound.stops_campaign = TRUE
                    OR inbound.classification IN ('bounce', 'permanent_delivery_failure')
                )
          )
          AND NOT EXISTS (
              SELECT 1 FROM outreach_suppressions suppression
              WHERE (suppression.expires_at IS NULL OR suppression.expires_at > NOW())
                AND (
                    suppression.lead_id = %s
                    OR suppression.workstream_id = %s
                    OR (
                        NULLIF(suppression.recipient_key, '') IS NOT NULL
                        AND suppression.recipient_key IN (%s, %s)
                    )
                )
          )
        RETURNING ws.id
        """,
        (
            row["channel"], row["sent_at"], row["channel"], row["sent_at"],
            row["sent_at"], row["sent_at"], row["workstream_id"], row["sent_at"],
            row["campaign_id"], row["lead_id"], row["lead_id"], row["workstream_id"],
            row.get("queue_recipient_key"), row.get("campaign_recipient_key"),
        ),
    )
    return cursor.fetchone() is not None


def _project_yougile(cursor: Any, row: dict[str, Any], room_id: str) -> bool:
    cursor.execute(
        """
        SELECT id
        FROM communication_events
        WHERE room_id = %s AND event_type = 'delivered'
          AND channel = %s AND provider_event_id = %s
          AND metadata_json->>'touch_id' = %s
        ORDER BY created_at DESC LIMIT 1
        """,
        (room_id, row["channel"], row["provider_message_id"], row["touch_id"]),
    )
    existing = cursor.fetchone()
    if existing:
        return True
    cursor.execute("SAVEPOINT riderra_yougile_projection")
    try:
        from services.outreach_yougile_sync_service import enqueue_touch_sent_projection

        projected = enqueue_touch_sent_projection(cursor, queue_id=row["queue_id"])
        if not projected:
            cursor.execute("ROLLBACK TO SAVEPOINT riderra_yougile_projection")
            cursor.execute("RELEASE SAVEPOINT riderra_yougile_projection")
            return False
        cursor.execute(
            """
            UPDATE communication_events
            SET metadata_json = metadata_json || %s
            WHERE room_id = %s AND event_type = 'delivered'
              AND channel = %s AND provider_event_id = %s
              AND metadata_json->>'touch_id' = %s
            """,
            (
                Json({
                    "queue_id": row["queue_id"],
                    "provider_message_id": row["provider_message_id"],
                    "provenance": "provider_observed",
                }),
                room_id, row["channel"], row["provider_message_id"], row["touch_id"],
            ),
        )
        cursor.execute("RELEASE SAVEPOINT riderra_yougile_projection")
        return True
    except Exception:
        cursor.execute("ROLLBACK TO SAVEPOINT riderra_yougile_projection")
        cursor.execute("RELEASE SAVEPOINT riderra_yougile_projection")
        return False


def _record_tracking_attempt(cursor: Any, row: dict[str, Any], reason: str) -> None:
    cursor.execute(
        """
        INSERT INTO outreach_campaign_events(
            id,campaign_id,touch_id,event_type,reason_code,payload_json,created_at
        ) VALUES(%s,%s,%s,%s,%s,%s,NOW())
        """,
        (
            str(uuid.uuid4()), row["campaign_id"], row["touch_id"], ATTEMPT_EVENT,
            reason,
            Json({
                "queue_id": row["queue_id"],
                "provider_message_id": row["provider_message_id"],
                "provenance": "provider_observed",
            }),
        ),
    )
    cursor.execute(
        """
        SELECT COUNT(*) AS attempt_count
        FROM outreach_campaign_events
        WHERE campaign_id=%s AND touch_id=%s AND event_type=%s
          AND payload_json->>'queue_id'=%s
          AND payload_json->>'provider_message_id'=%s
        """,
        (
            row["campaign_id"], row["touch_id"], ATTEMPT_EVENT,
            row["queue_id"], row["provider_message_id"],
        ),
    )
    count_row = cursor.fetchone() or {}
    if count_row.get("attempt_count", 0) < 3:
        return
    cursor.execute(
        """
        UPDATE operator_async_jobs
        SET result_json = jsonb_set(
                COALESCE(result_json,'{}'::jsonb),
                '{blocker}',to_jsonb(%s::text),TRUE
            ),
            updated_at=NOW()
        WHERE id=%s
          AND COALESCE(result_json->>'blocker','') IN ('',%s)
        """,
        (TRACKING_BLOCKER, row["continuation_job_id"], TRACKING_BLOCKER),
    )


def _clear_own_blocker_if_recovered(cursor: Any, row: dict[str, Any]) -> None:
    cursor.execute(
        """
        UPDATE operator_async_jobs job
        SET result_json = COALESCE(job.result_json,'{}'::jsonb) - 'blocker',
            updated_at=NOW()
        WHERE job.id=%s AND job.result_json->>'blocker'=%s
          AND NOT EXISTS (
              SELECT 1
              FROM outreachsendqueue pending_queue
              JOIN outreach_campaign_touches pending_touch
                ON pending_touch.id=pending_queue.campaign_touch_id
              JOIN outreach_campaigns pending_campaign
                ON pending_campaign.id=pending_touch.campaign_id
              WHERE pending_campaign.policy_json->>'continuation_job_id'=job.id::text
                AND pending_queue.delivery_status IN ('sent','delivered')
                AND pending_queue.sent_at IS NOT NULL
                AND NULLIF(pending_queue.provider_message_id,'') IS NOT NULL
                AND EXISTS (
                    SELECT 1 FROM outreach_campaign_events proof
                    WHERE proof.campaign_id=pending_campaign.id
                      AND proof.touch_id=pending_touch.id
                      AND proof.event_type='touch_sent'
                      AND proof.payload_json->>'provider_message_id'=pending_queue.provider_message_id
                )
                AND NOT EXISTS (
                    SELECT 1 FROM outreach_campaign_events tracked
                    WHERE tracked.campaign_id=pending_campaign.id
                      AND tracked.touch_id=pending_touch.id
                      AND tracked.event_type=%s
                      AND tracked.payload_json->>'queue_id'=pending_queue.id::text
                      AND tracked.payload_json->>'provider_message_id'=pending_queue.provider_message_id
                )
          )
        """,
        (row["continuation_job_id"], TRACKING_BLOCKER, SUCCESS_EVENT),
    )


def reconcile_confirmed_acquisition_send(cursor: Any, *, queue_id: str) -> dict[str, Any]:
    """Track one provider-confirmed send without re-authorizing or dispatching."""
    row = _load_confirmed_send(cursor, queue_id, lock=True)
    if not row:
        return {"tracked": False, "reason": "not_confirmed_acquisition_send"}
    from services.riderra_acquisition_automation import validate_persisted

    runtime = row.get("runtime_config_json") or {}
    validate_persisted(
        runtime.get("riderra_acquisition"),
        runtime.get("outreach_config"),
        business_id=BUSINESS_ID,
    )
    if _already_tracked(cursor, row):
        _clear_own_blocker_if_recovered(cursor, row)
        return {
            "tracked": True,
            "replayed": True,
            "queue_id": row["queue_id"],
            "provider_message_id": row["provider_message_id"],
        }
    room = _ensure_room(cursor, row)
    room_id = str(room["id"])
    _record_room_message(cursor, row, room_id)
    workstream_advanced = _advance_workstream_if_safe(cursor, row)
    if workstream_advanced and not _project_yougile(cursor, row, room_id):
        _record_tracking_attempt(cursor, row, "yougile_projection_pending")
        return {
            "tracked": False,
            "reason": "yougile_projection_pending",
            "queue_id": row["queue_id"],
            "provider_message_id": row["provider_message_id"],
            "workstream_advanced": workstream_advanced,
        }
    cursor.execute(
        """
        INSERT INTO outreach_campaign_events (
            id, campaign_id, touch_id, event_type, payload_json, created_at
        ) VALUES (%s, %s, %s, %s, %s, NOW())
        """,
        (
            str(uuid.uuid4()), row["campaign_id"], row["touch_id"], SUCCESS_EVENT,
            Json({
                "queue_id": row["queue_id"],
                "provider_message_id": row["provider_message_id"],
                "sent_at": row["sent_at"].isoformat(),
                "room_id": room_id,
                "workstream_advanced": workstream_advanced,
                "yougile_projection_skipped": not workstream_advanced,
                "external_dispatch_performed": False,
                "provenance": "provider_observed",
            }),
        ),
    )
    _clear_own_blocker_if_recovered(cursor, row)
    return {
        "tracked": True,
        "replayed": False,
        "queue_id": row["queue_id"],
        "provider_message_id": row["provider_message_id"],
        "workstream_advanced": workstream_advanced,
        "yougile_projection_skipped": not workstream_advanced,
        "room_id": room_id,
        "external_dispatch_performed": False,
    }


def _pending_queue_ids(cursor: Any, limit: int) -> list[str]:
    cursor.execute(
        """
        SELECT q.id
        FROM outreachsendqueue q
        JOIN outreach_campaign_touches touch ON touch.id = q.campaign_touch_id
        JOIN outreach_campaigns campaign ON campaign.id = touch.campaign_id
        JOIN lead_workstreams workstream
          ON workstream.id = q.workstream_id
         AND workstream.id = campaign.workstream_id
         AND workstream.lead_id = q.lead_id
         AND campaign.lead_id = q.lead_id
         AND workstream.client_business_id = %s
         AND workstream.workstream_type = 'client_partnership'
        JOIN operator_async_jobs job
          ON job.id = campaign.policy_json->>'continuation_job_id'
         AND job.business_id = campaign.business_id
         AND job.kind = 'outreach_continue'
        JOIN agent_runs run
          ON run.id::text = job.result_json->>'agent_run_id'
         AND run.business_id = campaign.business_id
        JOIN agent_blueprints blueprint
          ON blueprint.id = run.blueprint_id
         AND blueprint.business_id = run.business_id
        JOIN agent_blueprint_versions version
          ON version.id = run.blueprint_version_id
         AND version.blueprint_id = blueprint.id
         AND version.execution_mode = 'scheduled'
         AND version.trigger IN ('schedule.daily', 'schedule.weekly')
         AND jsonb_exists(version.capability_allowlist_json, 'outreach.continue')
         AND version.runtime_config_json->'riderra_acquisition'->>'schema' = 'riderra_acquisition_v1'
         AND job.result_json->'riderra_acquisition' = version.runtime_config_json->'riderra_acquisition'
        JOIN agent_trigger_run_links trigger_link
          ON trigger_link.run_id = run.id
         AND trigger_link.blueprint_id = blueprint.id
         AND trigger_link.blueprint_version_id = version.id
         AND trigger_link.status = 'run_started'
        JOIN agent_trigger_events trigger_event
          ON trigger_event.id = trigger_link.trigger_event_id
         AND trigger_event.business_id = run.business_id
         AND trigger_event.blueprint_id = blueprint.id
         AND trigger_event.blueprint_version_id = version.id
         AND trigger_event.run_id = run.id
         AND trigger_event.source = 'scheduler'
         AND trigger_event.event_type = version.trigger
         AND trigger_event.status = 'run_started'
        LEFT JOIN LATERAL (
            SELECT MAX(attempt.created_at) AS last_attempt_at
            FROM outreach_campaign_events attempt
            WHERE attempt.campaign_id = campaign.id
              AND attempt.touch_id = touch.id
              AND attempt.event_type = %s
              AND attempt.payload_json->>'queue_id' = q.id::text
              AND attempt.payload_json->>'provider_message_id' = q.provider_message_id
        ) tracking_attempt ON TRUE
        WHERE q.sender_account_id = %s
          AND q.delivery_status IN ('sent', 'delivered')
          AND q.sent_at IS NOT NULL
          AND NULLIF(q.provider_message_id, '') IS NOT NULL
          AND campaign.business_id = %s
          AND campaign.policy_json->>'approval_mode' = 'ai_rules'
          AND NULLIF(campaign.policy_json->>'ai_authorization_id', '') IS NOT NULL
          AND NULLIF(campaign.policy_json->>'continuation_job_id', '') IS NOT NULL
          AND job.result_json->'campaign_results'->(campaign.workstream_id::text)->>'campaign_id' = campaign.id::text
          AND q.channel = 'email'
          AND touch.channel = 'email'
          AND touch.sequence_index = 0
          AND EXISTS (
              SELECT 1 FROM outreach_campaign_events proof
              WHERE proof.campaign_id = campaign.id
                AND proof.touch_id = touch.id
                AND proof.event_type = 'touch_sent'
                AND proof.payload_json->>'provider_message_id' = q.provider_message_id
          )
          AND NOT EXISTS (
              SELECT 1 FROM outreach_campaign_events tracked
              WHERE tracked.campaign_id = campaign.id
                AND tracked.touch_id = touch.id
                AND tracked.event_type = %s
                AND tracked.payload_json->>'queue_id' = q.id::text
                AND tracked.payload_json->>'provider_message_id' = q.provider_message_id
          )
        ORDER BY tracking_attempt.last_attempt_at NULLS FIRST, q.sent_at, q.id
        LIMIT %s
        FOR UPDATE OF q SKIP LOCKED
        """,
        (
            BUSINESS_ID, ATTEMPT_EVENT, SENDER_ACCOUNT_ID, BUSINESS_ID,
            SUCCESS_EVENT, limit,
        ),
    )
    return [str(row["id"]) for row in cursor.fetchall()]


def process_pending_acquisition_sent_tracking(
    cursor: Any,
    *,
    limit: int = MAX_PENDING_ITEMS,
) -> dict[str, Any]:
    """Retry tracking only; never retry or create an outbound send."""
    queue_ids = _pending_queue_ids(cursor, _bounded_limit(limit))
    summary: dict[str, Any] = {
        "considered": len(queue_ids),
        "tracked": 0,
        "pending": 0,
        "skipped": 0,
        "errors": [],
        "external_dispatch_performed": False,
    }
    for index, queue_id in enumerate(queue_ids):
        savepoint = f"riderra_sent_tracking_{index}"
        cursor.execute(f"SAVEPOINT {savepoint}")
        try:
            result = reconcile_confirmed_acquisition_send(cursor, queue_id=queue_id)
            cursor.execute(f"RELEASE SAVEPOINT {savepoint}")
        except Exception:
            import sys

            error_type = type(sys.exception()).__name__
            cursor.execute(f"ROLLBACK TO SAVEPOINT {savepoint}")
            cursor.execute(f"RELEASE SAVEPOINT {savepoint}")
            attempt_row = _load_confirmed_send(cursor, queue_id, lock=False)
            if attempt_row:
                _record_tracking_attempt(cursor, attempt_row, error_type)
            summary["errors"].append({
                "queue_id": queue_id,
                "error_type": error_type,
            })
            continue
        if result.get("tracked"):
            summary["tracked"] += 1
        elif result.get("reason") == "yougile_projection_pending":
            summary["pending"] += 1
        else:
            summary["skipped"] += 1
    return summary
