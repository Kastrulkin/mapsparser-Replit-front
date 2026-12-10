"""Durable, append-only YouGile tracking for confirmed Riderra follow-ups.

This service is deliberately narrower than ``outreach_yougile_sync_service``:
it never creates a task, deal, binding, room, or contact.  Its only job is to
move the *pre-existing* generic reply-check task named by the immutable Riderra
follow-up manifest to four calendar days after a provider-confirmed send.

The dispatcher enqueues after its normal receipt transition.  The worker calls
``process_pending_followup_response_checks`` later; an unavailable YouGile API
therefore cannot turn a confirmed send into an untracked or duplicate send.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any, Callable

from pg_db_utils import get_db_connection
from psycopg2.extras import Json


RIDERRA_BUSINESS_ID = "edbd961a-273f-4f15-836e-33aacc0aa0e3"
RIDERRA_SENDER_ACCOUNT_ID = "5e9ce7db-44d1-49dc-9aed-b35ed7174089"
RIDERRA_SENDER_IDENTITY = "riderracs@gmail.com"
RIDERRA_PACKAGE_SHA256 = "e76e8b73ffb10be39fb8de1353832c26aaca7c95b724af05c7a9c6a5e10a68a6"
OUTBOX_KIND = "riderra_followup_response_check_v1"
MARKER_PREFIX = "[[riderra-followup-response-check:"


def _row(value: Any) -> dict[str, Any]:
    return dict(value) if value else {}


def _as_datetime(value: Any) -> datetime:
    if isinstance(value, datetime):
        result = value
    else:
        result = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    return result.replace(tzinfo=timezone.utc) if result.tzinfo is None else result.astimezone(timezone.utc)


def _deadline(sent_at: Any) -> dict[str, Any]:
    """YouGile requires this explicit flag to retain the intended clock time."""
    value = _as_datetime(sent_at) + timedelta(days=4)
    return {"deadline": int(value.timestamp() * 1000), "withTime": True}


def _marker(provider_message_id: str) -> str:
    digest = hashlib.sha256(provider_message_id.encode("utf-8")).hexdigest()
    return f"{MARKER_PREFIX}{digest}]]"


def _generic_reply_check(task: dict[str, Any]) -> bool:
    """Allow only the two approved generic check-card title families.

    The second family is an older, manifest-bound task name.  It is converted
    to the standard ``Проверить ответ`` title only after the confirmed-send
    path has completed every identity and live YouGile hierarchy check.
    """
    return _reply_check_task_mode(task) is not None


def _reply_check_task_mode(task: dict[str, Any]) -> str | None:
    """Return ``check`` or ``prepare_reminder``; reject deals/custom cards."""
    raw_title = str(task.get("title") or "")
    title = " ".join(re.sub(r"[^0-9a-zа-яё]+", " ", raw_title.casefold()).split())
    # A generic-looking phrase on a deal card is still a commercial card, not
    # a lifecycle check task.  Never reopen or retitle it.
    if re.search(r"\b(?:сделк\w*|deal\w*)\b", title):
        return None
    if re.search(r"\b(?:проверить(?: содержательный)? ответ|check(?: substantive)? reply|reply check)\b", title):
        return "check"
    if re.match(r"^\s*(подготовить\s+напоминание|prepare\s+reminder)\b", raw_title, flags=re.IGNORECASE):
        return "prepare_reminder"
    return None


def _normalized_reply_check_title(task: dict[str, Any]) -> str | None:
    """Rename only the legacy generic reminder prefix, retaining its suffix."""
    if _reply_check_task_mode(task) != "prepare_reminder":
        return None
    raw_title = str(task.get("title") or "")
    match = re.match(r"^\s*(?:подготовить\s+напоминание|prepare\s+reminder)(?P<suffix>.*)$", raw_title, flags=re.IGNORECASE)
    if not match:
        return None
    return "Проверить ответ" + str(match.group("suffix") or "")


def _request(method: str, path: str, *, token: str, base_url: str, payload: dict[str, Any] | None = None) -> dict[str, Any]:
    data = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(
        f"{base_url.rstrip('/')}/{path.lstrip('/')}", data=data, method=method,
        headers={"Authorization": f"Bearer {token}", "Accept": "application/json", "Content-Type": "application/json",
                 "User-Agent": "riderra-followup-tracking/1"},
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            body = response.read()
    except urllib.error.HTTPError as exc:
        raise RuntimeError(f"yougile_http_{exc.code}") from None
    return json.loads(body) if body else {}


def _event_payload(context: dict[str, Any]) -> dict[str, Any]:
    sent_at = _as_datetime(context["sent_at"])
    provider_message_id = str(context["provider_message_id"] or "").strip()
    record_id = str(context["record_id"] or "").strip()
    if not provider_message_id or not record_id:
        raise ValueError("riderra_followup_tracking_identity_missing")
    followup = context.get("followup_context") if isinstance(context.get("followup_context"), dict) else {}
    thread_url = str(followup.get("provider_source_url") or "").strip()
    if not thread_url:
        gmail_id = str((followup.get("reply_context") or {}).get("gmail_message_id") or "").strip()
        thread_url = f"https://mail.google.com/mail/u/?authuser={RIDERRA_SENDER_IDENTITY}#all/{gmail_id}" if gmail_id else ""
    return {
        "event_kind": OUTBOX_KIND,
        "queue_id": str(context["queue_id"]), "campaign_id": str(context["campaign_id"]),
        "workstream_id": str(context["workstream_id"]),
        "lead_id": str(context["lead_id"]), "task_id": record_id,
        "provider_message_id": provider_message_id, "sent_at": sent_at.isoformat(),
        "deadline": _deadline(sent_at), "thread_url": thread_url,
        "business_id": RIDERRA_BUSINESS_ID, "sender_account_id": RIDERRA_SENDER_ACCOUNT_ID,
        "sender_identity": RIDERRA_SENDER_IDENTITY, "package_sha256": RIDERRA_PACKAGE_SHA256,
    }


def enqueue_confirmed_followup_response_check(cursor: Any, *, queue_id: str) -> bool:
    """Persist a single tracking event after an actual Riderra provider receipt.

    No caller-supplied task, business, sender, date, or package value is trusted.
    A pending/draft/unknown queue row is intentionally a no-op rather than a
    future-dated task.
    """
    cursor.execute(
        """
        SELECT q.id AS queue_id,q.lead_id,q.sent_at,q.provider_message_id,q.delivery_status,
               t.id AS touch_id,c.id AS campaign_id,c.workstream_id,c.business_id,c.policy_json,
               ws.workstream_type,c.last_reply_at,
               c.policy_json->>'riderra_followup_record_id' AS record_id,
               c.policy_json->'followup_context' AS followup_context,
               sender.id AS sender_account_id,sender.sender_identity AS sender_identity,
               room.id AS room_id
          FROM outreachsendqueue q
          JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
          JOIN outreach_campaigns c ON c.id=t.campaign_id
          JOIN lead_workstreams ws ON ws.id=c.workstream_id
          JOIN outreach_sender_accounts sender ON sender.id=q.sender_account_id
          JOIN LATERAL (
              SELECT id FROM sales_rooms WHERE workstream_id=c.workstream_id
              ORDER BY created_at ASC LIMIT 1
          ) room ON TRUE
         WHERE q.id=%s
           AND q.delivery_status IN ('sent','delivered')
           AND q.sent_at IS NOT NULL AND COALESCE(q.provider_message_id,'')<>''
         FOR UPDATE OF q,c,ws
        """,
        (queue_id,),
    )
    context = _row(cursor.fetchone())
    policy = context.get("policy_json") if isinstance(context.get("policy_json"), dict) else {}
    if not context or context.get("last_reply_at") is not None:
        return False
    if (
        str(context.get("business_id") or "") != RIDERRA_BUSINESS_ID
        or str(context.get("sender_account_id") or "") != RIDERRA_SENDER_ACCOUNT_ID
        or str(context.get("sender_identity") or "").casefold() != RIDERRA_SENDER_IDENTITY
        or str(context.get("workstream_type") or "") != "client_partnership"
        or not str(context.get("room_id") or "")
        or policy.get("approval_mode") != "riderra_followup"
        or policy.get("riderra_followup_package_sha256") != RIDERRA_PACKAGE_SHA256
        or str(policy.get("riderra_followup_record_id") or "") != str(context.get("record_id") or "")
        or str((context.get("followup_context") or {}).get("package_record_id") or "") != str(context.get("record_id") or "")
        or not str((context.get("followup_context") or {}).get("approval_event_id") or "")
    ):
        return False
    payload = _event_payload(context)
    event_key = f"{OUTBOX_KIND}:{payload['provider_message_id']}"
    cursor.execute(
        """SELECT 1 FROM communication_events
             WHERE metadata_json->>'event_key'=%s LIMIT 1""",
        (event_key,),
    )
    if cursor.fetchone():
        return False
    event_id = str(uuid.uuid4())
    # SMTP/provider receipt proves acceptance/send, not inbox delivery.  The
    # table's constrained neutral event label is ``accepted``; the exact queue
    # status remains evidence in metadata for later delivery reconciliation.
    metadata = {
        **payload, "event_key": event_key, "evidence_kind": "provider_observed",
        "delivery_evidence": "provider_accepted", "queue_delivery_status": context["delivery_status"],
    }
    event_json = json.dumps(metadata, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    cursor.execute(
        """INSERT INTO communication_events(
               id,message_id,room_id,event_type,channel,provider_event_id,occurred_at,
               completeness_status,metadata_json,content_retention_until,metadata_retention_until,event_sha256,created_at
            ) VALUES(%s,NULL,%s,'accepted','email',%s,%s,'complete',%s,
                     NOW()+INTERVAL '1 year',NOW()+INTERVAL '2 years',%s,NOW())""",
        (event_id, context["room_id"], payload["provider_message_id"], _as_datetime(context["sent_at"]), Json(metadata),
         hashlib.sha256(event_json.encode("utf-8")).hexdigest()),
    )
    outbox_json = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    cursor.execute(
        """INSERT INTO communication_outbox(
               id,event_id,object_kind,payload_json,payload_sha256,status,attempts,next_attempt_at,created_at,updated_at
            ) VALUES(%s,%s,%s,%s,%s,'pending',0,NOW(),NOW(),NOW())
            ON CONFLICT(event_id,object_kind) DO NOTHING""",
        (str(uuid.uuid4()), event_id, OUTBOX_KIND, Json(payload), hashlib.sha256(outbox_json.encode("utf-8")).hexdigest()),
    )
    return True


def _terminal_after_send(cursor: Any, payload: dict[str, Any]) -> bool:
    """A newer human reply, bounce, or manual terminal state owns the branch."""
    cursor.execute(
        """SELECT 1
             FROM lead_workstreams ws
             JOIN outreach_campaigns c ON c.id=%s AND c.workstream_id=ws.id
            WHERE ws.id=%s
              AND (c.last_reply_at > %s
                   OR ws.lifecycle_status IN ('converted','closed_won','suppressed')
                   OR (ws.lifecycle_status='closed_lost' AND COALESCE(ws.status_reason,'')<>'no_reply')
                   OR ws.status_reason IN ('manual_terminal','hard_no','unsubscribe','complaint','bounce'))
            LIMIT 1""",
        (payload["campaign_id"], payload["workstream_id"], _as_datetime(payload["sent_at"])),
    )
    if cursor.fetchone():
        return True
    cursor.execute(
        """SELECT 1 FROM outreach_inbound_events inbound
             WHERE inbound.campaign_id=%s AND inbound.lead_id=%s AND inbound.channel='email'
               AND inbound.occurred_at > %s
               AND (inbound.is_human=TRUE OR inbound.stops_campaign=TRUE
                    OR inbound.classification IN ('permanent_delivery_failure','bounce','not_interested','unsubscribe','complaint'))
             LIMIT 1""",
        (payload["campaign_id"], payload["lead_id"], _as_datetime(payload["sent_at"])),
    )
    if cursor.fetchone():
        return True
    cursor.execute(
        """SELECT 1 FROM communication_events
             WHERE occurred_at > %s
               AND metadata_json->>'workstream_id'=%s
               AND (metadata_json->>'classification' IN ('human_reply','not_interested','unsubscribe','complaint','bounce')
                    OR metadata_json->>'event_kind' IN ('bounce','manual_terminal'))
             LIMIT 1""",
        (_as_datetime(payload["sent_at"]), payload["workstream_id"]),
    )
    return bool(cursor.fetchone())


def _load_task_context(cursor: Any, payload: dict[str, Any]) -> dict[str, Any]:
    cursor.execute(
        """SELECT integration.config_json,integration.auth_ref,
                  binding.external_task_id,binding.metadata_json AS binding_metadata
             FROM agent_integrations integration
             JOIN outreach_external_task_bindings binding
               ON binding.workstream_id=%s AND binding.provider='yougile' AND binding.status='active'
            WHERE integration.business_id=%s AND integration.provider='yougile' AND integration.status='active'
            ORDER BY integration.updated_at DESC LIMIT 1""",
        (payload["workstream_id"], RIDERRA_BUSINESS_ID),
    )
    context = _row(cursor.fetchone())
    if not context or str(context.get("external_task_id") or "") != str(payload["task_id"]):
        raise RuntimeError("yougile_followup_task_binding_conflict")
    metadata = context.get("binding_metadata") if isinstance(context.get("binding_metadata"), dict) else {}
    if (
        metadata.get("riderra_followup_package_sha256") != RIDERRA_PACKAGE_SHA256
        or str(metadata.get("riderra_followup_record_id") or "") != str(payload["task_id"])
        or metadata.get("source") != "riderra_followup_approved_manifest_v1"
    ):
        raise RuntimeError("yougile_followup_binding_evidence_invalid")
    return context


def riderra_yougile_integration_available(cursor: Any) -> bool:
    """Return only readiness, never an auth reference or credential value.

    It is intentionally a boolean preflight for the native worker.  The
    processor still repeats all binding, project and task checks before its
    first PUT, so a true response is not an authority to modify a task.
    """
    cursor.execute(
        """SELECT config_json,auth_ref FROM agent_integrations
             WHERE business_id=%s AND provider='yougile' AND status='active'
             ORDER BY updated_at DESC LIMIT 1""",
        (RIDERRA_BUSINESS_ID,),
    )
    integration = _row(cursor.fetchone())
    config = integration.get("config_json") if isinstance(integration.get("config_json"), dict) else {}
    secret_ref = str(integration.get("auth_ref") or "YOUGILE_API_KEY").strip()
    return bool(integration and str(config.get("project_id") or "").strip() and secret_ref and os.getenv(secret_ref, "").strip())


def _append_proof(description: str, payload: dict[str, Any]) -> str:
    marker = _marker(payload["provider_message_id"])
    if marker in description:
        return description
    lines = ["Riderra: confirmed follow-up sent.", f"Provider message ID: {payload['provider_message_id']}.",
             f"Sent: {payload['sent_at']}."]
    if payload.get("thread_url"):
        lines.append(f"Original thread: {payload['thread_url']}")
    lines.append(marker)
    return description + ("\n\n" if description else "") + "\n".join(lines)


def _sync_one(cursor: Any, payload: dict[str, Any], request_fn: Callable[..., dict[str, Any]] = _request) -> None:
    if _terminal_after_send(cursor, payload):
        raise RuntimeError("yougile_followup_superseded")
    context = _load_task_context(cursor, payload)
    config = context.get("config_json") if isinstance(context.get("config_json"), dict) else {}
    binding = context.get("binding_metadata") if isinstance(context.get("binding_metadata"), dict) else {}
    project_id = str(config.get("project_id") or "")
    if not project_id or (binding.get("projection_project_id") and str(binding["projection_project_id"]) != project_id):
        raise RuntimeError("yougile_followup_project_scope_invalid")
    token = os.getenv(str(context.get("auth_ref") or "YOUGILE_API_KEY"), "").strip()
    if not token:
        raise RuntimeError("yougile_secret_missing")
    base_url = str(config.get("api_base") or "https://ru.yougile.com/api-v2")
    task_id = str(payload["task_id"])
    task = request_fn("GET", f"/tasks/{task_id}", token=token, base_url=base_url)
    if str(task.get("id") or task_id) != task_id:
        raise RuntimeError("yougile_followup_project_or_task_mismatch")
    # YouGile task payloads may omit projectId.  Verify the actual hierarchy
    # instead of treating a task id or task-internal project label as scope:
    # task -> column -> board -> project.  All three GETs precede any PUT.
    task_project = str(task.get("projectId") or "")
    if task_project:
        hierarchy_project = task_project
    else:
        column_id = str(task.get("columnId") or "").strip()
        if not column_id:
            raise RuntimeError("yougile_followup_task_column_missing")
        column = request_fn("GET", f"/columns/{column_id}", token=token, base_url=base_url)
        board_id = str(column.get("boardId") or "").strip()
        if not board_id:
            raise RuntimeError("yougile_followup_column_board_missing")
        board = request_fn("GET", f"/boards/{board_id}", token=token, base_url=base_url)
        hierarchy_project = str(board.get("projectId") or "")
    if hierarchy_project != project_id:
        raise RuntimeError("yougile_followup_project_or_task_mismatch")
    task_mode = _reply_check_task_mode(task)
    if not task_mode:
        raise RuntimeError("yougile_followup_noncheck_task")
    description = _append_proof(str(task.get("description") or ""), payload)
    update: dict[str, Any] = {"description": description, "deadline": payload["deadline"]}
    normalized_title = _normalized_reply_check_title(task)
    if normalized_title:
        update["title"] = normalized_title
    if task.get("completed") is True:
        update["completed"] = False
    request_fn("PUT", f"/tasks/{task_id}", token=token, base_url=base_url, payload=update)
    readback = request_fn("GET", f"/tasks/{task_id}", token=token, base_url=base_url)
    if _marker(payload["provider_message_id"]) not in str(readback.get("description") or ""):
        raise RuntimeError("yougile_followup_readback_marker_missing")
    if readback.get("completed") is True:
        raise RuntimeError("yougile_followup_readback_not_reopened")
    if normalized_title and str(readback.get("title") or "") != normalized_title:
        raise RuntimeError("yougile_followup_readback_title_missing")


def process_pending_followup_response_checks(limit: int = 20, *, request_fn: Callable[..., dict[str, Any]] = _request) -> dict[str, int]:
    """Retry failed API projections without ever sending email or creating tasks."""
    summary = {"picked": 0, "delivered": 0, "retried": 0, "superseded": 0}
    for _ in range(max(1, min(int(limit or 20), 100))):
        conn = get_db_connection()
        try:
            cursor = conn.cursor()
            cursor.execute(
                """SELECT * FROM communication_outbox WHERE object_kind=%s
                     AND status IN ('pending','retry') AND next_attempt_at<=NOW()
                     ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1""", (OUTBOX_KIND,)
            )
            item = _row(cursor.fetchone())
            if not item:
                conn.rollback(); break
            summary["picked"] += 1
            cursor.execute("""UPDATE communication_outbox SET status='processing',locked_at=NOW(),attempts=attempts+1,updated_at=NOW() WHERE id=%s""", (item["id"],))
            try:
                _sync_one(cursor, item.get("payload_json") or {}, request_fn)
            except RuntimeError as exc:
                if str(exc) == "yougile_followup_superseded":
                    cursor.execute("""UPDATE communication_outbox SET status='superseded',archived_at=NOW(),locked_at=NULL,last_error=%s,updated_at=NOW() WHERE id=%s""", (str(exc), item["id"]))
                    summary["superseded"] += 1
                else:
                    cursor.execute("""UPDATE communication_outbox SET status='retry',next_attempt_at=NOW()+(LEAST(60,POWER(2,LEAST(attempts,6)))::text||' minutes')::interval,locked_at=NULL,last_error=%s,updated_at=NOW() WHERE id=%s""", (str(exc)[:1000], item["id"]))
                    summary["retried"] += 1
            else:
                cursor.execute("""UPDATE communication_outbox SET status='delivered',archived_at=NOW(),locked_at=NULL,last_error=NULL,updated_at=NOW() WHERE id=%s""", (item["id"],))
                summary["delivered"] += 1
            conn.commit()
        except Exception:
            conn.rollback(); raise
        finally:
            conn.close()
    return summary
