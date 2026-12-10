"""Fail-closed capacity accounting for the 19-Nov Riderra follow-up package.

This module is deliberately narrow.  It does not send mail, create queues, or
read Gmail itself.  The native worker must first persist a *complete* IMAP Sent
folder observation in ``outreach_sender_account_events``.  This service then
uses that immutable event plus durable queue rows to make a single dispatch
admission decision inside the queue transaction.

The queue row is the reservation ledger: its globally unique idempotency key is
``riderra-followup:<package-sha256>:<record-id>``.  Consequently a retry or a
worker restart cannot reserve the same package record twice.
"""

from __future__ import annotations

from dataclasses import dataclass, asdict
from datetime import datetime, timedelta, timezone
import hashlib
import json
import re
from typing import Any, Iterable, Mapping, Optional


MOSCOW = timezone(timedelta(hours=3))
RIDERRA_FOLLOWUP_DAILY_CAP = 200
SNAPSHOT_MAX_AGE_SECONDS = 300
SNAPSHOT_EVENT_TYPE = "riderra_followup_capacity_snapshot_v1"
SNAPSHOT_SOURCE = "native_email_imap_adapter"
IDEMPOTENCY_PREFIX = "riderra-followup"
HOLDING_STATUSES = frozenset({"queued", "reserved", "sending", "unknown", "retry"})
DELIVERED_STATUSES = frozenset({"sent", "delivered"})


class CapacityError(ValueError):
    """Raised only for programmer/configuration errors, never for a quota deny."""


@dataclass(frozen=True)
class CapacitySnapshot:
    """Native IMAP observation, reconstructed from the durable sender event."""

    sender_account_id: str
    package_sha256: str
    authorization_id: str
    moscow_date: str
    observed_at: datetime
    completed_at: datetime
    complete: bool
    observed_sent_count: int
    sent_rfc_message_ids: frozenset[str]
    snapshot_sha256: str


@dataclass(frozen=True)
class Usage:
    """Deduplicated usage used for one Moscow-day admission decision."""

    observed_sent: int
    unseen_native_sent: int
    active_holds: int
    total: int
    active_package_cohort: int


def _row(value: Any) -> Mapping[str, Any]:
    if value is None:
        return {}
    if isinstance(value, Mapping):
        return value
    raise CapacityError("riderra_followup_capacity_row_shape_invalid")


def _as_utc(value: Any) -> datetime:
    if isinstance(value, datetime):
        result = value
    elif isinstance(value, str):
        try:
            result = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError as exc:
            raise CapacityError("riderra_followup_capacity_snapshot_timestamp_invalid") from exc
    else:
        raise CapacityError("riderra_followup_capacity_snapshot_timestamp_invalid")
    if result.tzinfo is None:
        raise CapacityError("riderra_followup_capacity_snapshot_timestamp_naive")
    return result.astimezone(timezone.utc)


def _norm_message_id(value: Any) -> str:
    """Normalize RFC Message-ID only; arbitrary provider IDs never match it."""
    text = str(value or "").strip().lower()
    if not text:
        return ""
    if text.startswith("<") and text.endswith(">"):
        text = text[1:-1].strip()
    return text


def _canonical_snapshot_payload(payload: Mapping[str, Any]) -> str:
    body = {
        "schema_version": payload.get("schema_version"),
        "source": payload.get("source"),
        "sender_account_id": str(payload.get("sender_account_id") or ""),
        "package_sha256": str(payload.get("package_sha256") or ""),
        "authorization_id": str(payload.get("authorization_id") or ""),
        "moscow_date": str(payload.get("moscow_date") or ""),
        "observed_at": str(payload.get("observed_at") or ""),
        "completed_at": str(payload.get("completed_at") or ""),
        "complete": payload.get("complete"),
        "observed_sent_count": payload.get("observed_sent_count"),
        "sent_uid_keys": sorted({str(value).strip() for value in payload.get("sent_uid_keys") or [] if str(value).strip()}),
        "sent_rfc_message_ids": sorted({_norm_message_id(value) for value in payload.get("sent_rfc_message_ids") or [] if _norm_message_id(value)}),
    }
    return json.dumps(body, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def snapshot_from_event(
    event: Mapping[str, Any],
    *,
    sender_account_id: str,
    package_sha256: str,
    authorization_id: str,
    now_utc: datetime,
) -> CapacitySnapshot:
    """Validate a trusted native observation event, otherwise fail closed.

    The caller cannot inject a count: the event must have been written by the
    native IMAP adapter and includes the RFC IDs for every Sent-folder message
    in the Moscow day.  ``snapshot_sha256`` protects the observation against
    accidental mutation between collection and reservation.
    """
    event = _row(event)
    payload = _row(event.get("payload_json"))
    if str(event.get("event_type") or "") != SNAPSHOT_EVENT_TYPE:
        raise CapacityError("riderra_followup_capacity_snapshot_missing")
    if str(payload.get("source") or "") != SNAPSHOT_SOURCE:
        raise CapacityError("riderra_followup_capacity_snapshot_source_invalid")
    if payload.get("complete") is not True:
        raise CapacityError("riderra_followup_capacity_snapshot_incomplete")
    if str(payload.get("sender_account_id") or "") != str(sender_account_id):
        raise CapacityError("riderra_followup_capacity_snapshot_sender_mismatch")
    if str(payload.get("package_sha256") or "") != str(package_sha256):
        raise CapacityError("riderra_followup_capacity_snapshot_package_mismatch")
    if str(payload.get("authorization_id") or "") != str(authorization_id):
        raise CapacityError("riderra_followup_capacity_snapshot_authorization_mismatch")

    # ``observed_at`` is the immutable IMAP window end captured *before* the
    # read.  A long complete scan must not overwrite it with a newer time.
    observed_at = _as_utc(payload.get("observed_at"))
    completed_at = _as_utc(payload.get("completed_at"))
    now = _as_utc(now_utc)
    if observed_at > completed_at or completed_at > now:
        raise CapacityError("riderra_followup_capacity_snapshot_time_order_invalid")
    if now - observed_at > timedelta(seconds=SNAPSHOT_MAX_AGE_SECONDS):
        raise CapacityError("riderra_followup_capacity_snapshot_stale")
    # ``observed_at`` alone is mutable JSON.  The append-only sender-event
    # timestamp must independently be fresh as well, otherwise an old snapshot
    # could be made to look current by changing only its payload.
    event_created_at = _as_utc(event.get("created_at"))
    if event_created_at > now or now - event_created_at > timedelta(seconds=SNAPSHOT_MAX_AGE_SECONDS):
        raise CapacityError("riderra_followup_capacity_snapshot_event_stale")
    if abs((event_created_at - completed_at).total_seconds()) > 60:
        raise CapacityError("riderra_followup_capacity_snapshot_event_completion_mismatch")
    moscow_date = now.astimezone(MOSCOW).date().isoformat()
    if str(payload.get("moscow_date") or "") != moscow_date:
        raise CapacityError("riderra_followup_capacity_snapshot_day_mismatch")

    uid_keys = [str(value).strip() for value in payload.get("sent_uid_keys") or []]
    if not isinstance(payload.get("sent_uid_keys"), list) or any(not value for value in uid_keys) or len(uid_keys) != len(set(uid_keys)):
        raise CapacityError("riderra_followup_capacity_snapshot_uids_invalid")
    try:
        observed_sent_count = int(payload.get("observed_sent_count"))
    except (TypeError, ValueError) as exc:
        raise CapacityError("riderra_followup_capacity_snapshot_count_invalid") from exc
    if observed_sent_count != len(uid_keys):
        raise CapacityError("riderra_followup_capacity_snapshot_count_mismatch")
    ids = {_norm_message_id(value) for value in payload.get("sent_rfc_message_ids") or []}
    ids.discard("")
    # A valid empty set is technically possible at midnight, but a missing list
    # is not a complete observation.
    if not isinstance(payload.get("sent_rfc_message_ids"), list):
        raise CapacityError("riderra_followup_capacity_snapshot_ids_missing")
    expected_hash = hashlib.sha256(_canonical_snapshot_payload(payload).encode("utf-8")).hexdigest()
    if str(payload.get("snapshot_sha256") or "") != expected_hash:
        raise CapacityError("riderra_followup_capacity_snapshot_hash_invalid")
    return CapacitySnapshot(
        sender_account_id=str(sender_account_id),
        package_sha256=str(package_sha256),
        authorization_id=str(authorization_id),
        moscow_date=moscow_date,
        observed_at=observed_at,
        completed_at=completed_at,
        complete=True,
        observed_sent_count=observed_sent_count,
        sent_rfc_message_ids=frozenset(ids),
        snapshot_sha256=expected_hash,
    )


def expected_idempotency_key(package_sha256: str, record_id: str) -> str:
    package = str(package_sha256 or "").strip().lower()
    record = str(record_id or "").strip().lower()
    if not re.fullmatch(r"[0-9a-f]{64}", package) or not record:
        raise CapacityError("riderra_followup_capacity_identity_invalid")
    return f"{IDEMPOTENCY_PREFIX}:{package}:{record}"


def merge_usage(
    snapshot: CapacitySnapshot,
    queue_rows: Iterable[Mapping[str, Any]],
    *,
    now_utc: datetime,
    package_sha256: str,
) -> Usage:
    """Merge mailbox Sent evidence with native rows without double counting.

    ``sent``/``delivered`` rows whose RFC/provider ID was observed in IMAP are
    already represented by the mailbox set.  Active uncertain rows hold a slot
    until their receipt appears.  A future scheduled row is intentionally not
    a reservation for today's capacity.
    """
    observed_rfc = set(snapshot.sent_rfc_message_ids)
    unseen_native: set[str] = set()
    active: set[str] = set()
    cohort: set[str] = set()
    now = _as_utc(now_utc)
    for raw in queue_rows:
        row = _row(raw)
        queue_id = str(row.get("queue_id") or row.get("id") or "").strip()
        if not queue_id:
            raise CapacityError("riderra_followup_capacity_queue_id_missing")
        status = str(row.get("delivery_status") or "").strip().lower()
        provider_id = _norm_message_id(row.get("provider_message_id"))
        if status in DELIVERED_STATUSES:
            sent_at = row.get("sent_at")
            # A delivered row without a trustworthy timestamp is an unresolved
            # accounting risk, so it holds capacity instead of disappearing.
            if sent_at is None:
                active.add(queue_id)
                continue
            if _as_utc(sent_at).astimezone(MOSCOW).date() != now.astimezone(MOSCOW).date():
                continue
            if provider_id and provider_id in observed_rfc:
                continue
            unseen_native.add(queue_id)
            continue
        if status not in HOLDING_STATUSES:
            continue
        scheduled_at = row.get("scheduled_at")
        # A later slot today is already a durable reservation.  Only a planned
        # future *Moscow day* may wait without consuming today's quota.  An
        # uncertain in-flight state always holds regardless of its schedule.
        if status not in {"sending", "unknown"} and scheduled_at is not None and _as_utc(scheduled_at).astimezone(MOSCOW).date() > now.astimezone(MOSCOW).date():
            continue
        active.add(queue_id)
        if str(row.get("package_sha256") or "") == str(package_sha256):
            cohort.add(queue_id)
    total = snapshot.observed_sent_count + len(unseen_native) + len(active)
    return Usage(
        observed_sent=snapshot.observed_sent_count,
        unseen_native_sent=len(unseen_native),
        active_holds=len(active),
        total=total,
        active_package_cohort=len(cohort),
    )


def decide_capacity(
    *,
    usage: Usage,
    current_queue_is_active: bool,
    max_cohort_size: int,
) -> dict[str, Any]:
    """Pure decision helper; kept separately to make the safety boundary testable."""
    if max_cohort_size < 1 or max_cohort_size > 5:
        raise CapacityError("riderra_followup_capacity_cohort_limit_invalid")
    if usage.active_package_cohort > max_cohort_size:
        return {"allowed": False, "reason_code": "riderra_followup_cohort_limit_reached", "usage": usage}
    # The current queue is already included in the durable active-row ledger.
    projected = usage.total if current_queue_is_active else usage.total + 1
    if projected > RIDERRA_FOLLOWUP_DAILY_CAP:
        return {"allowed": False, "reason_code": "riderra_followup_daily_capacity_reached", "usage": usage}
    return {
        "allowed": True,
        "reason_code": None,
        "usage": usage,
        "remaining": RIDERRA_FOLLOWUP_DAILY_CAP - projected,
        "idempotent": current_queue_is_active,
    }


def _latest_snapshot_event(cursor: Any, sender_account_id: str) -> Mapping[str, Any]:
    cursor.execute(
        """
        SELECT event_type, payload_json, created_at
        FROM outreach_sender_account_events
        WHERE sender_account_id=%s AND event_type=%s
        ORDER BY created_at DESC
        LIMIT 1
        """,
        (sender_account_id, SNAPSHOT_EVENT_TYPE),
    )
    return _row(cursor.fetchone())


def riderra_followup_remaining_capacity(
    cursor: Any,
    sender_account_id: str,
    package_sha256: str,
    authorization_id: str,
    now_utc: Optional[datetime] = None,
    max_cohort_size: int = 5,
) -> dict[str, Any]:
    """Read the maximum safe size of the *next* native follow-up cohort.

    This creates no queue, reservation, claim, event or lock.  It is intended
    for the coordinator before it selects records, so a remaining daily budget
    of one results in one claimed record rather than five campaigns later being
    rejected individually.  The dispatcher still calls the atomic reservation
    guard immediately before a send.
    """
    sender = str(sender_account_id or "")
    package = str(package_sha256 or "")
    authorization = str(authorization_id or "")
    if sender != "5e9ce7db-44d1-49dc-9aed-b35ed7174089" or not package or not authorization:
        return {"allowed": False, "reason_code": "riderra_followup_capacity_policy_missing", "remaining": 0}
    if max_cohort_size < 1 or max_cohort_size > 5:
        raise CapacityError("riderra_followup_capacity_cohort_limit_invalid")
    now = _as_utc(now_utc or datetime.now(timezone.utc))
    try:
        snapshot = snapshot_from_event(
            _latest_snapshot_event(cursor, sender), sender_account_id=sender,
            package_sha256=package, authorization_id=authorization, now_utc=now,
        )
    except CapacityError as exc:
        return {"allowed": False, "reason_code": str(exc), "remaining": 0}
    cursor.execute(
        """
        SELECT q.id AS queue_id,q.delivery_status,q.provider_message_id,q.sent_at,q.scheduled_at,
               c.policy_json->>'riderra_followup_package_sha256' AS package_sha256
          FROM outreachsendqueue q
          JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
          JOIN outreach_campaigns c ON c.id=t.campaign_id
         WHERE q.sender_account_id=%s
           AND q.delivery_status IN ('queued','reserved','sending','unknown','retry','sent','delivered')
        """,
        (sender,),
    )
    usage = merge_usage(snapshot, [dict(row) for row in cursor.fetchall()], now_utc=now, package_sha256=package)
    daily_remaining = max(0, RIDERRA_FOLLOWUP_DAILY_CAP - usage.total)
    cohort_remaining = max(0, max_cohort_size - usage.active_package_cohort)
    available = min(daily_remaining, cohort_remaining)
    if daily_remaining == 0:
        reason = "riderra_followup_daily_capacity_reached"
    elif cohort_remaining == 0:
        reason = "riderra_followup_cohort_limit_reached"
    else:
        reason = None
    return {
        "allowed": available > 0,
        "reason_code": reason,
        "remaining": available,
        "daily_remaining": daily_remaining,
        "cohort_remaining": cohort_remaining,
        "usage": usage,
        "snapshot_sha256": snapshot.snapshot_sha256,
    }


def reserve_riderra_followup_capacity(
    cursor: Any,
    *,
    queue_id: str,
    item: Mapping[str, Any],
    now_utc: Optional[datetime] = None,
    max_cohort_size: int = 5,
) -> dict[str, Any]:
    """Atomically admit one already-created queue row or fail closed.

    This must be called only from the native worker's dispatch transaction after
    it has persisted a current native-IMAP snapshot event.  It never inserts a
    queue; the existing queue row and unique idempotency key are the durable
    reservation.  The surrounding transaction must roll back if later native
    preflight checks reject the item.
    """
    item = _row(item)
    policy = _row(item.get("policy_json"))
    sender = str(item.get("sender_account_id") or "")
    business = str(item.get("business_id") or "")
    package = str(policy.get("riderra_followup_package_sha256") or "")
    authorization = str(policy.get("riderra_followup_authorization_id") or "")
    record_id = str(policy.get("riderra_followup_record_id") or "")
    if not sender or not business or not package or not authorization or not record_id:
        return {"allowed": False, "reason_code": "riderra_followup_capacity_policy_missing", "item": item}
    now = _as_utc(now_utc or datetime.now(timezone.utc))
    key = expected_idempotency_key(package, record_id)

    # The first lock serializes all admissions for this mailbox/Moscow day; the
    # second prevents two contacts for the same lead racing through the package.
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"riderra-followup:{sender}:{now.astimezone(MOSCOW).date().isoformat()}",))
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"riderra-followup-lead:{sender}:{item.get('lead_id')}",))
    cursor.execute(
        """
        SELECT q.id AS queue_id,q.idempotency_key,q.delivery_status,q.provider_message_id,
               q.scheduled_at,q.sender_account_id,q.lead_id,c.business_id,
               c.policy_json->>'riderra_followup_package_sha256' AS package_sha256
        FROM outreachsendqueue q
        JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
        JOIN outreach_campaigns c ON c.id=t.campaign_id
        WHERE q.id=%s
        FOR UPDATE
        """,
        (queue_id,),
    )
    current = _row(cursor.fetchone())
    if not current or str(current.get("sender_account_id") or "") != sender or str(current.get("business_id") or "") != business:
        return {"allowed": False, "reason_code": "riderra_followup_capacity_queue_scope_invalid", "item": item}
    if str(current.get("idempotency_key") or "") != key:
        return {"allowed": False, "reason_code": "riderra_followup_capacity_queue_identity_invalid", "item": item}

    cursor.execute("SELECT id FROM outreachsendqueue WHERE idempotency_key=%s AND id<>%s LIMIT 1", (key, queue_id))
    if cursor.fetchone():
        return {"allowed": False, "reason_code": "riderra_followup_record_already_reserved", "item": item}

    try:
        snapshot = snapshot_from_event(
            _latest_snapshot_event(cursor, sender),
            sender_account_id=sender,
            package_sha256=package,
            authorization_id=authorization,
            now_utc=now,
        )
    except CapacityError as exc:
        return {"allowed": False, "reason_code": str(exc), "item": item}

    cursor.execute(
        """
        SELECT q.id AS queue_id,q.delivery_status,q.provider_message_id,q.sent_at,q.scheduled_at,
               c.policy_json->>'riderra_followup_package_sha256' AS package_sha256
        FROM outreachsendqueue q
        JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
        JOIN outreach_campaigns c ON c.id=t.campaign_id
        WHERE q.sender_account_id=%s
          AND (
              q.delivery_status IN ('queued','reserved','sending','unknown','retry','sent','delivered')
          )
        """,
        (sender,),
    )
    usage = merge_usage(snapshot, [dict(row) for row in cursor.fetchall()], now_utc=now, package_sha256=package)
    current_active = str(current.get("delivery_status") or "").lower() in HOLDING_STATUSES
    decision = decide_capacity(usage=usage, current_queue_is_active=current_active, max_cohort_size=max_cohort_size)
    decision["usage"] = asdict(usage)  # Native preflight audit payload must remain JSON serializable.
    decision.update({"item": item, "reservation_id": str(queue_id), "snapshot_sha256": snapshot.snapshot_sha256})
    return decision
