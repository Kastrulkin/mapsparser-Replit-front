"""Native-IMAP Sent-folder collector for Riderra follow-up capacity.

This is intentionally a small producer, not a dispatcher or a background
sync.  The sole native worker calls it immediately before a bounded Riderra
follow-up cohort.  It reads the configured mailbox in IMAP READONLY mode and
persists one append-only observation event for the capacity guard.
"""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
import hashlib
import json
import re
import uuid
from typing import Any, Callable, Mapping, Optional

try:  # Production import path.
    from services.riderra_followup_capacity_service import (
        MOSCOW,
        SNAPSHOT_EVENT_TYPE,
        SNAPSHOT_SOURCE,
        _canonical_snapshot_payload,
    )
except ImportError:  # Allows the isolated review-tree unit tests to import it.
    from riderra_followup_capacity_service import (  # type: ignore
        MOSCOW,
        SNAPSHOT_EVENT_TYPE,
        SNAPSHOT_SOURCE,
        _canonical_snapshot_payload,
    )


RIDERRA_SENDER_ACCOUNT_ID = "5e9ce7db-44d1-49dc-9aed-b35ed7174089"
RIDERRA_BUSINESS_ID = "edbd961a-273f-4f15-836e-33aacc0aa0e3"
RIDERRA_SENDER_IDENTITY = "riderracs@gmail.com"
MAX_SENT_WINDOW_MESSAGES = 20_000
IMAP_TIMEOUT_SECONDS = 60
IMAP_TOTAL_TIMEOUT_SECONDS = 300


class UsageSnapshotError(ValueError):
    """Fail-closed collector error.  Callers must not queue when it is raised."""


def _as_utc(value: Any) -> datetime:
    if isinstance(value, datetime):
        result = value
    elif isinstance(value, str):
        try:
            result = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError as exc:
            raise UsageSnapshotError("riderra_followup_usage_timestamp_invalid") from exc
    else:
        raise UsageSnapshotError("riderra_followup_usage_timestamp_invalid")
    if result.tzinfo is None:
        raise UsageSnapshotError("riderra_followup_usage_timestamp_naive")
    return result.astimezone(timezone.utc)


def _message_id(value: Any) -> str:
    text = str(value or "").strip().lower()
    if text.startswith("<") and text.endswith(">"):
        text = text[1:-1].strip()
    return text


def _validate_sender(sender_account: Mapping[str, Any]) -> None:
    if (
        str(sender_account.get("id") or "") != RIDERRA_SENDER_ACCOUNT_ID
        or str(sender_account.get("business_id") or "") != RIDERRA_BUSINESS_ID
        or str(sender_account.get("scope_type") or "") != "business"
        or str(sender_account.get("channel") or "").lower() != "email"
        or str(sender_account.get("sender_identity") or "").strip().lower() != RIDERRA_SENDER_IDENTITY
    ):
        raise UsageSnapshotError("riderra_followup_usage_sender_scope_invalid")


def _default_fetcher(
    sender_account: Mapping[str, Any], *, since_at: datetime, until_at: datetime
) -> Mapping[str, Any]:
    """Use the already-configured native adapter; it owns credentials/config."""
    from services.outreach_email_adapter import fetch_complete_mailbox_window

    return fetch_complete_mailbox_window(
        dict(sender_account),
        mailbox="sent",
        since_at=since_at,
        until_at=until_at,
        max_messages=MAX_SENT_WINDOW_MESSAGES,
        recipient_emails=None,
        timeout=IMAP_TIMEOUT_SECONDS,
        total_timeout=IMAP_TOTAL_TIMEOUT_SECONDS,
    )


def _window(now_utc: datetime) -> tuple[datetime, datetime, str]:
    now = _as_utc(now_utc)
    day = now.astimezone(MOSCOW).date()
    start = datetime.combine(day, datetime.min.time(), tzinfo=MOSCOW).astimezone(timezone.utc)
    return start, now, day.isoformat()


def collect_riderra_followup_usage_snapshot(
    sender_account: Mapping[str, Any],
    *,
    package_sha256: str,
    authorization_id: str,
    now_utc: Optional[datetime] = None,
    completed_at_utc: Optional[datetime] = None,
    fetcher: Optional[Callable[..., Mapping[str, Any]]] = None,
) -> dict[str, Any]:
    """Read one complete Moscow-day Sent window and return a capacity payload.

    No database/event write happens here, which also makes this a safe readonly
    diagnostic when called with an injected production adapter.  Any partial
    folder, pagination or identity anomaly raises instead of returning a count.
    """
    _validate_sender(sender_account)
    package = str(package_sha256 or "").lower().strip()
    if not re.fullmatch(r"[0-9a-f]{64}", package) or not str(authorization_id or "").strip():
        raise UsageSnapshotError("riderra_followup_usage_authorization_invalid")
    # The window closes before the IMAP connection starts.  Do not replace that
    # point with completion time: a slow scan must retain its true coverage.
    observed_at = _as_utc(now_utc or datetime.now(timezone.utc))
    since_at, until_at, moscow_date = _window(observed_at)
    result = (fetcher or _default_fetcher)(sender_account, since_at=since_at, until_at=until_at)
    if not isinstance(result, Mapping):
        raise UsageSnapshotError("riderra_followup_usage_fetch_shape_invalid")
    folder = result.get("folder")
    messages = result.get("messages")
    if not isinstance(folder, Mapping) or not isinstance(messages, list):
        raise UsageSnapshotError("riderra_followup_usage_fetch_shape_invalid")
    if folder.get("role") != "sent" or not str(folder.get("name") or ""):
        raise UsageSnapshotError("riderra_followup_usage_sent_folder_unavailable")
    uidvalidity = folder.get("uidvalidity")
    try:
        uidvalidity = int(uidvalidity)
    except (TypeError, ValueError) as exc:
        raise UsageSnapshotError("riderra_followup_usage_uidvalidity_invalid") from exc
    if uidvalidity < 1:
        raise UsageSnapshotError("riderra_followup_usage_uidvalidity_invalid")
    # The native adapter gives exact counts for its whole unscoped window.  If
    # these disagree, pagination/fetching was partial and capacity is unknown.
    for key in ("matched_uid_count", "fetched_uid_count", "body_checked_uid_count", "window_message_count"):
        if int(folder.get(key, -1)) != len(messages):
            raise UsageSnapshotError("riderra_followup_usage_partial_fetch")
    uid_keys: list[str] = []
    rfc_ids: list[str] = []
    for message in messages:
        if not isinstance(message, Mapping):
            raise UsageSnapshotError("riderra_followup_usage_message_shape_invalid")
        internal_at = _as_utc(message.get("mailbox_internal_at"))
        if not (since_at <= internal_at <= until_at) or internal_at.astimezone(MOSCOW).date().isoformat() != moscow_date:
            raise UsageSnapshotError("riderra_followup_usage_internaldate_outside_window")
        uid = str(message.get("mailbox_uid") or "").strip()
        if not uid.isdigit() or int(uid) < 1:
            raise UsageSnapshotError("riderra_followup_usage_uid_invalid")
        uid_keys.append(f"{uidvalidity}:{uid}")
        normalized = _message_id(message.get("message_id"))
        if normalized:
            rfc_ids.append(normalized)
    if len(uid_keys) != len(set(uid_keys)):
        raise UsageSnapshotError("riderra_followup_usage_duplicate_uid")
    completed_at = _as_utc(completed_at_utc or (observed_at if now_utc is not None else datetime.now(timezone.utc)))
    if completed_at < observed_at:
        raise UsageSnapshotError("riderra_followup_usage_completion_before_window")
    payload = {
        "schema_version": 1,
        "source": SNAPSHOT_SOURCE,
        "sender_account_id": RIDERRA_SENDER_ACCOUNT_ID,
        "package_sha256": package,
        "authorization_id": str(authorization_id),
        "moscow_date": moscow_date,
        "observed_at": observed_at.isoformat(),
        "completed_at": completed_at.isoformat(),
        "complete": True,
        "observed_sent_count": len(uid_keys),
        "sent_uid_keys": uid_keys,
        # RFC IDs bridge native queue rows to IMAP messages.  They are not used
        # to count physical messages because absent/repeated headers are valid.
        "sent_rfc_message_ids": rfc_ids,
        "folder_uidvalidity": uidvalidity,
        "folder_high_watermark_uid": folder.get("high_watermark_uid"),
        "window_start_utc": since_at.isoformat(),
        "window_end_utc": until_at.isoformat(),
    }
    payload["snapshot_sha256"] = hashlib.sha256(
        _canonical_snapshot_payload(payload).encode("utf-8")
    ).hexdigest()
    return payload


def persist_riderra_followup_usage_snapshot(cursor: Any, payload: Mapping[str, Any]) -> dict[str, Any]:
    """Append a native-worker observation event; this function never sends mail."""
    if str(payload.get("source") or "") != SNAPSHOT_SOURCE or payload.get("complete") is not True:
        raise UsageSnapshotError("riderra_followup_usage_payload_invalid")
    event_id = str(uuid.uuid4())
    cursor.execute(
        """
        INSERT INTO outreach_sender_account_events
            (id,sender_account_id,event_type,payload_json,created_at)
        VALUES (%s,%s,%s,%s::jsonb,NOW())
        RETURNING id,created_at
        """,
        (event_id, RIDERRA_SENDER_ACCOUNT_ID, SNAPSHOT_EVENT_TYPE, json.dumps(dict(payload), sort_keys=True)),
    )
    row = cursor.fetchone()
    if not row:
        raise UsageSnapshotError("riderra_followup_usage_event_persist_failed")
    created_at = row.get("created_at") if isinstance(row, Mapping) else row[1]
    return {"event_id": str(row.get("id") if isinstance(row, Mapping) else row[0]), "created_at": _as_utc(created_at), "payload": dict(payload)}


def collect_and_persist_riderra_followup_usage_snapshot(
    cursor: Any,
    sender_account: Mapping[str, Any],
    *,
    package_sha256: str,
    authorization_id: str,
    now_utc: Optional[datetime] = None,
    completed_at_utc: Optional[datetime] = None,
    fetcher: Optional[Callable[..., Mapping[str, Any]]] = None,
) -> dict[str, Any]:
    """Sole-worker convenience API: collect readonly, then append one event."""
    payload = collect_riderra_followup_usage_snapshot(
        sender_account,
        package_sha256=package_sha256,
        authorization_id=authorization_id,
        now_utc=now_utc,
        completed_at_utc=completed_at_utc,
        fetcher=fetcher,
    )
    return persist_riderra_followup_usage_snapshot(cursor, payload)
