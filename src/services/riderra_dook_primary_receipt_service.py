"""One-record native IMAP bridge for Dook's manual historic Sent message.

This is not a sender and never creates a queue or an ``email_sent`` event.
It only stores a provider-observed primary-header receipt when the sole native
reply-sync worker has fetched Dook's exact original Sent message under the
already active, immutable follow-up sync claim.
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Mapping

from psycopg2.extras import Json
from pg_db_utils import get_db_connection

DOOK_RECORD_ID = "285ddc04-c4c6-40b9-b55e-c967d455b043"
DOOK_LEAD_ID = "1c210ce1-7d97-4616-bb68-78295dee2c35"
DOOK_WORKSTREAM_ID = "c3763843-aff8-40cd-9baa-e0890c903217"
DOOK_RECIPIENT = "sales@dooktravels.com"
DOOK_RFC_ID = "<179191241846.34.5529832698925215022@gmail.com>"
DOOK_SUBJECT = "Ground transport for your Phuket Krabi tour package"
DOOK_ORIGINAL_SENT_AT = "2026-10-13T17:26:58+00:00"
SENDER_ACCOUNT_ID = "5e9ce7db-44d1-49dc-9aed-b35ed7174089"
SENDER_IDENTITY = "riderracs@gmail.com"
RECEIPT_KIND = "riderra_native_imap_sent_primary_receipt_v1"


def _lower(value: Any) -> str:
    return str(value or "").strip().lower()


def _occurred_at_matches_original(value: Any) -> bool:
    """The RFC Date header, not folder INTERNALDATE, anchors the old thread."""
    try:
        observed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        original = datetime.fromisoformat(DOOK_ORIGINAL_SENT_AT)
        if observed.tzinfo is None:
            return False
        return abs((observed.astimezone(timezone.utc) - original).total_seconds()) <= 12
    except (TypeError, ValueError):
        return False


def _candidate(message: Mapping[str, Any]) -> bool:
    """Accept only immutable headers parsed by the native IMAP adapter."""
    return (
        message.get("mailbox") == "sent"
        and _lower(message.get("from_email")) == SENDER_IDENTITY
        and DOOK_RECIPIENT in {_lower(value) for value in message.get("to_emails") or []}
        and str(message.get("message_id") or "").strip() == DOOK_RFC_ID
        and str(message.get("subject") or "") == DOOK_SUBJECT
        and str(message.get("mailbox_uid") or "").isdigit()
        and message.get("mailbox_internal_at") is not None
        and _occurred_at_matches_original(message.get("occurred_at"))
    )


def materialize_dook_primary_receipt(*, claim: Mapping[str, Any], sent_messages: list[Mapping[str, Any]], folder: Mapping[str, Any]) -> dict[str, Any]:
    """Append exact IMAP proof once; all mismatches fail closed without writes."""
    if (DOOK_RECORD_ID not in {str(value) for value in claim.get("record_ids") or []}
            or DOOK_RFC_ID not in {str(value) for value in claim.get("prior_rfc_message_ids") or []}
            or DOOK_RECIPIENT not in {_lower(value) for value in claim.get("recipients") or []}):
        return {"status": "not_claimed"}
    matches = [message for message in sent_messages if _candidate(message)]
    if len(matches) != 1 or not str(folder.get("uidvalidity") or "").isdigit():
        return {"status": "primary_not_exact", "matches": len(matches)}
    message = matches[0]
    payload = {
        "kind": RECEIPT_KIND, "evidence_kind": "provider_observed_native_imap",
        "record_id": DOOK_RECORD_ID, "claim_id": str(claim.get("id") or ""),
        "authorization_id": str(claim.get("authorization_id") or ""),
        "claim_record_ids": list(claim.get("record_ids") or []),
        "claim_history_since": claim.get("history_since").isoformat()
            if hasattr(claim.get("history_since"), "isoformat") else str(claim.get("history_since") or ""),
        "sender_account_id": SENDER_ACCOUNT_ID, "sender": SENDER_IDENTITY,
        "lead_id": DOOK_LEAD_ID, "workstream_id": DOOK_WORKSTREAM_ID,
        "recipient": DOOK_RECIPIENT, "rfc_message_id": DOOK_RFC_ID,
        "subject": DOOK_SUBJECT, "mailbox": "sent",
        "mailbox_uidvalidity": str(folder["uidvalidity"]),
        "mailbox_uid": str(message["mailbox_uid"]),
        # This is the immutable RFC Date parsed by the adapter and must remain
        # the historical boundary for inbound-reply checks.  INTERNALDATE is
        # retained separately as storage evidence and can legitimately differ.
        "occurred_at": message["occurred_at"].isoformat()
            if hasattr(message["occurred_at"], "isoformat") else str(message["occurred_at"]),
        "mailbox_internal_at": message["mailbox_internal_at"].isoformat()
            if hasattr(message["mailbox_internal_at"], "isoformat") else str(message["mailbox_internal_at"]),
    }
    if not payload["claim_id"] or not payload["authorization_id"]:
        return {"status": "claim_metadata_missing"}
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        # The authoritative claim loader validates active permission and exact
        # membership again, rather than trusting this caller's JSON.
        from services.riderra_followup_sync_claim_service import active_sync_claim
        current = active_sync_claim(cursor, SENDER_ACCOUNT_ID)
        if not current or str(current.get("id")) != payload["claim_id"]:
            conn.rollback(); return {"status": "claim_not_current"}
        cursor.execute(
            """SELECT id,payload_json FROM lead_timeline_events
                 WHERE workstream_id=%s::uuid AND event_type='history_reconciled'
                   AND payload_json->>'kind'=%s AND payload_json->>'record_id'=%s
                 ORDER BY created_at DESC,id DESC LIMIT 2""",
            (DOOK_WORKSTREAM_ID, RECEIPT_KIND, DOOK_RECORD_ID),
        )
        rows = [dict(row) for row in cursor.fetchall()]
        if len(rows) > 1:
            conn.rollback(); return {"status": "duplicate_primary_receipt"}
        if rows:
            if rows[0].get("payload_json") != payload:
                conn.rollback(); return {"status": "primary_receipt_changed"}
            conn.commit(); return {"status": "already_materialized", "event_id": str(rows[0]["id"])}
        event_id = str(uuid.uuid4())
        cursor.execute(
            """INSERT INTO lead_timeline_events
                 (id,lead_id,workstream_id,event_type,actor_id,comment,payload_json,created_at)
                 VALUES (%s,%s,%s::uuid,'history_reconciled',NULL,%s,%s,NOW())""",
            (event_id, DOOK_LEAD_ID, DOOK_WORKSTREAM_ID,
             "Native IMAP Sent primary header observed for Dook; no queue or email_sent event created.", Json(payload)),
        )
        conn.commit()
        return {"status": "materialized", "event_id": event_id}
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
