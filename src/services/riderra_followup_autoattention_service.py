"""Narrow reconciliation for Riderra records blocked by automatic replies.

This is not a sender and never builds a campaign or queue.  It can only turn a
manifest-bound, freshly re-synced automatic-reply hold into the pre-existing
``closed_lost/no_reply`` state that the protected follow-up builder requires.
"""
from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from typing import Any

from psycopg2.extras import Json
from services.outreach_followup_service import (
    AVANTI_RECORD_ID,
    RIDERRA_PACKAGE_SHA256,
    RIDERRA_SENDER_ACCOUNT_ID,
    load_riderra_followup_authorization,
)
from services.outreach_reply_sync_receipt import load_trusted_email_reply_sync_receipt
from services.riderra_followup_sync_claim_service import receipt_claim_is_bound


KIND = "riderra_autoattention_to_no_reply_v1"
SOURCE = "native_autoattention_reconciliation"
AUTO_CLASSIFICATION = "out_of_office"


def _row(value: Any) -> dict[str, Any]:
    return dict(value) if value else {}


def _original_recipient(member: dict[str, Any]) -> str:
    if str(member.get("record_id") or "") == AVANTI_RECORD_ID:
        return str(member.get("previous_recipient") or "").strip().lower()
    return str(member.get("to") or "").strip().lower()


def _assert_native_receipt(
    cursor: Any, *, native_receipt_event_id: str, recipients: list[str], now: datetime
) -> dict[str, Any]:
    """Require the current native receipt to be the exact named receipt."""
    receipt = load_trusted_email_reply_sync_receipt(
        cursor, RIDERRA_SENDER_ACCOUNT_ID, required_recipient_emails=recipients,
        max_age_seconds=300, now=now, allow_bootstrap_claim=True,
    )
    if not receipt or not isinstance(receipt.get("bootstrap_claim"), dict):
        raise ValueError("autoattention_native_receipt_unavailable")
    cursor.execute(
        """SELECT id,payload_json FROM outreach_sender_account_events
             WHERE id=%s AND sender_account_id=%s AND event_type='reply_sync_succeeded'""",
        (native_receipt_event_id, RIDERRA_SENDER_ACCOUNT_ID),
    )
    event = _row(cursor.fetchone())
    if not event or event.get("payload_json") != receipt:
        raise ValueError("autoattention_native_receipt_changed")
    return receipt


def reconcile_autoattention_records(
    cursor: Any, *, authorization_id: str, actor_id: str, record_ids: list[str],
    native_receipt_event_id: str, now: datetime | None = None,
) -> dict[str, Any]:
    """Reconcile at most one native-claim cohort (five immutable members).

    The caller owns the surrounding transaction.  Any failed member raises and
    must roll back the whole cohort so a changed state cannot be silently
    skipped.  The normal native builder must subsequently perform its own
    fresh preflight; this function has no dispatch capability.
    """
    now = now or datetime.now(timezone.utc)
    if now.tzinfo is None:
        raise ValueError("autoattention_timestamp_naive")
    ids = [str(value) for value in record_ids]
    if not ids or len(ids) > 5 or len(set(ids)) != len(ids):
        raise ValueError("autoattention_cohort_invalid")
    authorization = load_riderra_followup_authorization(cursor, authorization_id)
    if str(authorization.get("actor_id") or "") != str(actor_id):
        raise ValueError("autoattention_actor_changed")
    members = {str(row.get("record_id") or ""): row for row in authorization["manifest"].get("records") or []}
    if any(record_id not in members for record_id in ids):
        raise ValueError("autoattention_member_outside_manifest")
    recipients = []
    for record_id in ids:
        member = members[record_id]
        recipients.append(str(member.get("to") or "").strip().lower())
        old = _original_recipient(member)
        if old and old not in recipients:
            recipients.append(old)
    receipt = _assert_native_receipt(
        cursor, native_receipt_event_id=str(native_receipt_event_id),
        recipients=list(dict.fromkeys(recipients)), now=now,
    )
    claim = receipt["bootstrap_claim"]
    claim_ids = [str(value) for value in claim.get("record_ids") or []]
    if not set(ids).issubset(set(claim_ids)):
        raise ValueError("autoattention_receipt_claim_scope_mismatch")

    reconciled: list[str] = []
    for record_id in ids:
        member = members[record_id]
        lead_id = str(member.get("lead_id") or "")
        workstream_id = str(member.get("workstream_id") or "")
        recipient = _original_recipient(member)
        source_id = str(member.get("in_reply_to") or "")
        source_sent_at = member.get("original_sent_at")
        if not all((lead_id, workstream_id, recipient, source_id, source_sent_at)):
            raise ValueError("autoattention_member_source_missing")
        if not receipt_claim_is_bound(
            cursor, claim, record_id=record_id, recipient=recipient,
            source_message_id=source_id, source_sent_at=source_sent_at,
        ):
            raise ValueError("autoattention_native_claim_unbound")
        # The original, already-sent message predates this follow-up package.
        # Its immutable receipt format does not carry the later follow-up
        # ``record_id``.  Bind it instead to the exact existing thread,
        # sender-account, recipient and sent timestamp from the manifest.
        cursor.execute(
            """SELECT id,payload_json FROM lead_timeline_events
                 WHERE workstream_id=%s AND event_type='history_reconciled'
                   AND payload_json->>'kind' IN ('gmail_sent_header_receipt_v1','riderra_gmail_sent_header_receipt_v1')
                   AND payload_json->>'rfc_message_id'=%s
                 ORDER BY created_at DESC,id DESC LIMIT 2""",
            (workstream_id, source_id),
        )
        original_rows = [_row(row) for row in cursor.fetchall()]
        original_payload = (original_rows[0].get("payload_json") or {}) if len(original_rows) == 1 else {}
        if (
            len(original_rows) != 1
            or str(original_payload.get("rfc_message_id") or "") != source_id
            or str(original_payload.get("sender_account_id") or "") != RIDERRA_SENDER_ACCOUNT_ID
            or str(original_payload.get("recipient") or "").strip().lower() != recipient
            or str(original_payload.get("sent_at") or "") != str(source_sent_at)
        ):
            raise ValueError("autoattention_original_receipt_missing_or_changed")
        cursor.execute(
            """SELECT id,classification,is_human,stops_campaign,occurred_at
                 FROM outreach_inbound_events
                WHERE lead_id=%s AND channel='email' AND occurred_at >= %s
                ORDER BY occurred_at,id FOR UPDATE""",
            (lead_id, source_sent_at),
        )
        inbound = [_row(row) for row in cursor.fetchall()]
        if not inbound or any(
            row.get("classification") != AUTO_CLASSIFICATION
            or row.get("is_human") is not False or row.get("stops_campaign") is not False
            for row in inbound
        ):
            raise ValueError("autoattention_inbound_changed")
        auto_event_ids = [str(row["id"]) for row in inbound]
        cursor.execute(
            """SELECT 1 FROM outreach_suppressions
                 WHERE lead_id=%s AND (expires_at IS NULL OR expires_at>NOW()) LIMIT 1""",
            (lead_id,),
        )
        if cursor.fetchone():
            raise ValueError("autoattention_suppressed")
        cursor.execute(
            """SELECT 1 FROM outreach_learning_events event
                 JOIN outreach_campaigns campaign ON campaign.id=event.campaign_id
                WHERE campaign.lead_id=%s
                  AND event.outcome_type IN ('replied','positive_reply','question','hard_no','unsubscribe','complaint',
                                             'meeting_booked','converted','interested','call_planned','contacts_exchanged',
                                             'pilot_agreed','campaign_launched','joint_project','recurring_partnership','not_relevant','lost')
                LIMIT 1""",
            (lead_id,),
        )
        if cursor.fetchone():
            raise ValueError("autoattention_human_outcome_present")
        cursor.execute(
            """SELECT status,lifecycle_status,status_reason FROM lead_workstreams
                 WHERE id=%s FOR UPDATE""", (workstream_id,)
        )
        state = _row(cursor.fetchone())
        if (state.get("lifecycle_status"), state.get("status_reason")) not in {
            ("needs_attention", "prior_inbound_requires_review"), ("closed_lost", "no_reply"),
        }:
            raise ValueError("autoattention_workstream_changed")
        payload = {
            "kind": KIND, "source": SOURCE, "authorization_id": str(authorization_id),
            "package_sha256": RIDERRA_PACKAGE_SHA256, "record_id": record_id,
            "previous_lifecycle": state["lifecycle_status"], "previous_status_reason": state["status_reason"],
            "new_lifecycle": "closed_lost", "new_status_reason": "no_reply",
            "reviewed_auto_event_ids": auto_event_ids, "native_receipt_event_id": str(native_receipt_event_id),
            "claim_id": str(claim.get("claim_id") or ""),
        }
        cursor.execute(
            """SELECT id,payload_json FROM lead_timeline_events
                 WHERE workstream_id=%s AND event_type='history_reconciled'
                   AND payload_json->>'kind'=%s AND payload_json->>'record_id'=%s
                 ORDER BY created_at DESC,id DESC LIMIT 2""",
            (workstream_id, KIND, record_id),
        )
        existing = [_row(row) for row in cursor.fetchall()]
        if len(existing) > 1:
            raise ValueError("autoattention_reconciliation_ambiguous")
        if existing:
            if existing[0].get("payload_json") != payload:
                raise ValueError("autoattention_reconciliation_changed")
            reconciled.append(record_id)
            continue
        if state.get("lifecycle_status") != "needs_attention" or state.get("status_reason") != "prior_inbound_requires_review":
            raise ValueError("autoattention_reconciliation_missing_for_closed_state")
        cursor.execute(
            """UPDATE lead_workstreams SET lifecycle_status='closed_lost',status_reason='no_reply',
                    next_step='No human reply after verified automatic response; eligible for protected re-review',
                    state_changed_at=NOW(),updated_at=NOW()
                 WHERE id=%s AND lifecycle_status='needs_attention'
                   AND status_reason='prior_inbound_requires_review'""",
            (workstream_id,),
        )
        if cursor.rowcount != 1:
            raise ValueError("autoattention_workstream_race")
        cursor.execute(
            """INSERT INTO lead_timeline_events
                 (id,lead_id,workstream_id,event_type,actor_id,comment,payload_json,created_at)
                 VALUES(%s,%s,%s,'history_reconciled',%s,%s,%s,NOW())""",
            (str(uuid.uuid4()), lead_id, workstream_id, str(actor_id),
             "Verified automatic reply only; no human reply or route failure.", Json(payload)),
        )
        reconciled.append(record_id)
    return {"status": "reconciled", "record_ids": reconciled, "native_receipt_event_id": str(native_receipt_event_id)}
