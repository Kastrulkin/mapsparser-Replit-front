"""Cross-channel safety, inbound classification, sender health and learning helpers."""

from __future__ import annotations

import os

import hashlib
import json
import math
import re
import uuid
from datetime import datetime, timezone
from typing import Any

from psycopg2.extras import Json

from services.outreach_personalization_ai import generation_contract_current


HUMAN_REPLY_CLASSIFICATIONS = {
    "interested",
    "question",
    "not_interested",
    "unsubscribe",
    "complaint",
    "human_unknown",
}
TERMINAL_REPLY_CLASSIFICATIONS = HUMAN_REPLY_CLASSIFICATIONS
TECHNICAL_CLASSIFICATIONS = {
    "out_of_office",
    "bounce",
    "temporary_delivery_failure",
    "permanent_delivery_failure",
    "system_acknowledgement",
}
SUPPRESSION_CLASSIFICATIONS = {"not_interested", "unsubscribe", "complaint"}
SENDER_BLOCKING_HEALTH = {"paused", "blocked"}

from services.outreach_daily_limits import (
    AUTHOR_TOTAL_LIMIT as AUTHOR_DAILY_LIMIT,
    AUTHOR_CHANNEL_LIMITS as AUTHOR_CHANNEL_DAILY_LIMITS,
    AUTHOR_LIMITS_VERSION as AUTHOR_POLICY_VERSION,
    author_limits_match,
)

PARTNERSHIP_ACTIVE_LIFECYCLES = {"converted"}
PARTNERSHIP_REPLY_LIFECYCLES = {"replied", "responded"}
PARTNERSHIP_SUPPRESSED_LIFECYCLES = {
    "suppressed", "not_relevant", "disqualified", "closed_lost",
}
PARTNERSHIP_ACTIVE_RELATIONSHIPS = {
    "engaged", "interested", "negotiating", "pilot", "active", "converted",
}
PARTNERSHIP_CLOSED_RELATIONSHIPS = {"lost", "suppressed", "do_not_contact"}

LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID = "912646e4-1c3f-45d8-91da-e6080eef23db"
LOCALOS_B2B_EMAIL_SENDER_IDENTITY = "localosgo@gmail.com"
LOCALOS_B2B_EMAIL_WORKSTREAM_TYPE = "localos_sales"
LOCALOS_B2B_EMAIL_DEFAULT_DAILY_LIMIT = 300
LOCALOS_B2B_EMAIL_MAX_DAILY_LIMIT = 500


def _dict(row: Any) -> dict[str, Any]:
    return dict(row) if row else {}


def localos_b2b_platform_campaign_ids() -> set[str]:
    """Return the exact platform campaign allowlist used by the dispatcher."""
    return {
        value.strip()
        for value in str(os.getenv("OUTREACH_DISPATCH_PLATFORM_CAMPAIGN_IDS") or "").split(",")
        if value.strip()
    }


def localos_b2b_email_daily_limit() -> int:
    """Read the dedicated LocalOS B2B cap without changing the global cap."""
    raw = str(os.getenv("OUTREACH_LOCALOS_B2B_EMAIL_DAILY_LIMIT") or "").strip()
    if not raw:
        return LOCALOS_B2B_EMAIL_DEFAULT_DAILY_LIMIT
    try:
        configured = int(raw)
    except ValueError:
        return LOCALOS_B2B_EMAIL_DEFAULT_DAILY_LIMIT
    return max(
        1,
        min(configured, LOCALOS_B2B_EMAIL_MAX_DAILY_LIMIT),
    )


def is_localos_b2b_email_item(item: dict[str, Any]) -> bool:
    """Match only the reviewed LocalOS platform email lane."""
    return bool(
        str(item.get("sender_account_id") or "") == LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID
        and str(item.get("sender_identity") or "").strip().lower()
        == LOCALOS_B2B_EMAIL_SENDER_IDENTITY
        and item.get("sender_scope_type") == "platform"
        and not item.get("sender_business_id")
        and str(item.get("sender_channel") or "").strip().lower() == "email"
        and str(item.get("channel") or "").strip().lower() == "email"
        and item.get("workstream_type") == LOCALOS_B2B_EMAIL_WORKSTREAM_TYPE
        and item.get("scope_type") == "platform"
        and not item.get("business_id")
        and str(item.get("campaign_id") or "") in localos_b2b_platform_campaign_ids()
    )


def count_localos_b2b_email_daily_activity(
    cursor: Any,
    *,
    exclude_queue_id: str | None = None,
) -> int:
    """Count consumed or provider-uncertain slots for the LocalOS sender.

    A dispatcher claim alone is not a reservation because one batch claims up
    to twenty rows before their individual preflights. A ``sending`` row starts
    consuming capacity only after its own preflight passed. A provider-uncertain
    attempt remains consumed until reconciled. Counting the whole sender keeps
    unrelated/manual activity from silently expanding the provider allowance;
    only admission to the extra lane is campaign/workstream scoped.
    """
    cursor.execute(
        """
        SELECT COUNT(DISTINCT queue.id) AS activity_count
        FROM outreachsendqueue queue
        JOIN outreach_sender_accounts sender ON sender.id = queue.sender_account_id
        WHERE queue.id::text <> COALESCE(%s, '')
          AND queue.sender_account_id = %s
          AND queue.channel = 'email'
          AND sender.id = %s
          AND sender.scope_type = 'platform'
          AND sender.business_id IS NULL
          AND sender.channel = 'email'
          AND lower(sender.sender_identity) = %s
          AND (
                (
                    queue.sent_at IS NOT NULL
                    AND (queue.sent_at AT TIME ZONE 'Europe/Moscow')::date =
                        (NOW() AT TIME ZONE 'Europe/Moscow')::date
                )
                OR (
                    lower(COALESCE(queue.error_text, '')) LIKE '%%send_uncertain%%'
                    AND queue.last_attempt_at IS NOT NULL
                    AND (queue.last_attempt_at AT TIME ZONE 'Europe/Moscow')::date =
                        (NOW() AT TIME ZONE 'Europe/Moscow')::date
                )
                OR (
                    queue.delivery_status = 'unknown'
                    AND queue.last_attempt_at IS NOT NULL
                    AND (queue.last_attempt_at AT TIME ZONE 'Europe/Moscow')::date =
                        (NOW() AT TIME ZONE 'Europe/Moscow')::date
                )
                OR (
                    queue.delivery_status = 'sending'
                    AND queue.preflight_reason = 'preflight_passed'
                    AND queue.preflight_at IS NOT NULL
                    AND queue.last_attempt_at IS NOT NULL
                    AND queue.preflight_at >= queue.last_attempt_at
                )
          )
        """,
        (
            exclude_queue_id,
            LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID,
            LOCALOS_B2B_EMAIL_SENDER_ACCOUNT_ID,
            LOCALOS_B2B_EMAIL_SENDER_IDENTITY,
        ),
    )
    row = _dict(cursor.fetchone())
    return int(row.get("activity_count") or 0)


def reserve_localos_b2b_email_daily_slot(
    cursor: Any,
    *,
    queue_id: str,
    item: dict[str, Any],
) -> dict[str, Any]:
    """Serialize one exact LocalOS B2B admission against its own daily cap."""
    if not is_localos_b2b_email_item(item):
        return {"allowed": False, "reason_code": "localos_b2b_email_lane_invalid", "item": item}
    cursor.execute(
        "SELECT pg_advisory_xact_lock(hashtext(%s))",
        ("localos:b2b-email-daily:Europe/Moscow",),
    )
    activity_count = count_localos_b2b_email_daily_activity(
        cursor,
        exclude_queue_id=queue_id,
    )
    daily_limit = localos_b2b_email_daily_limit()
    if activity_count >= daily_limit:
        return {
            "allowed": False,
            "reason_code": "localos_b2b_email_daily_limit_reached",
            "daily_limit": daily_limit,
            "activity_count": activity_count,
            "item": item,
        }
    return {
        "allowed": True,
        "reason_code": "localos_b2b_email_daily_slot_reserved",
        "daily_limit": daily_limit,
        "activity_count": activity_count + 1,
        "item": item,
    }


def partnership_repeat_contact_guard(
    *,
    lifecycle_status: Any,
    workstream_status: Any,
    relationship_status: Any,
    prior_conversation: dict[str, Any] | None,
    do_not_call: bool = False,
    prior_source_contact: bool = False,
) -> dict[str, Any]:
    """Describe whether a partnership lead may receive a new first touch.

    This guard deliberately treats a partner-authored room message as stronger
    evidence than a stale CRM stage. It is shared by queue creation, dispatch
    preflight and the lead UI so those three views cannot drift independently.
    """
    lifecycle = str(lifecycle_status or "").strip().lower()
    workstream = str(workstream_status or "").strip().lower()
    relationship = str(relationship_status or "").strip().lower()
    conversation = prior_conversation if isinstance(prior_conversation, dict) else {}
    author_role = str(
        conversation.get("author_role") or conversation.get("author_type") or ""
    ).strip().lower()
    direction = str(conversation.get("direction") or "").strip().lower()
    body = str(conversation.get("text") or conversation.get("body_text") or "").strip()
    partner_authored = bool(body) and (
        direction == "inbound" or author_role in {"visitor", "partner", "recipient"}
    )

    reason = ""
    display_status = lifecycle or workstream or "unprocessed"
    if do_not_call or lifecycle in PARTNERSHIP_SUPPRESSED_LIFECYCLES:
        reason = "suppressed_partnership"
        display_status = "suppressed"
    elif lifecycle in PARTNERSHIP_ACTIVE_LIFECYCLES or relationship in PARTNERSHIP_ACTIVE_RELATIONSHIPS:
        reason = "active_partnership"
        display_status = "converted"
    elif lifecycle in PARTNERSHIP_REPLY_LIFECYCLES:
        reason = "prior_partner_conversation"
        display_status = "replied"
    elif relationship in PARTNERSHIP_CLOSED_RELATIONSHIPS:
        reason = "closed_partnership"
        display_status = "suppressed"
    elif partner_authored:
        reason = "prior_partner_conversation"
        display_status = "replied"

    if not reason and prior_source_contact:
        reason = "source_reported_prior_contact"
        display_status = "contacted"

    blocked = bool(reason)
    return {
        "blocked": blocked,
        "reason": reason or None,
        "display_status": display_status,
        "warning": (
            "С партнёром уже был контакт — не начинайте знакомство заново"
            if blocked else None
        ),
        "last_contact_at": conversation.get("created_at") or conversation.get("occurred_at"),
        "last_contact_channel": (
            conversation.get("channel") or conversation.get("source_channel")
        ),
        "last_message_excerpt": body[:240] or None,
    }


def load_partnership_repeat_contact_guard(
    cursor: Any,
    *,
    lead_id: str,
    workstream_id: str | None = None,
) -> dict[str, Any]:
    """Load authoritative relationship evidence and evaluate the shared guard."""
    cursor.execute(
        """
        SELECT ws.lifecycle_status, ws.status AS workstream_status,
               relationship.negotiation_stage AS relationship_status,
               COALESCE(relationship.do_not_call, FALSE) AS do_not_call,
               EXISTS (
                   SELECT 1 FROM prospectingleads source_lead,
                   LATERAL jsonb_each(COALESCE(source_lead.search_payload_json->'owner_source_imports','{}'::jsonb)) imported
                   WHERE source_lead.id=ws.lead_id AND source_lead.business_id=ws.client_business_id
                     AND jsonb_typeof(imported.value->'history')='object'
               ) AS prior_source_contact,
               prior_message.author_type, prior_message.direction,
               prior_message.body_text, prior_message.source_channel,
               COALESCE(prior_message.occurred_at, prior_message.created_at) AS message_created_at
        FROM lead_workstreams ws
        LEFT JOIN lead_relationship_states relationship ON relationship.workstream_id = ws.id
        LEFT JOIN LATERAL (
            SELECT message.author_type, message.direction, message.body_text,
                   message.source_channel, message.occurred_at, message.created_at
            FROM sales_rooms room
            JOIN sales_room_messages message ON message.room_id = room.id
            WHERE room.lead_id = ws.lead_id
              AND (room.workstream_id = ws.id OR room.workstream_id IS NULL)
              AND NULLIF(BTRIM(COALESCE(message.body_text, '')), '') IS NOT NULL
              AND (
                  COALESCE(message.direction, 'room') = 'inbound'
                  OR COALESCE(message.author_type, 'visitor') IN ('visitor', 'partner', 'recipient')
              )
            ORDER BY COALESCE(message.occurred_at, message.created_at) DESC, message.created_at DESC
            LIMIT 1
        ) prior_message ON TRUE
        WHERE ws.lead_id = %s
          AND (%s::text IS NULL OR ws.id::text = %s::text)
        ORDER BY CASE WHEN ws.id::text = %s::text THEN 0 ELSE 1 END, ws.updated_at DESC
        LIMIT 1
        """,
        (lead_id, workstream_id, workstream_id, workstream_id),
    )
    row = _dict(cursor.fetchone())
    if not row:
        return partnership_repeat_contact_guard(
            lifecycle_status=None,
            workstream_status=None,
            relationship_status=None,
            prior_conversation=None,
        )
    prior_conversation = None
    if row.get("body_text"):
        prior_conversation = {
            "author_type": row.get("author_type"),
            "direction": row.get("direction"),
            "body_text": row.get("body_text"),
            "source_channel": row.get("source_channel") or "digital_room",
            "created_at": row.get("message_created_at"),
        }
    return partnership_repeat_contact_guard(
        lifecycle_status=row.get("lifecycle_status"),
        workstream_status=row.get("workstream_status"),
        relationship_status=row.get("relationship_status"),
        prior_conversation=prior_conversation,
        do_not_call=bool(row.get("do_not_call")),
        prior_source_contact=bool(row.get("prior_source_contact")),
    )


def _canonical_payload(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), default=str)


def stable_hash(value: Any, prefix: str = "") -> str:
    digest = hashlib.sha256(_canonical_payload(value).encode("utf-8")).hexdigest()
    return f"{prefix}{digest}"


def normalized_contact_hash(contact_type: str, normalized_value: str) -> str:
    kind = str(contact_type or "").strip().lower()
    value = re.sub(r"\s+", "", str(normalized_value or "").strip().lower())
    return stable_hash({"type": kind, "value": value}, "contact:")


def recipient_key(lead_id: str, normalized_contacts: list[dict[str, Any]] | None = None) -> str:
    clean_lead_id = str(lead_id or "").strip()
    if clean_lead_id:
        return f"lead:{clean_lead_id}"
    contact_keys = sorted(
        normalized_contact_hash(item.get("contact_type"), item.get("normalized_value"))
        for item in (normalized_contacts or [])
        if item.get("contact_type") and item.get("normalized_value")
    )
    return stable_hash(contact_keys, "recipient:") if contact_keys else ""


def is_localos_author_lane(item: dict[str, Any]) -> bool:
    """Return whether the item belongs to LocalOS' platform-sender author lane."""
    policy = item.get("policy_json") if isinstance(item.get("policy_json"), dict) else {}
    sender_mode = str(policy.get("sender_mode") or item.get("sender_mode") or "").strip().lower()
    return (
        str(item.get("workstream_type") or "").strip().lower() == "creator_collaboration"
        and sender_mode == "localos_for_partner"
    )


def _author_policy_reason(item: dict[str, Any]) -> str | None:
    policy = item.get("policy_json") if isinstance(item.get("policy_json"), dict) else {}
    if not author_limits_match(policy):
        return "author_daily_policy_not_approved"
    if not item.get("creator_profile_id"):
        return "author_canonical_profile_missing"
    channel = str(item.get("channel") or "").strip().lower()
    if channel not in AUTHOR_CHANNEL_DAILY_LIMITS:
        return "author_channel_unsupported"
    if (
        item.get("sender_scope_type") != "platform"
        or item.get("sender_business_id")
        or str(item.get("sender_channel") or "").strip().lower() != channel
    ):
        return "author_sender_lane_invalid"
    return None


def reserve_localos_author_daily_slot(
    cursor: Any,
    *,
    queue_id: str,
    item: dict[str, Any],
) -> dict[str, Any]:
    """Serialize and account for one unique creator across all sender channels.

    Existing queue rows are the durable reservation ledger. ``sending`` rows and
    failed sends with an uncertain provider outcome keep their slot until an
    operator verifies them. Manual sends are read from the immutable campaign
    event journal instead of the mutable touch timestamp.
    """
    policy_reason = _author_policy_reason(item)
    if policy_reason:
        return {"allowed": False, "reason_code": policy_reason, "item": item}

    cursor.execute(
        "SELECT pg_advisory_xact_lock(hashtext(%s))",
        ("localos:author-daily:Europe/Moscow",),
    )
    cursor.execute(
        """
        WITH automatic_activity AS (
            SELECT creator.id::text AS creator_profile_id,
                   CASE
                       WHEN NULLIF(lower(regexp_replace(COALESCE(contact.normalized_value, queue.recipient_value, ''), '\\s+', '', 'g')), '') IS NOT NULL
                       THEN 'contact:' || lower(regexp_replace(COALESCE(contact.normalized_value, queue.recipient_value, ''), '\\s+', '', 'g'))
                       ELSE 'profile:' || creator.id::text
                   END AS person_key,
                   lower(regexp_replace(COALESCE(contact.normalized_value, queue.recipient_value, ''), '\\s+', '', 'g')) AS normalized_contact,
                   queue.channel,
                   queue.id AS queue_id,
                   CASE
                       WHEN queue.delivery_status = 'sending' THEN 'reservation'
                       ELSE 'consumed'
                   END AS accounting_state,
                   COALESCE(queue.sent_at, queue.dispatch_started_at, queue.updated_at) AS occurred_at
            FROM outreachsendqueue queue
            JOIN prospectingleads lead ON lead.id = queue.lead_id
            JOIN creator_profiles creator
              ON lead.source_external_id = 'creator:' || creator.id::text
            JOIN lead_workstreams workstream ON workstream.id = queue.workstream_id
            JOIN outreach_campaign_touches touch ON touch.id = queue.campaign_touch_id
            JOIN outreach_campaigns campaign ON campaign.id = touch.campaign_id
            JOIN outreach_sender_accounts sender ON sender.id = queue.sender_account_id
            LEFT JOIN lead_contact_points contact ON contact.id = touch.contact_point_id
            WHERE workstream.workstream_type = 'creator_collaboration'
              AND campaign.sender_mode = 'localos_for_partner'
              AND sender.scope_type = 'platform'
              AND sender.business_id IS NULL
              AND sender.channel = queue.channel
              AND (
                    queue.delivery_status IN ('sending', 'sent', 'delivered')
                    OR (
                        queue.delivery_status IN ('failed', 'retry', 'dlq')
                        AND lower(COALESCE(queue.error_text, '')) LIKE '%%send_uncertain%%'
                    )
              )
              AND (
                    queue.delivery_status = 'sending'
                    OR lower(COALESCE(queue.error_text, '')) LIKE '%%send_uncertain%%'
                    OR (queue.sent_at AT TIME ZONE 'Europe/Moscow')::date =
                       (NOW() AT TIME ZONE 'Europe/Moscow')::date
              )
        ),
        manual_activity AS (
            SELECT creator.id::text AS creator_profile_id,
                   CASE
                       WHEN NULLIF(lower(regexp_replace(COALESCE(contact.normalized_value, ''), '\\s+', '', 'g')), '') IS NOT NULL
                       THEN 'contact:' || lower(regexp_replace(contact.normalized_value, '\\s+', '', 'g'))
                       ELSE 'profile:' || creator.id::text
                   END AS person_key,
                   lower(regexp_replace(COALESCE(contact.normalized_value, ''), '\\s+', '', 'g')) AS normalized_contact,
                   touch.channel,
                   NULL::text AS queue_id,
                   'consumed'::text AS accounting_state,
                   CASE
                       WHEN pg_input_is_valid(
                           event.payload_json->>'occurred_at',
                           'timestamp with time zone'
                       ) THEN (event.payload_json->>'occurred_at')::timestamptz
                       ELSE event.created_at
                   END AS occurred_at
            FROM outreach_campaign_events event
            JOIN outreach_campaign_touches touch ON touch.id = event.touch_id
            JOIN outreach_campaigns campaign ON campaign.id = event.campaign_id
            JOIN lead_workstreams workstream ON workstream.id = campaign.workstream_id
            JOIN prospectingleads lead ON lead.id = campaign.lead_id
            JOIN creator_profiles creator
              ON lead.source_external_id = 'creator:' || creator.id::text
            LEFT JOIN lead_contact_points contact ON contact.id = touch.contact_point_id
            WHERE workstream.workstream_type = 'creator_collaboration'
              AND campaign.sender_mode = 'localos_for_partner'
              AND event.event_type IN ('manual_sent', 'manual_reply')
              AND (
                  CASE
                      WHEN pg_input_is_valid(
                          event.payload_json->>'occurred_at',
                          'timestamp with time zone'
                      ) THEN (event.payload_json->>'occurred_at')::timestamptz
                      ELSE event.created_at
                  END AT TIME ZONE 'Europe/Moscow'
              )::date = (NOW() AT TIME ZONE 'Europe/Moscow')::date
        ),
        legacy_creator_evidence AS (
            SELECT collaboration.creator_profile_id,
                   lower(BTRIM(collaboration.agreed_terms_json->'outreach'->>'sender')) AS sender_identity,
                   CASE regexp_replace(
                       lower(BTRIM(collaboration.agreed_terms_json->'outreach'->>'channel')),
                       '[_ -]+', '', 'g'
                   )
                       WHEN 'email' THEN 'email'
                       WHEN 'mail' THEN 'email'
                       WHEN 'smtp' THEN 'email'
                       WHEN 'tg' THEN 'telegram'
                       WHEN 'telegramdm' THEN 'telegram'
                       WHEN 'telegramuser' THEN 'telegram'
                       WHEN 'telegramusername' THEN 'telegram'
                       WHEN 'telegram' THEN 'telegram'
                       WHEN 'vkmessages' THEN 'vk'
                       WHEN 'vkdm' THEN 'vk'
                       WHEN 'vkmanual' THEN 'vk'
                       WHEN 'vk' THEN 'vk'
                       ELSE NULL
                   END AS channel,
                   collaboration.status,
                   collaboration.agreed_terms_json,
                   collaboration.updated_at
            FROM creator_collaborations collaboration
            WHERE NULLIF(
                  collaboration.agreed_terms_json->'outreach'->>'provider_message_id',
                  ''
              ) IS NOT NULL
        ),
        legacy_creator_activity AS (
            SELECT evidence.creator_profile_id::text AS creator_profile_id,
                   CASE
                       WHEN NULLIF(lower(regexp_replace(COALESCE(evidence.agreed_terms_json->'outreach'->>'recipient', ''), '\\s+', '', 'g')), '') IS NOT NULL
                       THEN 'contact:' || lower(regexp_replace(evidence.agreed_terms_json->'outreach'->>'recipient', '\\s+', '', 'g'))
                       ELSE 'profile:' || evidence.creator_profile_id::text
                   END AS person_key,
                   lower(regexp_replace(COALESCE(evidence.agreed_terms_json->'outreach'->>'recipient', ''), '\\s+', '', 'g')) AS normalized_contact,
                   evidence.channel,
                   NULL::text AS queue_id,
                   'consumed'::text AS accounting_state,
                   CASE
                       WHEN pg_input_is_valid(
                           evidence.agreed_terms_json->'outreach'->>'provider_verified_at',
                           'timestamp with time zone'
                       ) THEN (
                           evidence.agreed_terms_json->'outreach'->>'provider_verified_at'
                       )::timestamptz
                       ELSE NULL
                   END AS occurred_at
            FROM legacy_creator_evidence evidence
            WHERE evidence.channel IS NOT NULL
              AND EXISTS (
                  SELECT 1
                  FROM outreach_sender_accounts sender
                  WHERE sender.scope_type = 'platform'
                    AND sender.business_id IS NULL
                    AND sender.channel = evidence.channel
                    AND lower(BTRIM(sender.sender_identity)) = evidence.sender_identity
              )
              AND (
                  NOT COALESCE(
                      pg_input_is_valid(
                          evidence.agreed_terms_json->'outreach'->>'provider_verified_at',
                          'timestamp with time zone'
                      ),
                      FALSE
                  )
                  OR (CASE
                      WHEN pg_input_is_valid(
                          evidence.agreed_terms_json->'outreach'->>'provider_verified_at',
                          'timestamp with time zone'
                      ) THEN (
                          evidence.agreed_terms_json->'outreach'->>'provider_verified_at'
                      )::timestamptz
                      ELSE NULL
                  END AT TIME ZONE 'Europe/Moscow'
                  )::date = (NOW() AT TIME ZONE 'Europe/Moscow')::date
              )
        ),
        activity AS (
            SELECT * FROM automatic_activity
            UNION ALL
            SELECT * FROM manual_activity
            UNION ALL
            SELECT * FROM legacy_creator_activity
        ),
        current_reservation AS (
            SELECT COALESCE(dispatch_started_at, updated_at) AS occurred_at
            FROM outreachsendqueue
            WHERE id = %s
        ),
        admitted_activity AS (
            SELECT activity.*
            FROM activity
            CROSS JOIN current_reservation current
            WHERE activity.accounting_state = 'consumed'
               OR activity.queue_id IS NULL
               OR activity.queue_id = %s
               OR (activity.occurred_at, activity.queue_id) < (current.occurred_at, %s)
        )
        SELECT
            COUNT(DISTINCT person_key)::int AS total_count,
            COUNT(DISTINCT person_key) FILTER (WHERE channel = %s)::int AS channel_count,
            COALESCE(BOOL_OR(
                (
                    creator_profile_id = %s
                    OR (%s <> '' AND normalized_contact = %s)
                )
                AND COALESCE(queue_id, '') <> %s
            ), FALSE) AS duplicate_author
        FROM admitted_activity
        """,
        (
            queue_id,
            queue_id,
            queue_id,
            str(item.get("channel") or "").strip().lower(),
            str(item.get("creator_profile_id") or ""),
            re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
            re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
            queue_id,
        ),
    )
    counts = _dict(cursor.fetchone())
    if counts.get("duplicate_author"):
        return {"allowed": False, "reason_code": "author_already_reserved_today", "item": item}
    if int(counts.get("total_count") or 0) > AUTHOR_DAILY_LIMIT:
        return {"allowed": False, "reason_code": "author_daily_limit_reached", "item": item}
    channel = str(item.get("channel") or "").strip().lower()
    channel_limit = AUTHOR_CHANNEL_DAILY_LIMITS[channel]
    if int(counts.get("channel_count") or 0) > channel_limit:
        return {
            "allowed": False,
            "reason_code": "author_channel_daily_limit_reached",
            "channel": channel,
            "item": item,
        }
    return {
        "allowed": True,
        "reason_code": "author_daily_slot_reserved",
        "author_daily_count": int(counts.get("total_count") or 0),
        "author_channel_daily_count": int(counts.get("channel_count") or 0),
        "item": item,
    }


def strategy_fingerprint(strategy: dict[str, Any]) -> str:
    dimensions = {
        "workstream_type": strategy.get("workstream_type"),
        "sender_mode": strategy.get("sender_mode"),
        "represented_business_id": strategy.get("represented_business_id"),
        "segment": strategy.get("segment"),
        "recipient_role": strategy.get("recipient_role"),
        "signal_kind": strategy.get("signal_kind"),
        "signal_combo": strategy.get("signal_combo"),
        "signal_pain_key": strategy.get("signal_pain_key"),
        "signal_hypothesis_key": strategy.get("signal_hypothesis_key"),
        "signal_hypothesis_status": strategy.get("signal_hypothesis_status"),
        "pattern_id": strategy.get("pattern_id"),
        "pattern_version": strategy.get("pattern_version"),
        "opening_type": strategy.get("opening_type"),
        "freshness": strategy.get("freshness"),
        "founder_story_id": strategy.get("founder_story_id"),
        "proof_id": strategy.get("proof_id"),
        "bridge_type": strategy.get("bridge_type"),
        "offer_id": strategy.get("offer_id"),
        "offer": strategy.get("offer"),
        "trust_strategy": strategy.get("trust_strategy"),
        "trust_statement": strategy.get("trust_statement"),
        "cta": strategy.get("cta"),
        "channel": strategy.get("channel"),
        "sequence_index": strategy.get("sequence_index"),
        "day_offset": strategy.get("day_offset"),
        "angle": strategy.get("angle"),
        "playbook_version": strategy.get("playbook_version"),
        "pain_key": strategy.get("pain_key"),
    }
    return stable_hash(dimensions, "strategy:")


def research_source_fact_fingerprint(research: dict[str, Any] | None) -> str:
    """Fingerprint the current public facts used to personalize a campaign."""

    payload = research if isinstance(research, dict) else {}
    facts: list[dict[str, str]] = []
    seen: set[str] = set()
    signals = list(payload.get("signals_json") or [])
    report_hash = str(payload.get("report_hash") or "").strip()
    source_items = signals or ([] if report_hash else list(payload.get("evidence_json") or []))
    for item in source_items:
        if not isinstance(item, dict) or item.get("usable_for_outreach") is False:
            continue
        freshness = str(item.get("freshness") or "").strip().lower()
        if freshness in {"stale", "unknown_dated_source"}:
            continue
        fact = re.sub(
            r"\s+",
            " ",
            str(item.get("observed_fact") or item.get("fact") or item.get("text") or "").strip(),
        )
        source_url = str(item.get("source_url") or item.get("url") or "").strip()
        if not fact or not source_url:
            continue
        identity = f"{source_url}|{fact}"
        if identity in seen:
            continue
        seen.add(identity)
        facts.append({
            "kind": str(item.get("kind") or "public_signal").strip(),
            "fact": fact,
            "source_url": source_url,
            "observed_at": str(item.get("observed_at") or item.get("published_at") or ""),
        })
    if facts:
        facts.sort(key=_canonical_payload)
        return stable_hash(facts, "facts:")
    return f"report:{report_hash}" if report_hash else ""


def source_contact_preflight_reason(item: dict[str, Any]) -> str | None:
    origin = item.get("queued_draft_metadata") or {}
    contact = item.get("contact_metadata_json") or {}
    if not isinstance(origin, dict): origin = {}
    if not isinstance(contact, dict): contact = {}
    research = origin.get("contact_research") or {}
    if research and research.get("state") != "review_ready":
        return "source_contact_review_required"
    if item.get("channel") == "vk" and origin.get("manual_delivery_only"):
        return "manual_delivery_required"
    inspection = contact.get("telegram_recipient_check") or origin.get("recipient_check") or {}
    if item.get("channel") == "telegram" and isinstance(inspection, dict) and inspection:
        if inspection.get("status") != "ok" or inspection.get("entity_type") != "user" or inspection.get("recipient_eligible") is not True:
            return "telegram_reference_not_recipient"
    return None


def sender_scope_preflight_reason(item: dict[str, Any]) -> str | None:
    """Validate campaign identity against the concrete sender account scope."""
    policy = item.get("policy_json") if isinstance(item.get("policy_json"), dict) else {}
    sender_mode = str(policy.get("sender_mode") or "").strip().lower()
    if not sender_mode:
        sender_mode = "localos" if item.get("scope_type") == "platform" else "partner_business"
    if sender_mode == "localos_for_partner":
        if item.get("scope_type") != "business":
            return "sender_mode_scope_mismatch"
        if item.get("sender_scope_type") != "platform" or item.get("sender_business_id"):
            return "sender_scope_mismatch"
        represented_business_id = str(policy.get("represented_business_id") or "")
        if not represented_business_id or represented_business_id != str(item.get("business_id") or ""):
            return "represented_business_mismatch"
        return None
    if sender_mode == "localos":
        if item.get("scope_type") != "platform" or item.get("business_id"):
            return "sender_mode_scope_mismatch"
    elif sender_mode == "partner_business":
        if item.get("scope_type") != "business" or not item.get("business_id"):
            return "sender_mode_scope_mismatch"
    else:
        return "sender_mode_invalid"
    if sender_mode in {"localos", "partner_business"}:
        if item.get("sender_scope_type") != item.get("scope_type"):
            return "sender_scope_mismatch"
        if str(item.get("sender_business_id") or "") != str(item.get("business_id") or ""):
            return "sender_business_mismatch"
        return None
    return None


def approval_snapshot_hash(campaign: dict[str, Any], touches: list[dict[str, Any]]) -> str:
    snapshot = {
        "campaign_id": str(campaign.get("id") or ""),
        "version": int(campaign.get("version") or 0),
        "workstream_id": str(campaign.get("workstream_id") or ""),
        "lead_id": str(campaign.get("lead_id") or ""),
        "scope_type": campaign.get("scope_type"),
        "business_id": campaign.get("business_id"),
        "sender_profile_id": str(campaign.get("sender_profile_id") or ""),
        "policy": campaign.get("policy_json") or campaign.get("policy") or {},
        "touches": [
            {
                "id": str(touch.get("id") or ""),
                "sequence_index": int(touch.get("sequence_index") or 0),
                "channel": touch.get("channel"),
                "contact_point_id": str(touch.get("contact_point_id") or ""),
                "sender_account_id": str(touch.get("sender_account_id") or ""),
                "angle_type": touch.get("angle_type"),
                "scheduled_at": touch.get("scheduled_at"),
                "generated_text": touch.get("generated_text"),
                "subject": touch.get("subject"),
                "quality_gate_json": touch.get("quality_gate_json") or {},
            }
            for touch in sorted(touches, key=lambda item: int(item.get("sequence_index") or 0))
        ],
    }
    return stable_hash(snapshot, "approval:")


def classify_inbound_event(payload: dict[str, Any]) -> dict[str, Any]:
    explicit = str(payload.get("classification") or payload.get("event_type") or "").strip().lower()
    explicit_aliases = {
        "interested": "interested",
        "positive": "interested",
        "question": "question",
        "not_interested": "not_interested",
        "hard_no": "not_interested",
        "unsubscribe": "unsubscribe",
        "complaint": "complaint",
        "spam_complaint": "complaint",
        "out_of_office": "out_of_office",
        "auto_reply": "out_of_office",
        "bounce": "bounce",
        "temporary_delivery_failure": "temporary_delivery_failure",
        "permanent_delivery_failure": "permanent_delivery_failure",
        "system_acknowledgement": "system_acknowledgement",
    }
    classification = explicit_aliases.get(explicit)
    text = " ".join(
        str(payload.get(key) or "")
        for key in ("subject", "text", "body", "raw_reply", "reason")
    ).strip().lower()
    auto_submitted = str(payload.get("auto_submitted") or payload.get("Auto-Submitted") or "").strip().lower()
    precedence = str(payload.get("precedence") or payload.get("Precedence") or "").strip().lower()

    if not classification and (
        auto_submitted not in {"", "no"}
        or precedence in {"auto_reply", "bulk", "junk"}
        or re.search(r"\b(out of office|automatic reply|автоответ|в отпуске|отсутствую до)\b", text)
    ):
        classification = "out_of_office"
    if not classification and re.search(r"\b(mailbox unavailable|user unknown|address rejected|недоставлено|адрес не существует)\b", text):
        classification = "permanent_delivery_failure"
    if not classification and re.search(r"\b(temporarily unavailable|try again later|временно недоступ)\b", text):
        classification = "temporary_delivery_failure"
    if not classification and re.search(r"\b(unsubscribe|отпис|не пишите|удалите.*контакт)\b", text):
        classification = "unsubscribe"
    if not classification and re.search(r"\b(spam|жалоб|abuse)\b", text):
        classification = "complaint"
    if not classification and re.search(r"\b(не интерес|не актуал|откаж|no thanks|not interested)\b", text):
        classification = "not_interested"
    if not classification and "?" in text:
        classification = "question"
    if not classification and re.search(r"\b(интерес|давайте|пришлите|расскажите|готов обсудить|let's talk)\b", text):
        classification = "interested"
    if not classification:
        classification = "human_unknown"

    is_human = classification in HUMAN_REPLY_CLASSIFICATIONS
    return {
        "classification": classification,
        "is_human": is_human,
        "stops_campaign": classification in TERMINAL_REPLY_CLASSIFICATIONS,
        "creates_suppression": classification in SUPPRESSION_CLASSIFICATIONS,
        "confidence": 1.0 if explicit in explicit_aliases else (0.9 if classification in TECHNICAL_CLASSIFICATIONS else 0.7),
    }


def sender_health(metrics: dict[str, Any]) -> dict[str, Any]:
    sent = max(0, int(metrics.get("sent_count") or 0))
    bounce_count = max(0, int(metrics.get("bounce_count") or 0))
    complaint_count = max(0, int(metrics.get("complaint_count") or 0))
    rate_limit_count = max(0, int(metrics.get("rate_limit_count") or 0))
    flood_wait_seconds = max(0, int(metrics.get("flood_wait_seconds") or 0))
    blocked = bool(metrics.get("blocked"))
    auth_invalid = bool(metrics.get("auth_invalid"))
    bounce_rate = (bounce_count / sent) if sent else 0.0
    complaint_rate = (complaint_count / sent) if sent else 0.0
    score = 100
    score -= min(50, int(round(bounce_rate * 250)))
    score -= min(50, int(round(complaint_rate * 1000)))
    score -= min(30, rate_limit_count * 5)
    score -= min(30, flood_wait_seconds // 120)
    score = max(0, min(100, score))
    reasons: list[str] = []
    if blocked:
        reasons.append("provider_blocked")
    if auth_invalid:
        reasons.append("authorization_invalid")
    if complaint_rate >= 0.02:
        reasons.append("complaint_rate_critical")
    if bounce_rate >= 0.15:
        reasons.append("bounce_rate_critical")
    if flood_wait_seconds >= 900:
        reasons.append("provider_flood_wait")
    if blocked or auth_invalid:
        status = "blocked"
    elif complaint_rate >= 0.02 or bounce_rate >= 0.15 or flood_wait_seconds >= 900:
        status = "paused"
    elif complaint_rate >= 0.01 or bounce_rate >= 0.08 or rate_limit_count >= 3:
        status = "degraded"
    elif complaint_count > 0 or bounce_rate >= 0.03 or rate_limit_count > 0:
        status = "warning"
    else:
        status = "healthy"
    return {
        "status": status,
        "score": score,
        "reasons": reasons,
        "metrics": {
            **metrics,
            "bounce_rate": round(bounce_rate, 4),
            "complaint_rate": round(complaint_rate, 4),
        },
    }


def learning_sample_status(delivered_count: int) -> str:
    delivered = max(0, int(delivered_count or 0))
    if delivered < 20:
        return "insufficient_data"
    if delivered < 100:
        return "preliminary"
    return "reliable"


def learning_stat_metrics(row: dict[str, Any]) -> dict[str, Any]:
    """Derive comparable outcome rates without treating a small sample as proof."""
    sample_count = max(
        int(row.get("delivered_count") or 0),
        int(row.get("sent_count") or 0),
    )
    denominator = max(1, sample_count)
    positive_rate = int(row.get("positive_reply_count") or 0) / denominator
    hard_no_rate = int(row.get("hard_no_count") or 0) / denominator
    unsubscribe_rate = int(row.get("unsubscribe_count") or 0) / denominator
    complaint_rate = int(row.get("complaint_count") or 0) / denominator
    no_reply_rate = int(row.get("no_reply_count") or 0) / denominator
    meeting_rate = int(row.get("meeting_count") or 0) / denominator
    conversion_rate = int(row.get("converted_count") or 0) / denominator
    health_score = int(row.get("sender_health_score") or 100)
    health_factor = max(0.0, min(1.0, health_score / 100))
    safety_penalty = hard_no_rate + (2 * unsubscribe_rate) + (4 * complaint_rate)
    recommendation_status = row.get("recommendation_status")
    if row.get("sender_health_status") in {"degraded", "paused", "blocked"}:
        recommendation_status = "review_sender_health"
    return {
        "positive_reply_rate": round(positive_rate, 4),
        "hard_no_rate": round(hard_no_rate, 4),
        "unsubscribe_rate": round(unsubscribe_rate, 4),
        "complaint_rate": round(complaint_rate, 4),
        "no_reply_rate": round(no_reply_rate, 4),
        "meeting_rate": round(meeting_rate, 4),
        "conversion_rate": round(conversion_rate, 4),
        "health_adjusted_score": round(
            max(-1.0, min(1.0, (positive_rate - safety_penalty) * health_factor)),
            4,
        ),
        "recommendation_status": recommendation_status,
    }


def wilson_lower_bound(success_count: int, total_count: int, z_score: float = 1.96) -> float:
    successes = max(0, int(success_count or 0))
    total = max(0, int(total_count or 0))
    if total < 1:
        return 0.0
    proportion = min(1.0, successes / total)
    denominator = 1 + (z_score * z_score / total)
    center = proportion + (z_score * z_score / (2 * total))
    margin = z_score * math.sqrt(
        (proportion * (1 - proportion) / total) + (z_score * z_score / (4 * total * total))
    )
    return max(0.0, min(1.0, (center - margin) / denominator))


def validated_localos_route_recovery(cursor, item, touches):
    """Scope an explicit route-change approval to proven older failed mailboxes.

    Does not reset a suppression, inbound stop flag or failed historical attempt.
    Any new/human reply, same-route failure or incomplete DSN still blocks.
    """
    if (item.get('workstream_type') != 'localos_sales'
            or item.get('sender_identity') != 'localosgo@gmail.com'
            or item.get('scope_type') != 'platform' or len(touches) != 1):
        return set()
    cursor.execute("SELECT actor_id,payload_json,created_at FROM outreach_campaign_events WHERE campaign_id=%s AND event_type='new184_route_recovery' ORDER BY created_at DESC LIMIT 2", (item['campaign_id'],))
    grants = [dict(row) for row in cursor.fetchall()]
    if len(grants) != 1:
        return set()
    grant = grants[0]; data = grant.get('payload_json') or {}; touch = touches[0]
    age = (datetime.now(timezone.utc)-grant['created_at']).total_seconds()
    recipient = str(item.get('normalized_value') or '').strip().lower()
    if (not item.get('approved_by') or str(grant.get('actor_id')) != str(item['approved_by'])
            or not 0 <= age <= 48*3600 or data.get('old_route_remains_invalid') is not True
            or data.get('sender') != item['sender_identity']
            or data.get('destination') != recipient
            or data.get('body_sha256') != hashlib.sha256(str(touch.get('generated_text') or '').encode()).hexdigest()
            or not data.get('user_decision') or not data.get('operation_key')):
        return set()
    cursor.execute("""SELECT inbound.id,inbound.classification,inbound.is_human,inbound.occurred_at,
        inbound.raw_payload_json,old.delivery_status,old.provider_message_id,
        contact.normalized_value AS old_recipient,contact.verification_status AS old_contact_status
        FROM outreach_inbound_events inbound
        LEFT JOIN outreach_campaign_touches old_touch ON old_touch.id=inbound.touch_id
        LEFT JOIN outreachsendqueue old ON old.campaign_touch_id=old_touch.id
        LEFT JOIN lead_contact_points contact ON contact.id=old_touch.contact_point_id
        WHERE inbound.lead_id=%s AND inbound.channel='email'
          AND inbound.classification IN ('permanent_delivery_failure','bounce')""", (item['lead_id'],))
    failures = [dict(row) for row in cursor.fetchall()]
    if not failures:
        return set()
    allowed = set()
    for failure in failures:
        proof = (failure.get('raw_payload_json') or {}).get('manual_provider_review') or {}
        if (failure.get('is_human') is not False
                or failure['occurred_at'] >= grant['created_at']
                or failure.get('delivery_status') != 'failed'
                or failure.get('old_contact_status') != 'invalid'
                or not failure.get('old_recipient')
                or str(failure['old_recipient']).lower() == recipient
                or not failure.get('provider_message_id')
                or proof.get('original_rfc_message_id') != failure['provider_message_id']
                or proof.get('reviewed_classification') != 'permanent_delivery_failure'
                or not proof.get('bounce_gmail_id') or not proof.get('smtp_code')
                or proof.get('source_url') != 'https://mail.google.com/mail/u/?authuser=localosgo%40gmail.com#all/'+str(proof.get('bounce_gmail_id'))):
            return set()
        allowed.add(str(failure['id']))
    return allowed


def run_dispatch_preflight(
    cursor: Any,
    queue_id: str,
    *,
    author_reply_sync_started_at: datetime | None = None,
) -> dict[str, Any]:
    cursor.execute(
        """
        SELECT q.id, q.lead_id, q.workstream_id, q.campaign_touch_id,
               q.draft_id AS queue_draft_id, q.idempotency_key, q.channel AS queue_channel,
               draft.id AS queued_draft_id, draft.status AS queued_draft_status,
               draft.approved_text AS queued_draft_body,
               draft.channel AS queued_draft_channel,
               draft.learning_note_json AS queued_draft_metadata,
               draft.contact_point_id AS queued_draft_contact_id,
               draft.lead_id AS queued_draft_lead_id,
               draft.workstream_id AS queued_draft_workstream_id,
               q.sender_account_id, q.delivery_status, q.recipient_key AS queue_recipient_key,
               lead.name AS lead_name, lead.website AS lead_website,
               t.id AS touch_id, t.status AS touch_status, t.channel,
               t.contact_point_id, t.strategy_fingerprint, t.sequence_index,
               c.id AS campaign_id, c.status AS campaign_status, c.scope_type,
               c.business_id, c.recipient_key AS campaign_recipient_key,
               c.version, c.workstream_id AS campaign_workstream_id,
               c.sender_profile_id, c.approved_by, c.approved_at, c.approved_snapshot_hash, c.last_reply_at,
               c.policy_json, c.sender_mode, ws.workstream_type, ws.selected_contact_point_id,
               ws.lifecycle_status AS workstream_lifecycle_status, ws.status_reason AS workstream_status_reason,
               creator.id AS creator_profile_id,
               s.scope_type AS sender_scope_type, s.channel AS sender_channel,
               s.sender_identity,
               s.business_id AS sender_business_id, s.status AS sender_status,
               s.health_status, s.external_account_id, s.outreach_enabled AS sender_outreach_enabled,
               s.last_reply_sync_at, s.reply_sync_error,
               s.capabilities_json AS sender_capabilities_json,
               permission.outreach_enabled AS telegram_outreach_enabled,
               contact.contact_type, contact.normalized_value,
               contact.verification_status AS contact_verification_status,
               contact.metadata_json AS contact_metadata_json
        FROM outreachsendqueue q
        LEFT JOIN outreachmessagedrafts draft ON draft.id = q.draft_id
        LEFT JOIN outreach_campaign_touches t ON t.id = q.campaign_touch_id
        LEFT JOIN outreach_campaigns c ON c.id = t.campaign_id
        LEFT JOIN lead_workstreams ws ON ws.id = q.workstream_id
        LEFT JOIN prospectingleads lead ON lead.id = q.lead_id
        LEFT JOIN creator_profiles creator
          ON lead.source_external_id = 'creator:' || creator.id::text
        LEFT JOIN outreach_sender_accounts s ON s.id = q.sender_account_id
        LEFT JOIN telegram_account_permissions permission ON permission.account_id = s.external_account_id
        LEFT JOIN lead_contact_points contact ON contact.id = t.contact_point_id
        WHERE q.id = %s
        FOR UPDATE OF q
        """,
        (queue_id,),
    )
    item = _dict(cursor.fetchone())
    if not item:
        return {"allowed": False, "reason_code": "queue_item_missing"}
    if item.get('channel') == 'email':
        from services.outreach_mail_history import gmail_preflight
        mail_reason = gmail_preflight(cursor, str(item.get('sender_account_id') or ''),
            item.get('scope_type') or 'business', item.get('business_id'), item.get('normalized_value'),
            bool((item.get('policy_json') or {}).get('followup_context')) or (item.get('policy_json') or {}).get('approval_mode') == 'riderra_followup')
        if mail_reason:
            return {'allowed': False, 'reason_code': mail_reason, 'item': item}
    from services.riderra_acquisition_automation import excluded_company
    from services.riderra_template_authorization_service import BUSINESS_ID
    if str(item.get("business_id") or "") == BUSINESS_ID and excluded_company(
        name=item.get("lead_name"), website=item.get("lead_website"), email=item.get("normalized_value")
    ):
        return {"allowed": False, "reason_code": "riderra_company_excluded", "item": item}
    source_contact_reason = source_contact_preflight_reason(item)
    if source_contact_reason:
        return {"allowed": False, "reason_code": source_contact_reason, "item": item}
    contact_guard = load_partnership_repeat_contact_guard(
        cursor,
        lead_id=str(item.get("lead_id") or ""),
        workstream_id=str(item.get("workstream_id") or "") or None,
    )
    followup_requested = bool((item.get("policy_json") or {}).get("followup_context"))
    if contact_guard.get("blocked") and not (
        followup_requested and (
            contact_guard.get("reason") in {"prior_partner_conversation", "active_partnership"}
            or (contact_guard.get("reason") == "suppressed_partnership"
                and item.get("workstream_lifecycle_status") == "closed_lost"
                and item.get("workstream_status_reason") == "no_reply")
        )
    ):
        return {
            "allowed": False,
            "reason_code": str(contact_guard.get("reason") or "prior_partner_conversation"),
            "contact_guard": contact_guard,
            "item": item,
        }
    if not item.get("campaign_touch_id"):
        return {"allowed": False, "reason_code": "campaign_approval_required", "item": item}
    if item.get("campaign_status") not in {"approved", "active"}:
        return {"allowed": False, "reason_code": "campaign_not_active", "item": item}
    if item.get("touch_status") not in {"approved", "scheduled", "queued"}:
        return {"allowed": False, "reason_code": "touch_not_sendable", "item": item}
    if not item.get("approved_at") or not item.get("approved_snapshot_hash"):
        return {"allowed": False, "reason_code": "approval_snapshot_missing", "item": item}
    cursor.execute(
        "SELECT * FROM outreach_campaign_touches WHERE campaign_id = %s ORDER BY sequence_index",
        (item.get("campaign_id"),),
    )
    current_touches = [_dict(row) for row in cursor.fetchall()]
    ai_rules_mode = (item.get("policy_json") or {}).get("approval_mode") == "ai_rules"
    if ai_rules_mode:
        from services.outreach_ai_campaigns import validate
        policy = item.get("policy_json") or {}
        from services.outreach_ai_authorization import AuthorizationBusy
        try:
            grant = validate(cursor, campaign={**item, 'id':item['campaign_id'], 'workstream_id':item['campaign_workstream_id']},
                touches=current_touches, authorization_id=policy.get('ai_authorization_id'), job_id=policy.get('continuation_job_id'))
        except AuthorizationBusy:
            return {'allowed':False,'reason_code':'ai_rules_permission_busy','retryable':True,'item':item}
        if not grant:
            return {'allowed':False, 'reason_code':'ai_rules_authorization_revoked_or_changed', 'item':item}
    validated_dispatch_payload = None
    if (item.get("policy_json") or {}).get("approval_mode") == "author_template":
        from services.author_template_authorization_service import (
            exact_author_invitation, load_author_template_authorization,
        )
        from services.outreach_campaign_service import _load_context

        grant = load_author_template_authorization(
            cursor, sender_account_id=str(item.get("sender_account_id") or ""),
        )
        if (not is_localos_author_lane(item) or not grant
                or grant["id"] != (item.get("policy_json") or {}).get("author_template_authorization_id")
                or len(current_touches) != 1):
            return {"allowed": False, "reason_code": "author_template_authorization_revoked_or_changed", "item": item}
        bridge = _load_context(cursor, str(item.get("campaign_workstream_id") or "")).get("creator_outreach_bridge") or {}
        touch = current_touches[0]
        if (str(touch.get("contact_point_id") or "") != str(bridge.get("selected_contact_point_id") or "")
                or touch.get("approved_text") != touch.get("generated_text")
                or not exact_author_invitation(
                    bridge=bridge, subject=str(touch.get("subject") or ""),
                    body=str(touch.get("approved_text") or ""), authorization=grant,
                    sender_account_id=str(item.get("sender_account_id") or ""),
                    channel=str(touch.get("channel") or ""),
                    sequence_index=int(touch.get("sequence_index") or 0),
                )):
            return {"allowed": False, "reason_code": "author_template_copy_or_contact_changed", "item": item}
        if (not item.get("queue_draft_id")
                or str(item["queue_draft_id"]) != str(touch.get("draft_id") or "")
                or str(item["queue_draft_id"]) != str(item.get("queued_draft_id") or "")
                or item.get("queued_draft_status") != "approved"
                or item.get("queued_draft_body") != touch.get("approved_text")
                or item.get("queued_draft_channel") != "email"
                or str(item.get("queued_draft_contact_id") or "") != str(touch.get("contact_point_id") or "")
                or str(item.get("queued_draft_lead_id") or "") != str(item.get("lead_id") or "")
                or str(item.get("queued_draft_workstream_id") or "") != str(item.get("campaign_workstream_id") or "")):
            return {"allowed": False, "reason_code": "author_template_queued_draft_changed", "item": item}
        # Bind actual provider inputs to this validated snapshot. The dispatcher
        # must not send its earlier mutable draft/contact snapshot after commit.
        validated_dispatch_payload = {
            "id": str(item["id"]), "lead_id": str(item["lead_id"]),
            "campaign_touch_id": str(item["campaign_touch_id"]),
            "draft_id": str(item["queue_draft_id"]),
            "sender_account_id": str(item["sender_account_id"]),
            "idempotency_key": str(item.get("idempotency_key") or f"outreach:{queue_id}"),
            "channel": "email", "selected_channel": "email",
            "contact_type": "email", "contact_value": str(item.get("normalized_value") or ""),
            "email": str(item.get("normalized_value") or ""),
            "subject": str(touch["subject"]),
            "approved_text": str(touch["approved_text"]),
            "generated_text": str(touch["approved_text"]),
        }
    elif (item.get("policy_json") or {}).get("approval_mode") == "riderra_template":
        from services.riderra_template_authorization_service import (
            exact_invitation as exact_riderra_invitation,
            is_riderra_template_lane,
            load_authorization as load_riderra_authorization,
            manifest_record as riderra_manifest_record,
            verify_database_binding as verify_riderra_database_binding,
        )

        grant = load_riderra_authorization(
            cursor, sender_account_id=str(item.get("sender_account_id") or ""),
            authorization_id=str((item.get("policy_json") or {}).get("riderra_template_authorization_id") or ""),
        )
        if (not is_riderra_template_lane(item) or not grant
                or grant["id"] != (item.get("policy_json") or {}).get("riderra_template_authorization_id")
                or len(current_touches) != 1):
            return {"allowed": False, "reason_code": "riderra_template_authorization_revoked_or_changed", "item": item}
        touch = current_touches[0]
        record = (touch.get("message_brief_json") or {}).get("riderra_template_record") or {}
        member = riderra_manifest_record(
            grant, workstream_id=str(item.get("campaign_workstream_id") or ""),
            lead_id=str(item.get("lead_id") or ""), contact_point_id=str(touch.get("contact_point_id") or ""),
        )
        try:
            verify_riderra_database_binding(cursor, record)
        except ValueError:
            return {"allowed": False, "reason_code": "riderra_template_database_binding_changed", "item": item}
        if (not member or member != record or touch.get("approved_text") != touch.get("generated_text")
                or not exact_riderra_invitation(
                    record=record, authorization=grant, subject=str(touch.get("subject") or ""),
                    body=str(touch.get("approved_text") or ""), sender_account_id=str(item.get("sender_account_id") or ""),
                    channel=str(touch.get("channel") or ""), sequence_index=int(touch.get("sequence_index") or 0),
                )):
            return {"allowed": False, "reason_code": "riderra_template_copy_quote_or_contact_changed", "item": item}
        if (not item.get("queue_draft_id") or str(item["queue_draft_id"]) != str(touch.get("draft_id") or "")
                or str(item["queue_draft_id"]) != str(item.get("queued_draft_id") or "")
                or item.get("queued_draft_status") != "approved"
                or item.get("queued_draft_body") != touch.get("approved_text")
                or item.get("queued_draft_channel") != "email"
                or str(item.get("queued_draft_contact_id") or "") != str(touch.get("contact_point_id") or "")
                or str(item.get("queued_draft_lead_id") or "") != str(item.get("lead_id") or "")
                or str(item.get("queued_draft_workstream_id") or "") != str(item.get("campaign_workstream_id") or "")):
            return {"allowed": False, "reason_code": "riderra_template_queued_draft_changed", "item": item}
        validated_dispatch_payload = {
            "id": str(item["id"]), "lead_id": str(item["lead_id"]),
            "campaign_touch_id": str(item["campaign_touch_id"]), "draft_id": str(item["queue_draft_id"]),
            "sender_account_id": str(item["sender_account_id"]),
            "idempotency_key": str(item.get("idempotency_key") or f"outreach:{queue_id}"),
            "channel": "email", "selected_channel": "email", "contact_type": "email",
            "contact_value": str(item.get("normalized_value") or ""), "email": str(item.get("normalized_value") or ""),
            "subject": str(touch["subject"]), "approved_text": str(touch["approved_text"]),
            "generated_text": str(touch["approved_text"]),
        }
    if not all(
        generation_contract_current(
            touch.get("message_brief_json"),
            touch.get("quality_gate_json"),
            # An exact, live-authorized invitation is deterministic by policy,
            # so it does not need AI provenance that this lane never creates.
            # All malformed/revoked/template-mutated cases retain AI checks.
            require_ai=True if ai_rules_mode else False if validated_dispatch_payload else None,
        )
        for touch in current_touches
    ):
        return {"allowed": False, "reason_code": "generation_contract_outdated", "item": item}
    # Local import avoids a module cycle. All lanes use the same current
    # merged research as preview and approval, including translated facts.
    from services.outreach_campaign_service import current_outreach_source_fact_fingerprint

    current_source_fingerprint = current_outreach_source_fact_fingerprint(
        cursor,
        str(item.get("campaign_workstream_id") or ""),
        str(item.get("sender_mode") or ""),
    )
    if (
        not current_source_fingerprint
        or any(
            str((touch.get("message_brief_json") or {}).get("source_fact_fingerprint") or "").strip()
            != current_source_fingerprint
            for touch in current_touches
        )
    ):
        return {"allowed": False, "reason_code": "source_facts_changed", "item": item}
    current_snapshot = approval_snapshot_hash(
        {
            "id": item.get("campaign_id"),
            "version": item.get("version"),
            "workstream_id": item.get("campaign_workstream_id"),
            "lead_id": item.get("lead_id"),
            "scope_type": item.get("scope_type"),
            "business_id": item.get("business_id"),
            "sender_profile_id": item.get("sender_profile_id"),
            "policy_json": item.get("policy_json") or {},
        },
        current_touches,
    )
    if current_snapshot != item.get("approved_snapshot_hash"):
        return {"allowed": False, "reason_code": "approval_version_changed", "item": item}
    validated_followup = None
    if followup_requested:
        from services.outreach_followup_service import validate_campaign_followup
        try:
            validated_followup = validate_campaign_followup(
                cursor, {**item, 'id': item['campaign_id'], 'workstream_id': item['campaign_workstream_id']},
                current_touches,
            )
        except ValueError as exc:
            return {'allowed': False, 'reason_code': str(exc), 'item': item}
    reviewed_route_failures = validated_localos_route_recovery(cursor, item, current_touches)
    if validated_dispatch_payload is None:
        # The approved hash covers generated_text, not the independently mutable
        # draft/approved_text columns. Bind all copies before preparing a send.
        matching_touches = [
            touch for touch in current_touches
            if str(touch.get("id") or "") == str(item.get("campaign_touch_id") or "")
        ]
        if len(matching_touches) != 1:
            return {"allowed": False, "reason_code": "campaign_queued_draft_changed", "item": item}
        touch = matching_touches[0]
        channel = str(touch.get("channel") or "")
        if (not item.get("queue_draft_id")
                or str(item["queue_draft_id"]) != str(touch.get("draft_id") or "")
                or str(item["queue_draft_id"]) != str(item.get("queued_draft_id") or "")
                or item.get("queued_draft_status") != "approved"
                or not str(touch.get("generated_text") or "").strip()
                or touch.get("approved_text") != touch.get("generated_text")
                or item.get("queued_draft_body") != touch.get("generated_text")
                or item.get("queue_channel") != channel
                or item.get("channel") != channel
                or item.get("sender_channel") != channel
                or item.get("queued_draft_channel") != channel
                or not touch.get("contact_point_id")
                or str(item.get("contact_point_id") or "") != str(touch["contact_point_id"])
                or str(item.get("queued_draft_contact_id") or "") != str(touch["contact_point_id"])
                or str(item.get("queued_draft_lead_id") or "") != str(item.get("lead_id") or "")
                or str(item.get("workstream_id") or "") != str(item.get("campaign_workstream_id") or "")
                or str(item.get("queued_draft_workstream_id") or "") != str(item.get("campaign_workstream_id") or "")
                or str(item.get("sender_account_id") or "") != str(touch.get("sender_account_id") or "")):
            return {"allowed": False, "reason_code": "campaign_queued_draft_changed", "item": item}
        recipient = str(item.get("normalized_value") or "")
        if (channel not in {"email", "telegram", "vk"}
                or item.get("contact_type") != channel or not recipient.strip()):
            return {"allowed": False, "reason_code": "campaign_dispatch_contact_invalid", "item": item}
        # Build after generation/source/hash gates: generic messages keep their
        # normal AI provenance requirement. Never fall back to stale lead fields.
        validated_dispatch_payload = {
            "id": str(item["id"]), "lead_id": str(item["lead_id"]),
            "campaign_touch_id": str(item["campaign_touch_id"]),
            "draft_id": str(item["queue_draft_id"]),
            "sender_account_id": str(item.get("sender_account_id") or ""),
            "idempotency_key": str(item.get("idempotency_key") or f"outreach:{queue_id}"),
            "channel": channel, "selected_channel": channel,
            "contact_type": channel, "contact_value": recipient,
            "email": recipient if channel == "email" else None,
            "telegram_url": recipient if channel == "telegram" else None,
            "phone": None, "whatsapp_url": None,
            "subject": str(touch.get("subject") or ""),
            "approved_text": str(touch["generated_text"]),
            "generated_text": str(touch["generated_text"]),
        }
    cursor.execute(
        """
        SELECT id, status, channel, sequence_index
        FROM outreach_campaign_touches
        WHERE campaign_id = %s
          AND sequence_index < %s
          AND channel IN ('max', 'whatsapp', 'sms', 'manual')
          AND status NOT IN ('manual_sent', 'manual_skipped')
        ORDER BY sequence_index DESC
        LIMIT 1
        """,
        (item.get("campaign_id"), int(item.get("sequence_index") or 0)),
    )
    pending_manual = _dict(cursor.fetchone())
    if pending_manual:
        return {
            "allowed": False,
            "reason_code": "prior_manual_touch_pending",
            "pending_manual_touch_id": str(pending_manual.get("id") or ""),
            "pending_manual_status": pending_manual.get("status"),
            "item": item,
        }
    if not item.get("sender_account_id"):
        return {"allowed": False, "reason_code": "sender_account_missing", "item": item}
    if item.get("sender_status") != "connected":
        return {"allowed": False, "reason_code": "sender_not_connected", "item": item}
    if item.get("health_status") in SENDER_BLOCKING_HEALTH:
        return {"allowed": False, "reason_code": f"sender_{item.get('health_status')}", "item": item}
    sender_scope_reason = sender_scope_preflight_reason(item)
    if sender_scope_reason:
        return {"allowed": False, "reason_code": sender_scope_reason, "item": item}
    if item.get("channel") == "telegram" and not bool(item.get("telegram_outreach_enabled")):
        return {"allowed": False, "reason_code": "sender_permission_revoked", "item": item}
    if item.get("channel") in {"email", "vk"} and not bool(item.get("sender_outreach_enabled")):
        return {"allowed": False, "reason_code": "sender_permission_revoked", "item": item}
    capabilities = item.get("sender_capabilities_json") or {}
    if item.get("channel") in {"telegram", "email", "vk"} and (
        not isinstance(capabilities, dict)
        or not capabilities.get("direct_send")
        or not capabilities.get("reply_sync")
    ):
        return {"allowed": False, "reason_code": "sender_adapter_incomplete", "item": item}
    if item.get("contact_verification_status") in {"invalid", "stale"}:
        return {"allowed": False, "reason_code": "recipient_contact_invalid", "item": item}
    if item.get("last_reply_at"):
        return {"allowed": False, "reason_code": "recipient_replied", "item": item}

    current_recipient_key = str(
        item.get("queue_recipient_key")
        or item.get("campaign_recipient_key")
        or recipient_key(str(item.get("lead_id") or ""))
    )
    contact_hash = ""
    if item.get("contact_type") and item.get("normalized_value"):
        contact_hash = normalized_contact_hash(
            str(item.get("contact_type")), str(item.get("normalized_value"))
        )
    cursor.execute(
        """
        SELECT reason_code
        FROM outreach_suppressions suppression
        WHERE (suppression.expires_at IS NULL OR suppression.expires_at > NOW())
          AND (
              suppression.scope_type = 'platform_safety'
              OR (
                  suppression.scope_type = %s
                  AND COALESCE(suppression.business_id, '') = COALESCE(%s, '')
              )
          )
          AND (
              suppression.lead_id = %s
              OR NULLIF(suppression.recipient_key, '') = %s
              OR (%s <> '' AND NULLIF(suppression.normalized_contact_hash, '') = %s)
          )
        ORDER BY suppression.created_at DESC
        LIMIT 1
        """,
        (
            item.get("scope_type"), item.get("business_id"), item.get("lead_id"),
            current_recipient_key, contact_hash, contact_hash,
        ),
    )
    suppression = _dict(cursor.fetchone())
    if suppression:
        return {
            "allowed": False,
            "reason_code": "suppressed_contact",
            "suppression_reason": suppression.get("reason_code"),
            "item": item,
        }

    cursor.execute(
        """
        SELECT id, classification
        FROM outreach_inbound_events
        WHERE lead_id = %s AND stops_campaign = TRUE
        ORDER BY occurred_at DESC
        """,
        (item.get("lead_id"),),
    )
    inbound = next((_dict(row) for row in cursor.fetchall()
                    if str(row['id']) not in reviewed_route_failures), {})
    if inbound and not validated_followup:
        return {
            "allowed": False,
            "reason_code": "recipient_replied",
            "reply_classification": inbound.get("classification"),
            "item": item,
        }

    recovery_record = (item.get("policy_json") or {}).get("riderra_template_record") or {}
    bounce_recovery = {}
    if ((item.get("policy_json") or {}).get("approval_mode") == "riderra_template"
            and recovery_record.get("bounce_recovery")):
        from services.riderra_template_authorization_service import validate_bounce_recovery
        bounce_recovery = validate_bounce_recovery(cursor, recovery_record)
    excluded_bounce = (bounce_recovery.get("provider_event_id") or (recovery_record.get("bounce_recovery") or {}).get("bounce_event_id")) if bounce_recovery else ""
    cursor.execute(
        """
        SELECT id,classification,provider_event_id
        FROM outreach_inbound_events
        WHERE lead_id = %s
          AND channel = %s
          AND COALESCE(provider_event_id,'') <> %s
          AND classification IN ('permanent_delivery_failure', 'bounce')
        ORDER BY occurred_at DESC
        """,
        (item.get("lead_id"), item.get("channel"), excluded_bounce),
    )
    reviewed_failures = set((validated_followup or {}).get('ignored_failure_event_ids') or []) | reviewed_route_failures
    # Only a fully validated, closed failed-route grant can name old failures.
    reviewed_bounce_providers = {
        link['bounce_event_id']
        for link in (recovery_record.get('bounce_recovery') or {}).get('failed_chain', [])
    } if bounce_recovery else set()
    permanent_failure = next((_dict(row) for row in cursor.fetchall()
                              if str(row['id']) not in reviewed_failures
                              and row.get('provider_event_id') not in reviewed_bounce_providers), {})
    if permanent_failure:
        return {
            "allowed": False,
            "reason_code": "channel_permanently_unavailable",
            "failure_classification": permanent_failure.get("classification"),
            "item": item,
        }

    cursor.execute(
        """
        SELECT conflicting.id
        FROM outreach_campaigns conflicting
        WHERE conflicting.id <> %s
          AND conflicting.status IN ('approved', 'active')
          AND conflicting.scope_type = %s
          AND COALESCE(conflicting.business_id, '') = COALESCE(%s, '')
          AND (
              conflicting.lead_id = %s
              OR NULLIF(conflicting.recipient_key, '') = %s
              OR (
                  %s <> '' AND %s <> '' AND EXISTS (
                      SELECT 1
                      FROM outreach_campaign_touches conflicting_touch
                      JOIN lead_contact_points conflicting_contact
                        ON conflicting_contact.id = conflicting_touch.contact_point_id
                      WHERE conflicting_touch.campaign_id = conflicting.id
                        AND lower(conflicting_contact.contact_type) = lower(%s)
                        AND lower(regexp_replace(conflicting_contact.normalized_value, '\\s+', '', 'g'))
                            = lower(regexp_replace(%s, '\\s+', '', 'g'))
                  )
              )
          )
        LIMIT 1
        """,
        (
            item.get("campaign_id"), item.get("scope_type"), item.get("business_id"),
            item.get("lead_id"), current_recipient_key,
            item.get("contact_type") or "", item.get("normalized_value") or "",
            item.get("contact_type") or "", item.get("normalized_value") or "",
        ),
    )
    if cursor.fetchone():
        return {"allowed": False, "reason_code": "conflicting_active_campaign", "item": item}

    author_lane = is_localos_author_lane(item)
    if author_lane:
        from services.author_template_authorization_service import previously_contacted_author

        if previously_contacted_author(
            cursor, creator_profile_id=str(item.get("creator_profile_id") or ""),
            recipient=str(item.get("normalized_value") or ""), queue_id=queue_id,
        ):
            return {"allowed": False, "reason_code": "author_already_contacted", "item": item}
        cursor.execute(
            """
            SELECT reason_code
            FROM (
                SELECT 'suppressed_contact'::text AS reason_code,
                       suppression.created_at AS occurred_at
                FROM outreach_suppressions suppression
                JOIN prospectingleads suppressed_lead ON suppressed_lead.id = suppression.lead_id
                WHERE (suppression.expires_at IS NULL OR suppression.expires_at > NOW())
                  AND (
                      suppressed_lead.source_external_id = 'creator:' || %s
                      OR (%s <> '' AND suppression.normalized_contact_hash = %s)
                  )
                UNION ALL
                SELECT 'recipient_replied'::text AS reason_code,
                       inbound.occurred_at
                FROM outreach_inbound_events inbound
                JOIN prospectingleads inbound_lead ON inbound_lead.id = inbound.lead_id
                LEFT JOIN outreach_campaign_touches inbound_touch ON inbound_touch.id = inbound.touch_id
                LEFT JOIN lead_contact_points inbound_contact ON inbound_contact.id = inbound_touch.contact_point_id
                WHERE inbound.stops_campaign = TRUE
                  AND (
                      inbound_lead.source_external_id = 'creator:' || %s
                      OR (
                          %s <> ''
                          AND lower(regexp_replace(COALESCE(inbound_contact.normalized_value, ''), '\\s+', '', 'g')) = %s
                      )
                  )
                UNION ALL
                SELECT 'channel_permanently_unavailable'::text AS reason_code,
                       failed.occurred_at
                FROM outreach_inbound_events failed
                JOIN prospectingleads failed_lead ON failed_lead.id = failed.lead_id
                LEFT JOIN outreach_campaign_touches failed_touch ON failed_touch.id = failed.touch_id
                LEFT JOIN lead_contact_points failed_contact ON failed_contact.id = failed_touch.contact_point_id
                WHERE failed.channel = %s
                  AND failed.classification IN ('permanent_delivery_failure', 'bounce')
                  AND (
                      failed_lead.source_external_id = 'creator:' || %s
                      OR (
                          %s <> ''
                          AND lower(regexp_replace(COALESCE(failed_contact.normalized_value, ''), '\\s+', '', 'g')) = %s
                      )
                  )
                UNION ALL
                SELECT 'author_already_contacted'::text AS reason_code,
                       COALESCE(
                           CASE
                               WHEN COALESCE(pg_input_is_valid(
                                   collaboration.agreed_terms_json->'outreach'->>'provider_verified_at',
                                   'timestamp with time zone'
                               ), FALSE)
                               THEN (collaboration.agreed_terms_json->'outreach'->>'provider_verified_at')::timestamptz
                               ELSE NULL
                           END,
                           collaboration.created_at,
                           collaboration.updated_at
                       ) AS occurred_at
                FROM creator_collaborations collaboration
                WHERE NULLIF(
                    collaboration.agreed_terms_json->'outreach'->>'provider_message_id',
                    ''
                ) IS NOT NULL
                  AND (
                      collaboration.creator_profile_id::text = %s
                      OR (
                          %s <> ''
                          AND lower(regexp_replace(
                              COALESCE(collaboration.agreed_terms_json->'outreach'->>'recipient', ''),
                              '\\s+', '', 'g'
                          )) = %s
                      )
                  )
            ) blocked_author
            ORDER BY occurred_at DESC
            LIMIT 1
            """,
            (
                str(item.get("creator_profile_id") or ""),
                contact_hash,
                contact_hash,
                str(item.get("creator_profile_id") or ""),
                re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
                re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
                str(item.get("channel") or "").strip().lower(),
                str(item.get("creator_profile_id") or ""),
                re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
                re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
                str(item.get("creator_profile_id") or ""),
                re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
                re.sub(r"\s+", "", str(item.get("normalized_value") or "").strip().lower()),
            ),
        )
        author_block = _dict(cursor.fetchone())
        if author_block:
            return {
                "allowed": False,
                "reason_code": str(author_block.get("reason_code") or "suppressed_contact"),
                "item": item,
            }
        author_admission = reserve_localos_author_daily_slot(
            cursor,
            queue_id=queue_id,
            item=item,
        )
        if not author_admission.get("allowed"):
            return author_admission
    elif (item.get("policy_json") or {}).get("approval_mode") == "riderra_followup":
        # A reply continuation may not reuse the first-touch admission path:
        # its mailbox-wide provider snapshot includes manual sends and all
        # uncertain states, and reserves one exact package record idempotently.
        from services.riderra_followup_capacity_service import reserve_riderra_followup_capacity
        riderra_admission = reserve_riderra_followup_capacity(
            cursor, queue_id=queue_id, item=item, max_cohort_size=3)
        if not riderra_admission.get("allowed"):
            return riderra_admission
    elif (item.get("policy_json") or {}).get("approval_mode") in {"riderra_template", "ai_rules"}:
        from services.riderra_template_authorization_service import (
            previously_contacted_buyer,
            reserve_daily_company_slot,
        )
        if previously_contacted_buyer(cursor, queue_id=queue_id, item=item):
            return {"allowed": False, "reason_code": "riderra_buyer_already_contacted", "item": item}
        riderra_admission = reserve_daily_company_slot(cursor, queue_id=queue_id, item=item)
        if not riderra_admission.get("allowed"):
            return riderra_admission

    policy = item.get("policy_json") if isinstance(item.get("policy_json"), dict) else {}
    from services.outreach_daily_limits import sender_daily_limit
    daily_limit = sender_daily_limit(item.get("channel"), policy)
    if is_localos_b2b_email_item(item):
        localos_admission = reserve_localos_b2b_email_daily_slot(
            cursor,
            queue_id=queue_id,
            item=item,
        )
        if not localos_admission.get("allowed"):
            return localos_admission
        # A reviewed policy may lower the normal provider cap below 300. The
        # dedicated 500 allowance never raises that lower limit.
        if (
            daily_limit < LOCALOS_B2B_EMAIL_DEFAULT_DAILY_LIMIT
            and int(localos_admission.get("activity_count") or 0) > daily_limit
        ):
            return {
                "allowed": False,
                "reason_code": "sender_daily_limit_reached",
                "item": item,
            }
    else:
        # Explicit owner correction applies only to the authorized platform cohort.
        # Other campaign policies and author/Riderra grants remain unchanged.
        corrected_ids = {value.strip() for value in str(os.getenv("OUTREACH_DISPATCH_PLATFORM_CAMPAIGN_IDS") or "").split(",") if value.strip()}
        if item.get("scope_type") == "platform" and str(item.get("campaign_id") or "") in corrected_ids:
            corrected_limit = os.getenv("OUTREACH_B2B_EMAIL_DAILY_LIMIT") if item.get("channel") == "email" else os.getenv("OUTREACH_B2B_OTHER_CHANNEL_DAILY_LIMIT")
            if corrected_limit:
                daily_limit = max(1, int(corrected_limit))
        cursor.execute(
            """
            SELECT COUNT(*) AS sent_count
            FROM outreachsendqueue
            WHERE sender_account_id = %s
              AND channel = %s
              AND sent_at >= CURRENT_DATE
              AND delivery_status IN ('sent', 'delivered')
            """,
            (item.get("sender_account_id"), item.get("channel")),
        )
        sent_today_row = _dict(cursor.fetchone())
        if int(sent_today_row.get("sent_count") or 0) >= daily_limit:
            return {"allowed": False, "reason_code": "sender_daily_limit_reached", "item": item}
    cadence_hours = max(1, int(policy.get("minimum_cadence_hours") or 24))
    cursor.execute(
        """
        SELECT previous.id
        FROM outreachsendqueue previous
        LEFT JOIN outreach_campaign_touches previous_touch ON previous_touch.id = previous.campaign_touch_id
        LEFT JOIN outreach_campaigns previous_campaign ON previous_campaign.id = previous_touch.campaign_id
        WHERE previous.id <> %s
          AND previous.id::text <> ALL(%s::text[])
          AND previous.sent_at > NOW() - (%s * INTERVAL '1 hour')
          AND previous.delivery_status IN ('sent', 'delivered')
          AND (
              previous.lead_id = %s
              OR NULLIF(previous.recipient_key, '') = %s
              OR NULLIF(previous_campaign.recipient_key, '') = %s
          )
          AND (
              previous_campaign.id IS NULL
              OR (
                  previous_campaign.scope_type = %s
                  AND COALESCE(previous_campaign.business_id, '') = COALESCE(%s, '')
              )
          )
        LIMIT 1
        """,
        (
            queue_id, bounce_recovery.get("queue_ids") or [bounce_recovery.get("queue_id") or "00000000-0000-0000-0000-000000000000"], cadence_hours, item.get("lead_id"), current_recipient_key,
            current_recipient_key, item.get("scope_type"), item.get("business_id"),
        ),
    )
    if cursor.fetchone():
        return {
            "allowed": False,
            "reason_code": "cross_channel_cooldown",
            "retry_after_hours": cadence_hours,
            "item": item,
        }
    if author_lane:
        normalized_recipient = re.sub(
            r"\s+", "", str(item.get("normalized_value") or "").strip().lower()
        )
        cursor.execute(
            """
            SELECT previous.id
            FROM outreachsendqueue previous
            JOIN outreach_campaign_touches previous_touch
              ON previous_touch.id = previous.campaign_touch_id
            JOIN outreach_campaigns previous_campaign
              ON previous_campaign.id = previous_touch.campaign_id
            JOIN lead_workstreams previous_workstream
              ON previous_workstream.id = previous.workstream_id
            JOIN prospectingleads previous_lead ON previous_lead.id = previous.lead_id
            JOIN creator_profiles previous_creator
              ON previous_lead.source_external_id = 'creator:' || previous_creator.id::text
            LEFT JOIN lead_contact_points previous_contact
              ON previous_contact.id = previous_touch.contact_point_id
            WHERE previous.id <> %s
              AND previous.sent_at > NOW() - (%s * INTERVAL '1 hour')
              AND previous.delivery_status IN ('sent', 'delivered')
              AND previous_workstream.workstream_type = 'creator_collaboration'
              AND previous_campaign.sender_mode = 'localos_for_partner'
              AND (
                  previous_creator.id::text = %s
                  OR (
                      %s <> ''
                      AND lower(regexp_replace(COALESCE(previous_contact.normalized_value, previous.recipient_value, ''), '\\s+', '', 'g')) = %s
                  )
              )
            LIMIT 1
            """,
            (
                queue_id,
                cadence_hours,
                str(item.get("creator_profile_id") or ""),
                normalized_recipient,
                normalized_recipient,
            ),
        )
        if cursor.fetchone():
            return {
                "allowed": False,
                "reason_code": "cross_channel_cooldown",
                "retry_after_hours": cadence_hours,
                "item": item,
            }
        if item.get("channel") == "telegram":
            if (not validated_dispatch_payload or item.get("contact_type") != "telegram"
                    or len(current_touches) != 1
                    or item.get("sequence_index") != 0
                    or not item.get("creator_profile_id")
                    or str(item.get("contact_point_id")) != str(item.get("selected_contact_point_id"))
                    or (item.get("policy_json") or {}).get("approval_mode") in {
                        "author_template", "riderra_template", "ai_rules",
                    }):
                return {"allowed": False, "reason_code": "author_telegram_scope_invalid", "item": item}
            cursor.execute(
                """
                SELECT 1 FROM creator_contact_events
                WHERE creator_profile_id::text = %s
                  AND event_type IN (
                    'sent', 'delivered', 'replied', 'received', 'suppressed',
                    'sending', 'outreach_attempted'
                  )
                LIMIT 1
                """,
                (str(item.get("creator_profile_id") or ""),),
            )
            if cursor.fetchone():
                return {"allowed": False, "reason_code": "author_already_contacted", "item": item}
            # The adapter checks the live private dialog and sends to that exact
            # resolved peer using the same authorized Telegram session.
            return {
                "allowed": True,
                "reason_code": "preflight_passed",
                "recipient_key": current_recipient_key,
                "validated_dispatch_payload": {
                    **validated_dispatch_payload,
                    "telegram_first_contact_sender": str(item.get("sender_identity") or ""),
                },
                "item": item,
            }
        # A caller timestamp is only a cutoff. Permission comes from a fresh,
        # complete, sender-identity and exact-recipient scoped DB receipt.
        if author_reply_sync_started_at is None:
            return {
                "allowed": False,
                "reason_code": "author_reply_preflight_unverified",
                "gap": "current_reply_sync_cycle_cutoff_missing",
                "item": item,
            }
        if item.get("channel") != "email":
            return {
                "allowed": False,
                "reason_code": "author_reply_preflight_unverified",
                "gap": "complete_sender_window_reply_sync_receipt_missing",
                "item": item,
            }
        recipient_email = str(item.get("normalized_value") or "").strip().lower()
        if str(item.get("contact_type") or "").strip().lower() != "email" or not recipient_email:
            return {
                "allowed": False,
                "reason_code": "author_reply_preflight_unverified",
                "gap": "exact_recipient_scope_missing",
                "item": item,
            }
        from services.outreach_reply_sync_receipt import (
            load_trusted_email_reply_sync_receipt,
        )

        receipt = load_trusted_email_reply_sync_receipt(
            cursor,
            str(item.get("sender_account_id") or ""),
            required_recipient_emails=[recipient_email],
            required_covered_through=author_reply_sync_started_at,
            max_age_seconds=120,
        )
        if not receipt:
            return {
                "allowed": False,
                "reason_code": "author_reply_preflight_unverified",
                "gap": "complete_sender_window_reply_sync_receipt_missing",
                "item": item,
            }
        return {
            "allowed": True,
            "reason_code": "preflight_passed",
            "recipient_key": current_recipient_key,
            "author_reply_sync_receipt_version": receipt.get("receipt_version"),
            "validated_dispatch_payload": validated_dispatch_payload,
            "item": item,
        }
    if (item.get("policy_json") or {}).get("approval_mode") in {"riderra_template", "riderra_followup", "ai_rules"}:
        if author_reply_sync_started_at is None:
            return {"allowed": False, "reason_code": "riderra_reply_preflight_unverified",
                    "gap": "current_reply_sync_cycle_cutoff_missing", "item": item}
        recipient_email = str(item.get("normalized_value") or "").strip().lower()
        if item.get("channel") != "email" or str(item.get("contact_type") or "").lower() != "email" or not recipient_email:
            return {"allowed": False, "reason_code": "riderra_reply_preflight_unverified",
                    "gap": "exact_recipient_scope_missing", "item": item}
        from services.outreach_reply_sync_receipt import load_trusted_email_reply_sync_receipt
        receipt = load_trusted_email_reply_sync_receipt(
            cursor, str(item.get("sender_account_id") or ""),
            required_recipient_emails=[recipient_email], required_covered_through=author_reply_sync_started_at,
            # A complete IMAP sync covers every active sender. Riderra may be
            # verified first, so allow the receipt to remain fresh through the
            # rest of that bounded cycle while still requiring exact-recipient
            # coverage and a current-cycle cutoff.
            max_age_seconds=300,
            # Only the protected Riderra follow-up profile may use the
            # claim-scoped historical recipient extension.  Its earlier
            # validation binds the claim to the immutable original message;
            # legacy/template modes retain the ordinary receipt boundary.
            allow_bootstrap_claim=(item.get("policy_json") or {}).get("approval_mode") == "riderra_followup",
        )
        if not receipt:
            return {"allowed": False, "reason_code": "riderra_reply_preflight_unverified",
                    "gap": "complete_sender_window_reply_sync_receipt_missing", "item": item}
        return {"allowed": True, "reason_code": "preflight_passed", "recipient_key": current_recipient_key,
                "riderra_reply_sync_receipt_version": receipt.get("receipt_version"),
                "validated_dispatch_payload": validated_dispatch_payload, "item": item}
    if item.get('channel') == 'email':
        from services.outreach_reply_sync_receipt import load_trusted_email_reply_sync_receipt
        if author_reply_sync_started_at is None or not load_trusted_email_reply_sync_receipt(
            cursor, str(item.get('sender_account_id') or ''),
            required_recipient_emails=[str(item.get('normalized_value') or '')],
            required_covered_through=author_reply_sync_started_at, max_age_seconds=300,
        ):
            return {'allowed': False, 'reason_code': 'email_reply_preflight_unverified', 'item': item}
    return {
        "allowed": True,
        "reason_code": "preflight_passed",
        "recipient_key": current_recipient_key,
        "validated_dispatch_payload": validated_dispatch_payload,
        "item": item,
    }


def persist_preflight_result(cursor: Any, queue_id: str, result: dict[str, Any]) -> None:
    reason_code = str(result.get("reason_code") or "preflight_failed")
    cursor.execute(
        """
        UPDATE outreachsendqueue
        SET preflight_at = NOW(), preflight_reason = %s,
            recipient_key = COALESCE(NULLIF(recipient_key, ''), NULLIF(%s, '')),
            updated_at = NOW()
        WHERE id = %s
        """,
        (reason_code, result.get("recipient_key") or "", queue_id),
    )
    item = result.get("item") if isinstance(result.get("item"), dict) else {}
    touch_id = item.get("touch_id")
    if touch_id:
        cursor.execute(
            """
            UPDATE outreach_campaign_touches
            SET preflight_at = NOW(), preflight_reason = %s, updated_at = NOW()
            WHERE id = %s
            """,
            (reason_code, touch_id),
        )


def block_queue_item_after_preflight(cursor: Any, queue_id: str, result: dict[str, Any]) -> None:
    reason_code = str(result.get("reason_code") or "preflight_failed")
    if reason_code == 'ai_rules_permission_busy':
        cursor.execute("""UPDATE outreachsendqueue SET delivery_status='retry',next_retry_at=NOW()+INTERVAL '30 seconds',
            attempts=GREATEST(COALESCE(attempts,0)-1,0),error_text=%s,preflight_reason=%s,updated_at=NOW()
            WHERE id=%s AND delivery_status='sending'""", (reason_code,reason_code,queue_id))
        return
    terminal = reason_code in {
        "recipient_replied",
        "suppressed_contact",
        "sender_permission_revoked",
        "recipient_contact_invalid",
        "sender_scope_mismatch",
        "sender_business_mismatch",
        "approval_snapshot_missing",
        "approval_version_changed",
        "campaign_approval_required",
        "channel_permanently_unavailable",
        "conflicting_active_campaign",
        "active_partnership",
        "prior_partner_conversation",
        "author_already_contacted",
        "suppressed_partnership",
        "closed_partnership",
    }
    queue_status = "failed" if terminal else "paused"
    touch_status = "reply_cancelled" if reason_code == "recipient_replied" else "paused"
    cursor.execute(
        """
        UPDATE outreachsendqueue
        SET delivery_status = %s, error_text = %s, preflight_at = NOW(),
            preflight_reason = %s, updated_at = NOW()
        WHERE id = %s
        """,
        (queue_status, reason_code, reason_code, queue_id),
    )
    item = result.get("item") if isinstance(result.get("item"), dict) else {}
    if item.get("touch_id"):
        cursor.execute(
            """
            UPDATE outreach_campaign_touches
            SET status = %s, preflight_at = NOW(), preflight_reason = %s, updated_at = NOW()
            WHERE id = %s
            """,
            (touch_status, reason_code, item.get("touch_id")),
        )
    if item.get("campaign_id"):
        cursor.execute(
            """
            UPDATE outreach_campaigns
            SET status = CASE WHEN %s = 'recipient_replied' THEN 'stopped' ELSE 'paused' END,
                stop_reason = %s,
                needs_attention_reason = CASE WHEN %s = 'recipient_replied' THEN NULL ELSE %s END,
                updated_at = NOW()
            WHERE id = %s AND status IN ('approved', 'active')
            """,
            (reason_code, reason_code, reason_code, reason_code, item.get("campaign_id")),
        )
        cursor.execute(
            """
            INSERT INTO outreach_campaign_events (
                id, campaign_id, touch_id, event_type, reason_code,
                payload_json, created_at
            ) VALUES (%s, %s, %s, 'touch_preflight_blocked', %s, %s, NOW())
            """,
            (
                str(uuid.uuid4()), item.get("campaign_id"), item.get("touch_id"),
                reason_code, Json({key: value for key, value in result.items() if key != "item"}),
            ),
        )


def record_learning_event(
    cursor: Any,
    *,
    campaign: dict[str, Any],
    touch: dict[str, Any],
    outcome_type: str,
    payload: dict[str, Any] | None = None,
    occurred_at: datetime | None = None,
) -> str:
    fingerprint = str(touch.get("strategy_fingerprint") or "").strip()
    if not fingerprint:
        fingerprint = strategy_fingerprint(touch.get("strategy_json") or {})
    event_id = str(uuid.uuid4())
    dimensions = touch.get("strategy_json") if isinstance(touch.get("strategy_json"), dict) else {}
    cursor.execute(
        """
        INSERT INTO outreach_learning_events (
            id, scope_type, business_id, workstream_type, campaign_id, touch_id,
            strategy_fingerprint, outcome_type, dimensions_json, payload_json,
            occurred_at, created_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, NOW())
        """,
        (
            event_id, campaign.get("scope_type"), campaign.get("business_id"),
            campaign.get("workstream_type"), campaign.get("id"), touch.get("id"),
            fingerprint, outcome_type, Json(dimensions), Json(payload or {}),
            occurred_at or datetime.now(timezone.utc),
        ),
    )
    refresh_strategy_stats(
        cursor,
        scope_type=str(campaign.get("scope_type") or ""),
        business_id=campaign.get("business_id"),
        workstream_type=str(campaign.get("workstream_type") or ""),
        fingerprint=fingerprint,
    )
    return event_id


def confirmed_reply_learning_outcome(outcome: str | None) -> str | None:
    """Translate a human-confirmed legacy reaction into the learning contract."""
    return {
        "positive": "positive_reply",
        "question": "question",
        "hard_no": "hard_no",
    }.get(str(outcome or "").strip().lower())


def reconcile_reaction_learning_event(
    cursor: Any,
    *,
    reaction_id: str,
    confirmed_outcome: str,
    user_id: str | None,
) -> dict[str, Any]:
    """Keep a corrected reply, lead lifecycle and strategy statistics consistent.

    A reaction can exist outside the versioned campaign flow. In that case the
    legacy CRM result remains valid, but there is no strategy touch to learn from.
    Safety outcomes are deliberately never downgraded here: removing an
    unsubscribe/complaint suppression requires a separate explicit safety action.
    """
    desired_outcome = confirmed_reply_learning_outcome(confirmed_outcome)
    if not desired_outcome:
        return {
            "updated": False,
            "reason_code": "outcome_not_attributable",
        }

    cursor.execute(
        """
        SELECT reaction.id AS reaction_id, reaction.lead_id,
               queue.workstream_id, queue.campaign_touch_id,
               touch.*, campaign.scope_type, campaign.business_id,
               campaign.workstream_id AS campaign_workstream_id,
               workstream.workstream_type
        FROM outreachreactions reaction
        JOIN outreachsendqueue queue ON queue.id = reaction.queue_id
        LEFT JOIN outreach_campaign_touches touch ON touch.id = queue.campaign_touch_id
        LEFT JOIN outreach_campaigns campaign ON campaign.id = touch.campaign_id
        LEFT JOIN lead_workstreams workstream ON workstream.id = campaign.workstream_id
        WHERE reaction.id = %s
        FOR UPDATE OF reaction
        """,
        (reaction_id,),
    )
    context = _dict(cursor.fetchone())
    if not context or not context.get("campaign_touch_id") or not context.get("strategy_fingerprint"):
        return {
            "updated": False,
            "reason_code": "campaign_touch_missing",
        }

    cursor.execute(
        """
        SELECT id, outcome_type
        FROM outreach_learning_events
        WHERE campaign_id = %s
          AND touch_id = %s
          AND payload_json->>'reaction_id' = %s
        ORDER BY occurred_at DESC, created_at DESC
        LIMIT 1
        FOR UPDATE
        """,
        (context.get("campaign_id"), context.get("campaign_touch_id"), reaction_id),
    )
    existing = _dict(cursor.fetchone())
    previous_outcome = str(existing.get("outcome_type") or "").strip()
    safety_outcome_retained = previous_outcome in {"unsubscribe", "complaint"}
    effective_outcome = previous_outcome if safety_outcome_retained else desired_outcome

    if existing and not safety_outcome_retained:
        cursor.execute(
            """
            UPDATE outreach_learning_events
            SET outcome_type = %s,
                payload_json = payload_json || %s,
                occurred_at = NOW()
            WHERE id = %s
            """,
            (
                desired_outcome,
                Json({
                    "human_confirmed_outcome": confirmed_outcome,
                    "human_confirmed_by": user_id,
                    "previous_learning_outcome": previous_outcome,
                }),
                existing.get("id"),
            ),
        )
        refresh_strategy_stats(
            cursor,
            scope_type=str(context.get("scope_type") or ""),
            business_id=context.get("business_id"),
            workstream_type=str(context.get("workstream_type") or ""),
            fingerprint=str(context.get("strategy_fingerprint") or ""),
        )
        learning_event_id = str(existing.get("id") or "")
    elif existing:
        learning_event_id = str(existing.get("id") or "")
    else:
        learning_event_id = record_learning_event(
            cursor,
            campaign={
                "id": context.get("campaign_id"),
                "scope_type": context.get("scope_type"),
                "business_id": context.get("business_id"),
                "workstream_type": context.get("workstream_type"),
            },
            touch=context,
            outcome_type=desired_outcome,
            payload={
                "reaction_id": reaction_id,
                "source": "human_confirmation",
                "human_confirmed_outcome": confirmed_outcome,
                "human_confirmed_by": user_id,
            },
        )

    classification = {
        "positive_reply": "interested",
        "question": "question",
        "hard_no": "not_interested",
        "unsubscribe": "unsubscribe",
        "complaint": "complaint",
    }.get(effective_outcome, "human_unknown")
    next_step = {
        "interested": "Ответить получателю и согласовать следующий шаг",
        "question": "Ответить на вопрос получателя",
        "not_interested": "Контакт отказался — больше не писать",
        "unsubscribe": "Контакт отписался — больше не писать",
        "complaint": "Проверить жалобу и остановить отправки",
    }.get(classification, "Ответить получателю вручную")
    workstream_id = context.get("campaign_workstream_id") or context.get("workstream_id")
    cursor.execute(
        """
        UPDATE lead_workstreams
        SET lifecycle_status = 'replied', status_reason = %s,
            next_step = %s, state_changed_at = NOW(), updated_at = NOW()
        WHERE id = %s
        """,
        (classification, next_step, workstream_id),
    )

    if effective_outcome == "hard_no":
        cursor.execute(
            """
            INSERT INTO outreach_suppressions (
                id, lead_id, workstream_id, scope_type, business_id,
                recipient_key, channel, reason_code, source, created_by,
                created_at, updated_at
            )
            SELECT %s, %s, %s, %s, %s, %s, %s,
                   'not_interested', 'human_confirmation', %s, NOW(), NOW()
            WHERE NOT EXISTS (
                SELECT 1
                FROM outreach_suppressions suppression
                WHERE suppression.lead_id = %s
                  AND suppression.workstream_id = %s
                  AND suppression.reason_code IN ('not_interested', 'unsubscribe', 'complaint')
                  AND (suppression.expires_at IS NULL OR suppression.expires_at > NOW())
            )
            """,
            (
                str(uuid.uuid4()), context.get("lead_id"), workstream_id,
                context.get("scope_type"), context.get("business_id"),
                recipient_key(str(context.get("lead_id") or "")), context.get("channel"),
                user_id, context.get("lead_id"), workstream_id,
            ),
        )

    cursor.execute(
        """
        INSERT INTO outreach_campaign_events (
            id, campaign_id, touch_id, event_type, reason_code,
            payload_json, actor_id, created_at
        ) VALUES (%s, %s, %s, 'reply_outcome_confirmed', %s, %s, %s, NOW())
        """,
        (
            str(uuid.uuid4()), context.get("campaign_id"), context.get("campaign_touch_id"),
            effective_outcome,
            Json({
                "reaction_id": reaction_id,
                "confirmed_outcome": confirmed_outcome,
                "previous_learning_outcome": previous_outcome or None,
                "safety_outcome_retained": safety_outcome_retained,
                "learning_event_id": learning_event_id,
            }),
            user_id,
        ),
    )
    return {
        "updated": True,
        "learning_event_id": learning_event_id,
        "outcome_type": effective_outcome,
        "safety_outcome_retained": safety_outcome_retained,
    }


def refresh_strategy_stats(
    cursor: Any,
    *,
    scope_type: str,
    business_id: str | None,
    workstream_type: str,
    fingerprint: str,
) -> dict[str, Any]:
    cursor.execute(
        "SELECT pg_advisory_xact_lock(hashtext(%s), hashtext(%s))",
        (
            f"{scope_type}:{business_id or ''}",
            f"{workstream_type}:{fingerprint}",
        ),
    )
    cursor.execute(
        """
        SELECT
            COUNT(*) FILTER (WHERE outcome_type = 'sent') AS sent_count,
            COUNT(*) FILTER (WHERE outcome_type = 'delivered') AS delivered_count,
            COUNT(*) FILTER (WHERE outcome_type IN (
                'replied', 'positive_reply', 'question', 'hard_no', 'unsubscribe',
                'complaint', 'interested', 'call_planned', 'contacts_exchanged',
                'pilot_agreed', 'campaign_launched', 'joint_project',
                'recurring_partnership', 'not_relevant', 'lost'
            )) AS reply_count,
            COUNT(*) FILTER (WHERE outcome_type IN (
                'positive_reply', 'interested', 'call_planned', 'contacts_exchanged',
                'pilot_agreed', 'campaign_launched', 'joint_project', 'recurring_partnership'
            )) AS positive_reply_count,
            COUNT(*) FILTER (WHERE outcome_type = 'question') AS question_count,
            COUNT(*) FILTER (WHERE outcome_type = 'hard_no') AS hard_no_count,
            COUNT(*) FILTER (WHERE outcome_type = 'unsubscribe') AS unsubscribe_count,
            COUNT(*) FILTER (WHERE outcome_type = 'complaint') AS complaint_count,
            COUNT(*) FILTER (WHERE outcome_type IN ('meeting_booked', 'call_planned')) AS meeting_count,
            COUNT(*) FILTER (WHERE outcome_type IN (
                'converted', 'campaign_launched', 'joint_project', 'recurring_partnership'
            )) AS converted_count,
            MIN(occurred_at) AS first_event_at,
            MAX(occurred_at) AS last_event_at,
            COALESCE((ARRAY_AGG(dimensions_json ORDER BY occurred_at DESC))[1], '{}'::jsonb) AS dimensions_json
        FROM outreach_learning_events
        WHERE scope_type = %s
          AND COALESCE(business_id, '') = COALESCE(%s, '')
          AND workstream_type = %s
          AND strategy_fingerprint = %s
        """,
        (scope_type, business_id, workstream_type, fingerprint),
    )
    aggregate = _dict(cursor.fetchone())
    delivered_count = int(aggregate.get("delivered_count") or 0)
    sent_count = int(aggregate.get("sent_count") or 0)
    sample_count = max(delivered_count, sent_count)
    positive_count = int(aggregate.get("positive_reply_count") or 0)
    confidence = wilson_lower_bound(positive_count, sample_count)
    values = (
        aggregate.get("dimensions_json") or {},
        sent_count,
        delivered_count,
        int(aggregate.get("reply_count") or 0),
        positive_count,
        int(aggregate.get("question_count") or 0),
        int(aggregate.get("hard_no_count") or 0),
        int(aggregate.get("unsubscribe_count") or 0),
        int(aggregate.get("complaint_count") or 0),
        int(aggregate.get("meeting_count") or 0),
        int(aggregate.get("converted_count") or 0),
        learning_sample_status(sample_count),
        confidence,
        aggregate.get("first_event_at"),
        aggregate.get("last_event_at"),
    )
    cursor.execute(
        """
        SELECT id FROM outreach_strategy_stats
        WHERE scope_type = %s
          AND COALESCE(business_id, '') = COALESCE(%s, '')
          AND workstream_type = %s
          AND strategy_fingerprint = %s
        FOR UPDATE
        """,
        (scope_type, business_id, workstream_type, fingerprint),
    )
    existing = _dict(cursor.fetchone())
    if existing:
        cursor.execute(
            """
            UPDATE outreach_strategy_stats
            SET dimensions_json = %s, sent_count = %s, delivered_count = %s,
                reply_count = %s, positive_reply_count = %s, question_count = %s,
                hard_no_count = %s, unsubscribe_count = %s, complaint_count = %s,
                meeting_count = %s, converted_count = %s, sample_status = %s,
                confidence = %s, first_event_at = %s, last_event_at = %s,
                updated_at = NOW()
            WHERE id = %s
            """,
            (Json(values[0]), *values[1:], existing.get("id")),
        )
        stats_id = str(existing.get("id"))
    else:
        stats_id = str(uuid.uuid4())
        cursor.execute(
            """
            INSERT INTO outreach_strategy_stats (
                id, scope_type, business_id, workstream_type, strategy_fingerprint,
                dimensions_json, sent_count, delivered_count, reply_count,
                positive_reply_count, question_count, hard_no_count, unsubscribe_count,
                complaint_count, meeting_count, converted_count, sample_status,
                confidence, first_event_at, last_event_at, updated_at
            ) VALUES (
                %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s,
                %s, %s, %s, %s, %s, %s, %s, NOW()
            )
            """,
            (stats_id, scope_type, business_id, workstream_type, fingerprint, Json(values[0]), *values[1:]),
        )
    return {
        "id": stats_id,
        "sample_status": learning_sample_status(sample_count),
        "confidence": confidence,
        "sent_count": sent_count,
        "delivered_count": delivered_count,
        "positive_reply_count": positive_count,
    }


def record_sender_health_event(
    cursor: Any,
    *,
    sender_account_id: str,
    event_type: str,
    provider_code: str | None = None,
    campaign_id: str | None = None,
    touch_id: str | None = None,
    metrics: dict[str, Any] | None = None,
) -> dict[str, Any]:
    normalized_event = str(event_type or "provider_warning").strip().lower()
    severity = "critical" if normalized_event in {"blocked", "auth_invalid", "complaint"} else (
        "degraded" if normalized_event in {"bounce", "flood_wait"} else (
            "warning" if normalized_event in {"rate_limit", "delivery_failed", "provider_warning"} else "info"
        )
    )
    cursor.execute(
        """
        INSERT INTO outreach_sender_health_events (
            id, sender_account_id, event_type, severity, provider_code,
            campaign_id, touch_id, metrics_json, occurred_at, created_at
        ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, NOW(), NOW())
        """,
        (
            str(uuid.uuid4()), sender_account_id, normalized_event, severity,
            provider_code, campaign_id, touch_id, Json(metrics or {}),
        ),
    )
    cursor.execute(
        """
        SELECT
            (SELECT COUNT(*) FROM outreachsendqueue
             WHERE sender_account_id = %s AND sent_at > NOW() - INTERVAL '30 days'
               AND delivery_status IN ('sent', 'delivered')) AS sent_count,
            COUNT(*) FILTER (WHERE event_type = 'bounce') AS bounce_count,
            COUNT(*) FILTER (WHERE event_type = 'complaint') AS complaint_count,
            COUNT(*) FILTER (WHERE event_type = 'rate_limit') AS rate_limit_count,
            COALESCE(SUM((metrics_json->>'flood_wait_seconds')::integer)
                FILTER (WHERE event_type = 'flood_wait'), 0) AS flood_wait_seconds,
            BOOL_OR(event_type = 'blocked') AS blocked,
            BOOL_OR(event_type = 'auth_invalid') AS auth_invalid
        FROM outreach_sender_health_events health_event
        WHERE sender_account_id = %s
          AND occurred_at > GREATEST(
              NOW() - INTERVAL '30 days',
              COALESCE((
                  SELECT MAX(recovered.occurred_at)
                  FROM outreach_sender_health_events recovered
                  WHERE recovered.sender_account_id = %s
                    AND recovered.event_type = 'recovered'
              ), '-infinity'::timestamptz)
          )
        """,
        (sender_account_id, sender_account_id, sender_account_id),
    )
    health = sender_health(_dict(cursor.fetchone()))
    cursor.execute(
        """
        UPDATE outreach_sender_accounts
        SET health_status = %s, health_score = %s, health_reason = %s,
            health_metrics_json = %s,
            health_changed_at = CASE WHEN health_status <> %s THEN NOW() ELSE health_changed_at END,
            last_health_event_at = NOW(), updated_at = NOW()
        WHERE id = %s
        """,
        (
            health["status"], health["score"], ",".join(health["reasons"]) or None,
            Json(health["metrics"]), health["status"], sender_account_id,
        ),
    )
    return health


def record_touch_learning_event(
    cursor: Any,
    *,
    touch_id: str,
    outcome_type: str,
    payload: dict[str, Any] | None = None,
) -> str | None:
    cursor.execute(
        """
        SELECT t.*, c.scope_type, c.business_id, ws.workstream_type
        FROM outreach_campaign_touches t
        JOIN outreach_campaigns c ON c.id = t.campaign_id
        JOIN lead_workstreams ws ON ws.id = c.workstream_id
        WHERE t.id = %s
        """,
        (touch_id,),
    )
    touch = _dict(cursor.fetchone())
    if not touch:
        return None
    return record_learning_event(
        cursor,
        campaign={
            "id": touch.get("campaign_id"),
            "scope_type": touch.get("scope_type"),
            "business_id": touch.get("business_id"),
            "workstream_type": touch.get("workstream_type"),
        },
        touch=touch,
        outcome_type=outcome_type,
        payload=payload,
    )
