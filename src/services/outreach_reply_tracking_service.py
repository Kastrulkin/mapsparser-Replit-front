"""Known-lead conversation bindings and channel-neutral inbound processing."""

from __future__ import annotations

import hashlib
import json
import os
import re
import uuid
from datetime import date, datetime, time, timedelta, timezone
from typing import Any

from psycopg2.extras import Json

from services.outreach_relationship_service import upsert_relationship_from_reply
from services.outreach_safety_service import recipient_key
from services.sales_room_helpers import make_sales_room_url


HUMAN_NEGATIVE = {"not_interested", "unsubscribe", "complaint"}
TECHNICAL = {
    "out_of_office", "bounce", "temporary_delivery_failure",
    "permanent_delivery_failure", "system_acknowledgement",
}
CONFIRMED_CONTACT_STATUSES = {"confirmed_source", "verified"}


def normalize_external_peer(channel: str, value: Any) -> str:
    raw = str(value or "").strip()
    if channel == "email":
        return raw.lower()
    if channel == "telegram":
        for prefix in ("https://t.me/", "http://t.me/", "https://telegram.me/", "http://telegram.me/"):
            if raw.startswith(prefix):
                raw = raw.split(prefix, 1)[1]
                break
        if raw.casefold().startswith(("m/", "c/", "s/", "joinchat/")):
            return ""
        return raw.lstrip("@").lower()
    return raw


def business_tracking_enabled(business_id: str | None, channel: str) -> bool:
    flag = os.getenv(f"OUTREACH_{channel.upper()}_THREAD_SYNC_ENABLED", "false")
    if flag.strip().lower() not in {"1", "true", "yes", "on"}:
        return False
    allowed = {
        item.strip() for item in os.getenv("OUTREACH_THREAD_SYNC_BUSINESS_IDS", "").split(",")
        if item.strip()
    }
    return bool(business_id and business_id in allowed)


def resolve_known_contact_binding(
    cursor: Any,
    *,
    sender_account_id: str,
    channel: str,
    external_peer_id: str,
    binding_source: str = "contact_match",
) -> dict[str, Any] | None:
    """Return/create a binding only when one confirmed contact maps to one workstream."""
    peer = normalize_external_peer(channel, external_peer_id)
    if not peer:
        return None
    peer_variants = [peer]
    if channel == "telegram":
        peer_variants.extend([f"@{peer}", f"https://t.me/{peer}", f"http://t.me/{peer}"])
    cursor.execute(
        """
        SELECT binding.*
        FROM outreach_thread_bindings binding
        WHERE binding.sender_account_id = %s
          AND binding.channel = %s
          AND binding.external_peer_id = %s
          AND binding.status = 'active'
        """,
        (sender_account_id, channel, peer),
    )
    existing = cursor.fetchone()
    if existing:
        return dict(existing)
    cursor.execute(
        """
        SELECT DISTINCT workstream.id AS workstream_id, workstream.lead_id,
               workstream.client_business_id AS business_id,
               sender.scope_type AS sender_scope_type
        FROM lead_contact_points contact
        JOIN lead_workstreams workstream ON workstream.lead_id = contact.lead_id
        JOIN outreach_sender_accounts sender ON sender.id = %s
        WHERE contact.contact_type = %s
          AND LOWER(BTRIM(contact.normalized_value)) = ANY(%s)
          AND contact.verification_status = ANY(%s)
          AND workstream.workstream_type IN (
              'client_partnership', 'creator_collaboration', 'localos_sales'
          )
          AND (
              (sender.scope_type = 'business' AND workstream.client_business_id = sender.business_id)
              OR sender.scope_type = 'platform'
          )
          AND (
              workstream.client_business_id = ANY(%s)
              OR (
                  sender.scope_type = 'platform'
                  AND workstream.workstream_type = 'localos_sales'
              )
          )
        """,
        (
            sender_account_id, channel, peer_variants, list(CONFIRMED_CONTACT_STATUSES),
            [item.strip() for item in os.getenv("OUTREACH_THREAD_SYNC_BUSINESS_IDS", "").split(",") if item.strip()],
        ),
    )
    candidates = [dict(row) for row in cursor.fetchall()]
    if len(candidates) != 1:
        return None
    candidate = candidates[0]
    platform_tracking_enabled = (
        candidate.get("sender_scope_type") == "platform"
        and str(os.getenv(f"OUTREACH_{channel.upper()}_THREAD_SYNC_ENABLED", "false"))
        .strip().lower() in {"1", "true", "yes", "on"}
    )
    if not platform_tracking_enabled and not business_tracking_enabled(
        str(candidate.get("business_id") or ""), channel,
    ):
        return None
    binding_id = str(uuid.uuid4())
    cursor.execute(
        """
        INSERT INTO outreach_thread_bindings (
            id, business_id, workstream_id, lead_id, sender_account_id,
            channel, external_peer_id, status, binding_source, created_at, updated_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, 'active', %s, NOW(), NOW())
        ON CONFLICT DO NOTHING
        RETURNING *
        """,
        (
            binding_id, candidate.get("business_id"), candidate.get("workstream_id"),
            candidate.get("lead_id"), sender_account_id, channel, peer, binding_source,
        ),
    )
    row = cursor.fetchone()
    if row:
        return dict(row)
    cursor.execute(
        """
        SELECT * FROM outreach_thread_bindings
        WHERE sender_account_id = %s AND channel = %s
          AND external_peer_id = %s AND status = 'active'
        """,
        (sender_account_id, channel, peer),
    )
    recovered = cursor.fetchone()
    return dict(recovered) if recovered else None


def update_binding_cursor(
    cursor: Any,
    *,
    binding_id: str,
    provider_event_id: str,
    external_thread_id: str | None = None,
) -> None:
    cursor.execute(
        """
        UPDATE outreach_thread_bindings
        SET last_processed_event_id = %s,
            external_thread_id = COALESCE(NULLIF(%s, ''), external_thread_id),
            last_processed_at = NOW(), updated_at = NOW()
        WHERE id = %s
        """,
        (provider_event_id, external_thread_id or "", binding_id),
    )


def _next_action_at(raw_reply: str, occurred_at: datetime) -> datetime:
    lowered = raw_reply.lower()
    if "завтра" in lowered:
        target = occurred_at.date() + timedelta(days=1)
        return datetime.combine(target, time(hour=10), tzinfo=occurred_at.tzinfo or timezone.utc)
    iso_match = re.search(r"\b(20\d{2})-(\d{2})-(\d{2})\b", raw_reply)
    if iso_match:
        try:
            target = date(*map(int, iso_match.groups()))
            return datetime.combine(target, time(hour=10), tzinfo=occurred_at.tzinfo or timezone.utc)
        except ValueError:
            pass
    dotted = re.search(r"\b([0-3]?\d)[./]([01]?\d)(?:[./](20\d{2}))?\b", raw_reply)
    if dotted:
        try:
            day, month = int(dotted.group(1)), int(dotted.group(2))
            year = int(dotted.group(3) or occurred_at.year)
            target = date(year, month, day)
            if target < occurred_at.date() and dotted.group(3) is None:
                target = date(year + 1, month, day)
            return datetime.combine(target, time(hour=10), tzinfo=occurred_at.tzinfo or timezone.utc)
        except ValueError:
            pass
    target = occurred_at.date() + timedelta(days=1)
    return datetime.combine(target, time(hour=10), tzinfo=occurred_at.tzinfo or timezone.utc)


def _normalize_event_time(value: Any) -> datetime:
    if isinstance(value, datetime):
        return value
    raw = str(value or "").strip()
    if raw:
        try:
            return datetime.fromisoformat(raw.replace("Z", "+00:00"))
        except ValueError:
            pass
    return datetime.now(timezone.utc)


def _room_for_workstream(
    cursor: Any, workstream_id: str, *, private_only: bool = False,
) -> dict[str, Any] | None:
    visibility_filter = "AND visibility = 'private'" if private_only else ""
    cursor.execute(
        f"""
        SELECT id, slug FROM sales_rooms
        WHERE workstream_id = %s {visibility_filter}
        ORDER BY created_at LIMIT 1
        """,
        (workstream_id,),
    )
    row = cursor.fetchone()
    return dict(row) if row else None


def _append_only_binding(binding: dict[str, Any]) -> bool:
    metadata = binding.get("metadata_json")
    return isinstance(metadata, dict) and metadata.get("reply_sync_mode") == "append_only"


def _captures_outgoing(binding: dict[str, Any]) -> bool:
    metadata = binding.get("metadata_json")
    return isinstance(metadata, dict) and metadata.get("capture_outgoing") is True


def _timeline_marker(
    binding: dict[str, Any], *, sender_account_id: str, channel: str, provider_event_id: str,
) -> str:
    """Keep a provider event unique within the explicitly bound conversation."""
    return ":".join((
        channel, sender_account_id, str(binding.get("external_peer_id") or ""),
        str(binding.get("workstream_id") or ""), provider_event_id,
    ))


def _append_bound_timeline_event(
    cursor: Any,
    *,
    binding: dict[str, Any],
    sender_account_id: str,
    channel: str,
    provider_event_id: str,
    direction: str,
    body: str,
    occurred_at: datetime,
    raw_payload: dict[str, Any] | None,
) -> bool:
    marker = _timeline_marker(
        binding, sender_account_id=sender_account_id, channel=channel,
        provider_event_id=provider_event_id,
    )
    # The earlier approved UI audit uses a numeric provider id and the external
    # account/peer IDs. Match that exact evidence without relying on body text.
    event_parts = provider_event_id.split(":")
    telegram_account_id = event_parts[1] if channel == "telegram" and len(event_parts) == 3 else ""
    telegram_message_id = event_parts[2] if telegram_account_id else ""
    metadata = binding.get("metadata_json") or {}
    verified_peer_id = str(metadata.get("verified_peer_id") or "")
    audit_directions = [direction, "outbound"] if direction == "outgoing" else [direction]
    cursor.execute(
        """
        SELECT 1 FROM lead_timeline_events
        WHERE lead_id = %s AND (
            payload_json->>'reply_sync_marker' = %s
            OR (
                payload_json->>'provider_message_id' = %s
                AND payload_json->>'channel' = %s
                AND payload_json->>'sender_account_id' = %s
                AND payload_json->>'external_peer_id' = %s
                AND payload_json->>'workstream_id' = %s
                AND payload_json->>'direction' = %s
            )
            OR (
                event_type = 'history_reconciled'
                AND %s <> '' AND %s <> ''
                AND payload_json->>'source_account_id' = %s
                AND payload_json->>'peer_id' = %s
                AND payload_json->>'provider_message_id' = %s
                AND payload_json->>'workstream_id' = %s
                AND payload_json->>'direction' = ANY(%s)
            )
        )
        LIMIT 1
        """,
        (
            binding.get("lead_id"), marker, provider_event_id, channel, sender_account_id,
            binding.get("external_peer_id"), binding.get("workstream_id"), direction,
            telegram_account_id, verified_peer_id, telegram_account_id, verified_peer_id,
            telegram_message_id, binding.get("workstream_id"), audit_directions,
        ),
    )
    if cursor.fetchone():
        return False
    payload = {
        "reply_sync_marker": marker,
        "provider_message_id": provider_event_id,
        "sender_account_id": sender_account_id,
        "external_peer_id": binding.get("external_peer_id"),
        "workstream_id": binding.get("workstream_id"),
        "channel": channel,
        "direction": direction,
        "occurred_at": occurred_at.isoformat(),
        "raw_payload": raw_payload or {},
    }
    cursor.execute(
        """
        INSERT INTO lead_timeline_events (
            id, lead_id, workstream_id, event_type, comment, payload_json, created_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s)
        """,
        (
            str(uuid.uuid4()), binding.get("lead_id"), binding.get("workstream_id"),
            f"reply_sync_{direction}", body, Json(payload), occurred_at,
        ),
    )
    return True


def _update_append_only_binding_metadata(
    cursor: Any,
    *,
    binding: dict[str, Any],
    direction: str,
    body: str,
    occurred_at: datetime,
    provider_event_id: str,
) -> None:
    update = {
        "last_reply_direction": direction,
        "last_reply_text": body,
        "last_reply_at": occurred_at.isoformat(),
        "last_reply_provider_message_id": provider_event_id,
        "unread_reply": direction == "inbound",
    }
    cursor.execute(
        """
        UPDATE outreach_thread_bindings
        SET metadata_json = COALESCE(metadata_json, '{}'::jsonb) || %s,
            updated_at = NOW()
        WHERE id = %s
        """,
        (Json(update), binding.get("id")),
    )


def _append_only_room_message(
    cursor: Any, *, room: dict[str, Any], body: str, channel: str,
    provider_event_id: str, occurred_at: datetime, direction: str,
) -> str:
    """Return the inserted or already-present room message ID for this provider event."""
    author_type = "recipient" if direction == "inbound" else "owner"
    cursor.execute(
        """
        INSERT INTO sales_room_messages (
            id, room_id, author_type, body_text, direction, source_channel,
            provider_event_id, delivery_status, occurred_at, idempotency_key,
            accepted_at, processed_at, content_sha256, archive_status,
            content_retention_until, metadata_retention_until, created_at
        ) VALUES (
            %s, %s, %s, %s, %s, %s, %s, 'received', %s, %s,
            NOW(), NOW(), %s, 'pending', NOW() + INTERVAL '1 year',
            NOW() + INTERVAL '2 years', NOW()
        ) ON CONFLICT DO NOTHING RETURNING id
        """,
        (
            str(uuid.uuid4()), room.get("id"), author_type, body, direction, channel,
            provider_event_id, occurred_at, f"{direction}:{channel}:{provider_event_id}",
            hashlib.sha256(body.encode("utf-8")).hexdigest(),
        ),
    )
    row = cursor.fetchone()
    if row:
        return str(dict(row).get("id"))
    cursor.execute(
        """
        SELECT id FROM sales_room_messages
        WHERE room_id = %s AND source_channel = %s AND provider_event_id = %s
        ORDER BY created_at LIMIT 1
        """,
        (room.get("id"), channel, provider_event_id),
    )
    existing = cursor.fetchone()
    if not existing:
        raise RuntimeError("reply_sync_room_message_missing")
    return str(dict(existing).get("id"))


def _suppress_scoped_negative_reply(
    cursor: Any, *, binding: dict[str, Any], classification: str,
) -> None:
    if classification not in HUMAN_NEGATIVE:
        return
    workstream_id = str(binding.get("workstream_id") or "")
    cursor.execute(
        """
        INSERT INTO outreach_suppressions (
            id, lead_id, workstream_id, scope_type, business_id, recipient_key,
            reason_code, source, created_at, updated_at
        ) SELECT %s, %s, %s, 'business', %s, %s, %s, 'reply_tracking', NOW(), NOW()
        WHERE NOT EXISTS (
            SELECT 1 FROM outreach_suppressions WHERE workstream_id = %s AND reason_code = %s
        )
        """,
        (
            str(uuid.uuid4()), binding.get("lead_id"), workstream_id,
            str(binding.get("business_id") or "") or None,
            recipient_key(str(binding.get("lead_id") or "")), classification,
            workstream_id, classification,
        ),
    )


def _enqueue_yougile_sync(
    cursor: Any,
    *,
    inbound_event_id: str | None,
    message_id: str | None,
    binding: dict[str, Any],
    room: dict[str, Any] | None,
    channel: str,
    classification: str,
    raw_reply: str,
    next_action_at: datetime | None,
    occurred_at: datetime,
    event_kind: str = "inbound_reply",
    provider_event_id: str | None = None,
) -> None:
    append_only = _append_only_binding(binding)
    business_id = str(binding.get("business_id") or "")
    cursor.execute(
        """
        SELECT id FROM agent_integrations
        WHERE business_id = %s AND provider = 'yougile' AND status = 'active'
        ORDER BY updated_at DESC LIMIT 1
        """,
        (business_id,),
    )
    if not cursor.fetchone():
        if append_only:
            raise RuntimeError("yougile_integration_missing")
        return
    touch_context: dict[str, Any] = {}
    if inbound_event_id:
        cursor.execute(
            """
            SELECT touch.id AS touch_id, touch.sequence_index + 1 AS touch_number
            FROM outreach_inbound_events inbound
            LEFT JOIN outreach_campaign_touches touch ON touch.id = inbound.touch_id
            WHERE inbound.id = %s
            LIMIT 1
            """,
            (inbound_event_id,),
        )
        touch_row = cursor.fetchone()
        touch_context = dict(touch_row) if touch_row else {}
    event_id = str(uuid.uuid4())
    if append_only:
        event_id = str(uuid.uuid5(
            uuid.NAMESPACE_URL,
            f"localos-reply-projection:{event_kind}:{binding.get('workstream_id')}:{channel}:{provider_event_id or inbound_event_id}",
        ))
    event_payload = {
        "event_kind": event_kind,
        "inbound_event_id": inbound_event_id,
        "touch_id": str(touch_context.get("touch_id") or "") or None,
        "touch_number": touch_context.get("touch_number"),
        "workstream_id": str(binding.get("workstream_id") or ""),
        "lead_id": str(binding.get("lead_id") or ""),
        "channel": channel,
        "classification": classification,
        "provider_message_id": provider_event_id,
    }
    event_json = json.dumps(event_payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    event_hash = hashlib.sha256(event_json.encode("utf-8")).hexdigest()
    conflict_suffix = "ON CONFLICT (id) DO NOTHING" if append_only else ""
    cursor.execute(
        f"""
        INSERT INTO communication_events (
            id, message_id, room_id, event_type, sender_ref, channel,
            provider_event_id, occurred_at, content_sha256, completeness_status,
            metadata_json, content_retention_until, metadata_retention_until,
            event_sha256, created_at
        ) VALUES (
            %s, %s, %s, 'processed', %s, %s, %s, %s, %s, 'complete',
            %s, NOW() + INTERVAL '1 year', NOW() + INTERVAL '2 years', %s, NOW()
        ) {conflict_suffix}
        """,
        (
            event_id, message_id, (room or {}).get("id"), binding.get("external_peer_id"), channel,
            provider_event_id or inbound_event_id, occurred_at, hashlib.sha256(raw_reply.encode("utf-8")).hexdigest(),
            Json(event_payload), event_hash,
        ),
    )
    outbox_payload = {
        **event_payload,
        "business_id": business_id,
        "reply_excerpt": raw_reply[:1000],
        "full_body": raw_reply,
        "direction": "outgoing" if event_kind == "manual_outgoing" else "incoming",
        "occurred_at": occurred_at.isoformat(),
        "next_action_at": next_action_at.isoformat() if next_action_at else None,
        "room_url": make_sales_room_url(str((room or {}).get("slug") or "")),
    }
    if append_only:
        outbox_payload.update({"preserve_manual_action": True, "require_existing_task": True})
    payload_json = json.dumps(outbox_payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    cursor.execute(
        """
        INSERT INTO communication_outbox (
            id, event_id, object_kind, payload_json, payload_sha256,
            status, attempts, next_attempt_at, created_at, updated_at
        ) VALUES (%s, %s, 'yougile_task_sync', %s, %s, 'pending', 0, NOW(), NOW(), NOW())
        ON CONFLICT (event_id, object_kind) DO NOTHING
        """,
        (str(uuid.uuid4()), event_id, Json(outbox_payload), hashlib.sha256(payload_json.encode("utf-8")).hexdigest()),
    )


def record_bound_inbound_event(
    cursor: Any,
    *,
    binding: dict[str, Any],
    sender_account_id: str,
    channel: str,
    provider_event_id: str,
    raw_reply: str,
    classification: dict[str, Any],
    occurred_at: datetime | str | None = None,
    raw_payload: dict[str, Any] | None = None,
) -> str:
    """Atomically persist a known-lead inbound event and all LocalOS projections."""
    body = str(raw_reply or "").strip()
    if not body or not provider_event_id:
        return "unmatched"
    scoped_room = None
    if _append_only_binding(binding):
        scoped_room = _room_for_workstream(
            cursor, str(binding.get("workstream_id") or ""), private_only=True,
        )
        if not scoped_room:
            raise RuntimeError("reply_sync_room_missing")
    # A Gmail message can appear in multiple folders with different UIDs.
    # Serialize by RFC Message-ID and sender, rather than folder-local identifiers.
    message_id = str((raw_payload or {}).get("message_id") or "").strip().lower()
    if channel == "email" and message_id:
        cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))",
                       (f"email-inbound:{sender_account_id}:{message_id}",))
        cursor.execute("""SELECT id FROM outreach_inbound_events
            WHERE sender_account_id=%s AND channel='email'
              AND LOWER(BTRIM(raw_payload_json->>'message_id'))=%s LIMIT 1""",
            (sender_account_id, message_id))
        if cursor.fetchone():
            return "duplicate"
    event_time = _normalize_event_time(occurred_at)
    event_id = str(uuid.uuid4())
    classification_name = str(classification.get("classification") or "human_unknown")
    is_human = bool(classification.get("is_human"))
    stops_campaign = bool(classification.get("stops_campaign"))
    payload = {**(raw_payload or {}), "raw_reply": body}
    cursor.execute(
        """
        INSERT INTO outreach_inbound_events (
            id, campaign_id, touch_id, lead_id, workstream_id, sender_account_id,
            channel, provider_event_id, event_type, classification, is_human,
            stops_campaign, confidence, raw_payload_json, classified_by,
            occurred_at, created_at
        ) VALUES (
            %s, NULL, NULL, %s, %s, %s, %s, %s, 'reply', %s, %s, %s, %s,
            %s, 'reply_tracking_v1', %s, NOW()
        )
        ON CONFLICT DO NOTHING RETURNING id
        """,
        (
            event_id, binding.get("lead_id"), binding.get("workstream_id"), sender_account_id,
            channel, provider_event_id, classification_name, is_human, stops_campaign,
            float(classification.get("confidence") or 0), Json(payload), event_time,
        ),
    )
    if not cursor.fetchone():
        if _append_only_binding(binding):
            cursor.execute(
                """SELECT lead_id, workstream_id, sender_account_id FROM outreach_inbound_events
                WHERE channel = %s AND provider_event_id = %s LIMIT 1""",
                (channel, provider_event_id),
            )
            existing_event = cursor.fetchone()
            expected = (
                str(binding.get("lead_id") or ""), str(binding.get("workstream_id") or ""),
                str(sender_account_id or ""),
            )
            actual = tuple(str(dict(existing_event).get(key) or "") for key in (
                "lead_id", "workstream_id", "sender_account_id",
            )) if existing_event else ()
            if actual != expected:
                raise RuntimeError("reply_sync_duplicate_binding_mismatch")
            # A prior import may have created the inbound row but crashed before
            # its private-room/YouGile projections.  Reconcile those idempotently
            # without advancing the binding cursor or creating another inbound row.
            _append_bound_timeline_event(
                cursor, binding=binding, sender_account_id=sender_account_id, channel=channel,
                provider_event_id=provider_event_id, direction="inbound", body=body,
                occurred_at=event_time, raw_payload=payload,
            )
            message_id = _append_only_room_message(
                cursor, room=scoped_room, body=body, channel=channel,
                provider_event_id=provider_event_id, occurred_at=event_time, direction="inbound",
            )
            _enqueue_yougile_sync(
                cursor, inbound_event_id=None, message_id=message_id, binding=binding,
                room=scoped_room, channel=channel, classification=classification_name,
                raw_reply=body, next_action_at=None, occurred_at=event_time,
                provider_event_id=provider_event_id,
            )
            if is_human:
                cursor.execute(
                    """UPDATE outreach_campaigns SET status = 'stopped', stop_reason = %s, updated_at = NOW()
                    WHERE workstream_id = %s AND status IN ('approved', 'active', 'paused')""",
                    (f"reply:{classification_name}", binding.get("workstream_id")),
                )
                cursor.execute(
                    """UPDATE outreach_campaign_touches touch SET status = 'cancelled',
                    preflight_reason = 'reply_received', updated_at = NOW() FROM outreach_campaigns campaign
                    WHERE touch.campaign_id = campaign.id AND campaign.workstream_id = %s
                    AND touch.status IN ('approved', 'scheduled', 'queued', 'awaiting_manual_send', 'paused')""",
                    (binding.get("workstream_id"),),
                )
                cursor.execute(
                    """UPDATE outreachsendqueue SET delivery_status = 'cancelled',
                    preflight_reason = 'reply_received', error_text = NULL, updated_at = NOW()
                    WHERE workstream_id = %s AND delivery_status IN ('queued', 'retry', 'paused')""",
                    (binding.get("workstream_id"),),
                )
                _suppress_scoped_negative_reply(
                    cursor, binding=binding, classification=classification_name,
                )
        return "duplicate"
    update_binding_cursor(
        cursor,
        binding_id=str(binding.get("id") or ""),
        provider_event_id=provider_event_id,
        external_thread_id=str(payload.get("thread_id") or "") or None,
    )
    if _append_only_binding(binding):
        timeline_recorded = _append_bound_timeline_event(
            cursor, binding=binding, sender_account_id=sender_account_id, channel=channel,
            provider_event_id=provider_event_id, direction="inbound", body=body,
            occurred_at=event_time, raw_payload=payload,
        )
        _update_append_only_binding_metadata(
            cursor, binding=binding, direction="inbound", body=body,
            occurred_at=event_time, provider_event_id=provider_event_id,
        )
        room = scoped_room
        message_id = _append_only_room_message(
            cursor, room=room, body=body, channel=channel,
            provider_event_id=provider_event_id, occurred_at=event_time, direction="inbound",
        )
        _enqueue_yougile_sync(
            cursor, inbound_event_id=event_id, message_id=message_id, binding=binding,
            room=room, channel=channel, classification=classification_name, raw_reply=body,
            next_action_at=None, occurred_at=event_time, provider_event_id=provider_event_id,
        )
        if is_human:
            cursor.execute(
                """UPDATE outreach_campaigns SET status = 'stopped', stop_reason = %s, updated_at = NOW()
                WHERE workstream_id = %s AND status IN ('approved', 'active', 'paused')""",
                (f"reply:{classification_name}", binding.get("workstream_id")),
            )
            cursor.execute(
                """UPDATE outreach_campaign_touches touch SET status = 'cancelled',
                preflight_reason = 'reply_received', updated_at = NOW() FROM outreach_campaigns campaign
                WHERE touch.campaign_id = campaign.id AND campaign.workstream_id = %s
                AND touch.status IN ('approved', 'scheduled', 'queued', 'awaiting_manual_send', 'paused')""",
                (binding.get("workstream_id"),),
            )
            cursor.execute(
                """UPDATE outreachsendqueue SET delivery_status = 'cancelled',
                preflight_reason = 'reply_received', error_text = NULL, updated_at = NOW()
                WHERE workstream_id = %s AND delivery_status IN ('queued', 'retry', 'paused')""",
                (binding.get("workstream_id"),),
            )
            _suppress_scoped_negative_reply(
                cursor, binding=binding, classification=classification_name,
            )
        # The normal flow below changes manually managed workstream state.  This
        # explicitly scoped mode is append-only; it never reopens or retitles a case.
        return "recorded"
    if not is_human:
        room = _room_for_workstream(cursor, str(binding.get("workstream_id") or ""))
        if room:
            cursor.execute(
                """
                INSERT INTO sales_room_messages (
                    id, room_id, author_type, body_text, direction, source_channel,
                    provider_event_id, delivery_status, occurred_at, idempotency_key,
                    accepted_at, processed_at, content_sha256, archive_status,
                    content_retention_until, metadata_retention_until, created_at
                ) VALUES (
                    %s, %s, 'provider', %s, 'inbound', %s, %s, 'received', %s, %s,
                    NOW(), NOW(), %s, 'pending', NOW() + INTERVAL '1 year',
                    NOW() + INTERVAL '2 years', NOW()
                ) ON CONFLICT DO NOTHING
                """,
                (
                    str(uuid.uuid4()), room.get("id"), body, channel, provider_event_id,
                    event_time, f"inbound:{channel}:{provider_event_id}",
                    hashlib.sha256(body.encode("utf-8")).hexdigest(),
                ),
            )
        return "recorded"
    workstream_id = str(binding.get("workstream_id") or "")
    business_id = str(binding.get("business_id") or "") or None
    next_action_at = _next_action_at(body, event_time)
    next_step = "Не продолжать аутрич" if classification_name in HUMAN_NEGATIVE else "Ответить и согласовать следующий шаг"
    lifecycle = "closed_lost" if classification_name in HUMAN_NEGATIVE else "replied"
    cursor.execute(
        """
        UPDATE lead_workstreams
        SET status = %s, lifecycle_status = %s, status_reason = %s,
            next_step = %s, next_action_at = %s, selected_channel = %s,
            last_contact_at = %s, last_contact_channel = %s,
            last_contact_comment = %s, state_changed_at = NOW(), updated_at = NOW()
        WHERE id = %s
        """,
        (
            lifecycle, lifecycle, classification_name, next_step,
            None if lifecycle == "closed_lost" else next_action_at,
            channel, event_time, channel, body[:1000], workstream_id,
        ),
    )
    upsert_relationship_from_reply(
        cursor,
        workstream_id=workstream_id,
        lead_id=str(binding.get("lead_id") or ""),
        scope_type="business",
        business_id=business_id,
        raw_reply=body,
        classification=classification_name,
        provider_event_id=provider_event_id,
    )
    cursor.execute(
        """
        UPDATE outreach_campaigns
        SET status = 'stopped', stop_reason = %s, updated_at = NOW()
        WHERE workstream_id = %s AND status IN ('approved', 'active', 'paused')
        """,
        (f"reply:{classification_name}", workstream_id),
    )
    cursor.execute(
        """
        UPDATE outreach_campaign_touches touch
        SET status = 'cancelled', preflight_reason = 'reply_received', updated_at = NOW()
        FROM outreach_campaigns campaign
        WHERE touch.campaign_id = campaign.id AND campaign.workstream_id = %s
          AND touch.status IN ('approved', 'scheduled', 'queued', 'awaiting_manual_send', 'paused')
        """,
        (workstream_id,),
    )
    cursor.execute(
        """
        UPDATE outreachsendqueue
        SET delivery_status = 'cancelled', preflight_reason = 'reply_received',
            error_text = NULL, updated_at = NOW()
        WHERE workstream_id = %s AND delivery_status IN ('queued', 'retry', 'paused')
        """,
        (workstream_id,),
    )
    if classification_name in HUMAN_NEGATIVE:
        cursor.execute(
            """
            INSERT INTO outreach_suppressions (
                id, lead_id, workstream_id, scope_type, business_id, recipient_key,
                reason_code, source, created_at, updated_at
            ) SELECT %s, %s, %s, 'business', %s, %s, %s, 'reply_tracking', NOW(), NOW()
            WHERE NOT EXISTS (
                SELECT 1 FROM outreach_suppressions
                WHERE workstream_id = %s AND reason_code = %s
            )
            """,
            (
                str(uuid.uuid4()), binding.get("lead_id"), workstream_id, business_id,
                recipient_key(str(binding.get("lead_id") or "")), classification_name,
                workstream_id, classification_name,
            ),
        )
    room = _room_for_workstream(cursor, workstream_id)
    if room:
        message_id = str(uuid.uuid4())
        cursor.execute(
            """
            INSERT INTO sales_room_messages (
                id, room_id, author_type, body_text, direction, source_channel,
                provider_event_id, delivery_status, occurred_at, idempotency_key,
                accepted_at, processed_at, content_sha256, archive_status,
                content_retention_until, metadata_retention_until, created_at
            ) VALUES (
                %s, %s, 'recipient', %s, 'inbound', %s, %s, 'received', %s, %s,
                NOW(), NOW(), %s, 'pending', NOW() + INTERVAL '1 year',
                NOW() + INTERVAL '2 years', NOW()
            ) ON CONFLICT DO NOTHING
            """,
            (
                message_id, room.get("id"), body, channel, provider_event_id, event_time,
                f"inbound:{channel}:{provider_event_id}", hashlib.sha256(body.encode("utf-8")).hexdigest(),
            ),
        )
        if cursor.rowcount:
            _enqueue_yougile_sync(
                cursor,
                inbound_event_id=event_id,
                message_id=message_id,
                binding=binding,
                room=room,
                channel=channel,
                classification=classification_name,
                raw_reply=body,
                next_action_at=None if lifecycle == "closed_lost" else next_action_at,
                occurred_at=event_time,
            )
    return "recorded"


def record_bound_outgoing_event(
    cursor: Any,
    *,
    binding: dict[str, Any],
    sender_account_id: str,
    channel: str,
    provider_event_id: str,
    raw_message: str,
    occurred_at: datetime | str | None = None,
    raw_payload: dict[str, Any] | None = None,
) -> str:
    """Append a manually sent bound message without pretending it was inbound."""
    body = str(raw_message or "").strip()
    if (
        not body
        or not provider_event_id
        or not _append_only_binding(binding)
        or not _captures_outgoing(binding)
    ):
        return "unmatched"
    room = _room_for_workstream(
        cursor, str(binding.get("workstream_id") or ""), private_only=True,
    )
    if not room:
        raise RuntimeError("reply_sync_room_missing")
    event_time = _normalize_event_time(occurred_at)
    payload = {**(raw_payload or {}), "raw_message": body}
    recorded = _append_bound_timeline_event(
        cursor, binding=binding, sender_account_id=sender_account_id, channel=channel,
        provider_event_id=provider_event_id, direction="outgoing", body=body,
        occurred_at=event_time, raw_payload=payload,
    )
    if not recorded:
        return "duplicate"
    _update_append_only_binding_metadata(
        cursor, binding=binding, direction="outgoing", body=body,
        occurred_at=event_time, provider_event_id=provider_event_id,
    )
    message_id = _append_only_room_message(
        cursor, room=room, body=body, channel=channel,
        provider_event_id=provider_event_id, occurred_at=event_time, direction="outgoing",
    )
    _enqueue_yougile_sync(
        cursor, inbound_event_id=None, message_id=message_id, binding=binding, room=room,
        channel=channel, classification="manual_outgoing", raw_reply=body,
        next_action_at=None, occurred_at=event_time, event_kind="manual_outgoing",
        provider_event_id=provider_event_id,
    )
    return "recorded"
