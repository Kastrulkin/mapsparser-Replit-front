"""Read-only, strict mapping of old delivery failures for Riderra follow-ups.

This helper derives no exceptions.  A record receives reviewed IDs only when
every stored email bounce/permanent-failure for its lead is demonstrably from
an earlier, different recipient and RFC Message-ID.  The caller still runs the
native preflight, which repeats the same protection against new failures.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any
import re


def _text(value: Any) -> str:
    return str(value or "").strip()


def _timestamp(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    parsed = datetime.fromisoformat(_text(value).replace("Z", "+00:00"))
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def _strict_strings(value: Any) -> set[str]:
    if (not isinstance(value, list) or not value
            or any(not isinstance(item, str) or not item.strip() for item in value)):
        raise ValueError("followup_new_or_same_route_failure")
    strings = {_text(item).lower() for item in value}
    if not strings or any(not item for item in strings):
        raise ValueError("followup_new_or_same_route_failure")
    return strings


def _source(record: dict[str, Any]) -> dict[str, Any]:
    recipient = _text(record.get("to")).lower()
    provider_message_id = _text(record.get("in_reply_to")).lower()
    sent_at = record.get("original_sent_at")
    if not recipient or not provider_message_id or not sent_at:
        raise ValueError("followup_failure_source_invalid")
    return {"recipient": recipient, "provider_message_id": provider_message_id,
            "sent_at": _timestamp(sent_at)}


def collect_reviewed_prior_failure_ids(cursor: Any, record: dict[str, Any]) -> list[str]:
    """Return all strictly-safe old failure IDs, or fail closed.

    This function is read-only: it neither annotates DSNs nor changes a lead,
    campaign, suppression, recipient, or authorization.
    """
    source = _source(record)
    lead_id = _text(record.get("lead_id"))
    if not lead_id:
        raise ValueError("followup_failure_source_invalid")
    cursor.execute(
        """SELECT id,raw_payload_json,occurred_at
             FROM outreach_inbound_events
            WHERE lead_id=%s AND channel='email'
              AND classification IN ('permanent_delivery_failure','bounce')
            ORDER BY occurred_at,id""",
        (lead_id,),
    )
    failures = [dict(row) for row in cursor.fetchall()]
    reviewed: list[str] = []
    for failure in failures:
        payload = failure.get("raw_payload_json") or {}
        recipients = _strict_strings(payload.get("dsn_recipient_emails"))
        originals = _strict_strings(payload.get("dsn_original_message_ids"))
        if (any(not re.fullmatch(r"[^<>\s@]+@[^<>\s@]+\.[^<>\s@]+", recipient) for recipient in recipients)
                or any(not re.fullmatch(r"<[^<>\s@]+@[^<>\s@]+>", message_id) for message_id in originals)):
            raise ValueError("followup_new_or_same_route_failure")
        if (source["recipient"] in recipients
                or source["provider_message_id"] in originals
                or _timestamp(failure.get("occurred_at")) >= source["sent_at"]):
            raise ValueError("followup_new_or_same_route_failure")
        failure_id = _text(failure.get("id"))
        if not failure_id:
            raise ValueError("followup_new_or_same_route_failure")
        reviewed.append(failure_id)
    return reviewed
