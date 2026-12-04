"""Reviewed configuration contract for Riderra acquisition automations.

The runtime remains the native ``outreach.continue`` workflow.  This module
only pins the business-specific scenario and safety boundaries into an Agent
Blueprint version; it is not a second scheduler or dispatcher.
"""
from __future__ import annotations

import hashlib
import json
from typing import Any

from services.riderra_template_authorization_service import BUSINESS_ID, DAILY_LIMIT, SENDER_ACCOUNT_ID

SCHEMA = "riderra_acquisition_v1"
SCENARIOS = {"supplier_by_city", "buyer_by_criteria"}
ROLES = {"supplier", "buyer"}
EXCLUDED_COMPANIES = ["Scandi Travel"]
EXCLUDED_DOMAINS = ["scandi.travel"]


def _digest(value: dict[str, Any]) -> str:
    payload = json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def normalize(raw: dict[str, Any], outreach_config: dict[str, Any], *, business_id: str) -> dict[str, Any]:
    """Return the exact, version-bound acquisition envelope reviewed at Start."""
    if business_id != BUSINESS_ID:
        raise ValueError("riderra_acquisition_business_mismatch")
    if not isinstance(raw, dict):
        raise ValueError("riderra_acquisition_required")
    scenario = str(raw.get("scenario") or "").strip()
    role = str(raw.get("relationship_role") or "").strip()
    expected_role = "supplier" if scenario == "supplier_by_city" else "buyer"
    if scenario not in SCENARIOS or role not in ROLES or role != expected_role:
        raise ValueError("riderra_acquisition_scenario_invalid")
    if outreach_config.get("mode") != "auto_send":
        raise ValueError("riderra_acquisition_auto_send_required")
    ordered_locations = [str(item.get("city") or "").strip() for item in outreach_config.get("queries") or []]
    if not ordered_locations or any(not item for item in ordered_locations):
        raise ValueError("riderra_acquisition_locations_required")
    if scenario == "supplier_by_city" and len(set(item.casefold() for item in ordered_locations)) != len(ordered_locations):
        raise ValueError("riderra_acquisition_city_order_must_be_unique")
    target = outreach_config.get("target_count")
    if type(target) is not int or target < 1:
        raise ValueError("riderra_acquisition_target_required")
    reviewed_message = raw.get("reviewed_message")
    if not isinstance(reviewed_message, dict):
        raise ValueError("riderra_acquisition_reviewed_message_required")
    message = {
        "recipient_first_rule": str(reviewed_message.get("recipient_first_rule") or "").strip(),
        "offer": str(reviewed_message.get("offer") or "").strip(),
        "coverage_claim": str(reviewed_message.get("coverage_claim") or "").strip(),
        "closing_question": str(reviewed_message.get("closing_question") or "").strip(),
    }
    if any(not value or len(value) > 2000 for value in message.values()):
        raise ValueError("riderra_acquisition_reviewed_message_invalid")
    result = {
        "schema": SCHEMA,
        "scenario": scenario,
        "relationship_role": role,
        "ordered_locations": ordered_locations,
        "total_target_count": target,
        "total_search_budget_cents": int(outreach_config.get("search_budget_cents") or 0),
        "daily_limit": DAILY_LIMIT,
        "sender_account_id": SENDER_ACCOUNT_ID,
        "notification_policy": "attention_only",
        "public_sources_only": True,
        "exclude_companies": list(EXCLUDED_COMPANIES),
        "exclude_company_domains": list(EXCLUDED_DOMAINS),
        "reviewed_message": message,
    }
    if scenario == "supplier_by_city":
        per_location = raw.get("target_per_location")
        if type(per_location) is not int or per_location < 1 or per_location > 1000:
            raise ValueError("riderra_acquisition_target_per_location_required")
        if target != per_location * len(ordered_locations):
            raise ValueError("riderra_acquisition_total_target_mismatch")
        result["target_per_location"] = per_location
        if int(outreach_config.get("max_search_calls") or 0) < len(ordered_locations):
            raise ValueError("riderra_acquisition_search_window_cannot_cover_locations")
    result["config_hash"] = _digest({"acquisition": result, "outreach_config": outreach_config})
    return result


def validate_persisted(raw: dict[str, Any], outreach_config: dict[str, Any], *, business_id: str) -> dict[str, Any]:
    """Reject edited runtime JSON: changes require a new reviewed version/grant."""
    normalized = normalize(raw, outreach_config, business_id=business_id)
    if normalized != raw:
        raise ValueError("riderra_acquisition_reviewed_config_required")
    return normalized


def carry_forward_state(previous: dict[str, Any] | None, *, run_id: str, step_id: str) -> dict[str, Any]:
    """Keep one automation-wide target/budget across repeated scheduled runs."""
    previous = dict(previous or {})
    state = {key: previous[key] for key in (
        "search_calls", "next_search_index", "search_attempt_serial", "search_results_total",
        "acquisition_city_cursor", "acquisition_city_round", "acquisition_city_lead_counts",
        "acquisition_workstream_locations", "acquisition_location_shortages", "attention_notification", "attention_delivery_receipts",
        "search_cost_receipts", "search_credits_charged", "check_credits_charged", "llm_calls",
        "draft_attempts", "ai_review_attempts", "lead_ids", "workstream_ids",
        "verified_contact_workstream_ids", "qualifications", "campaign_results",
        "duplicates", "invalid_sources", "exhausted_query_indices", "history",
    ) if key in previous}
    state.update(phase="search", started=True, agent_run_id=str(run_id), agent_step_id=str(step_id))
    return state


def supplier_location_progress(acquisition, state, qualified_ids, maximum_search_calls):
    """Only verified qualified contacts satisfy a city quota; bound each city window."""
    locations = acquisition.get("ordered_locations") or []
    counts = {str(index): 0 for index in range(len(locations))}
    bindings = state.get("acquisition_workstream_locations") or {}
    for workstream_id in set(str(value) for value in qualified_ids):
        location = str(bindings.get(workstream_id, ""))
        if location in counts:
            counts[location] += 1
    cursor = int(state.get("acquisition_city_cursor") or 0)
    round_number = int(state.get("acquisition_city_round") or 0)
    quota = int(acquisition["target_per_location"])
    window = max(1, int(maximum_search_calls) // max(1, len(locations)))
    shortages = dict(state.get("acquisition_location_shortages") or {})
    while cursor < len(locations) and (counts[str(cursor)] >= quota or round_number >= window):
        if counts[str(cursor)] < quota:
            shortages[str(cursor)] = {"reason": "location_search_window_exhausted", "qualified": counts[str(cursor)], "target": quota}
        cursor += 1
        round_number = 0
    return {"acquisition_city_cursor": cursor, "acquisition_city_round": round_number,
            "acquisition_city_lead_counts": counts, "acquisition_location_shortages": shortages}


def revoke_for_lifecycle(cursor, *, business_id, blueprint_id, user_id, operation):
    """A confirmed pause/stop may remove this process's permission, never grant it."""
    if business_id != BUSINESS_ID or operation not in {"pause", "stop"}:
        return None
    cursor.execute("SELECT * FROM users WHERE id=%s AND COALESCE(is_active,TRUE)=TRUE", (user_id,))
    actor = dict(cursor.fetchone() or {})
    from core.auth_helpers import verify_business_write_access
    if not actor or not verify_business_write_access(cursor, business_id, {**actor, "user_id": user_id})[0]:
        raise PermissionError("riderra_acquisition_lifecycle_access_denied")
    cursor.execute("""SELECT version.runtime_config_json FROM agent_blueprints blueprint
        JOIN agent_blueprint_versions version ON version.id=blueprint.metadata_json->>'active_version_id'
            AND version.blueprint_id=blueprint.id
        WHERE blueprint.id=%s AND blueprint.business_id=%s""", (blueprint_id, business_id))
    runtime = (cursor.fetchone() or {}).get("runtime_config_json") or {}
    if not runtime.get("riderra_acquisition"):
        return None
    validate_persisted(runtime["riderra_acquisition"], runtime.get("outreach_config") or {}, business_id=business_id)
    from services import outreach_ai_authorization as auth
    cursor.execute("""SELECT * FROM outreach_sender_account_events
        WHERE sender_account_id=%s AND event_type='permission_changed'
          AND payload_json->>'permission_kind'=%s
          AND payload_json->'rules'->'process'->>'type'='automation'
          AND payload_json->'rules'->'process'->>'id'=%s
        ORDER BY created_at DESC,id DESC LIMIT 1""", (SENDER_ACCOUNT_ID, auth.PERMISSION_KIND, blueprint_id))
    prior = dict(cursor.fetchone() or {})
    payload = prior.get("payload_json") or {}
    if payload.get("state") != "active":
        return None
    rules = auth.normalize_rules(payload.get("rules"))
    if not auth._lock(cursor, rules):
        raise auth.AuthorizationBusy("ai_rules_permission_busy")
    if str(auth._latest(cursor, rules).get("id") or "") != str(prior["id"]):
        raise auth.AuthorizationBusy("ai_rules_permission_changed")
    import uuid
    from psycopg2.extras import Json
    event = {"permission_kind": auth.PERMISSION_KIND, "state": "revoked", "rules": rules,
             "rules_hash": auth.digest(rules), "replaces_event_id": str(prior["id"]),
             "source": "confirmed_automation_lifecycle", "lifecycle_operation": operation}
    cursor.execute("""INSERT INTO outreach_sender_account_events
        (id,sender_account_id,event_type,actor_id,payload_json,created_at)
        VALUES(%s,%s,'permission_changed',%s,%s,clock_timestamp()) RETURNING id""",
        (str(uuid.uuid4()), SENDER_ACCOUNT_ID, user_id, Json(event)))
    return str(cursor.fetchone()["id"])


def price_claims_current(cursor, rules):
    """Keep reviewed prices valid only while a fresh 005 snapshot agrees exactly."""
    process = rules.get("process") or {}
    if process.get("type") != "automation":
        return True
    cursor.execute("SELECT runtime_config_json FROM agent_blueprint_versions WHERE id=%s AND blueprint_id=%s",
                   (process.get("revision"), process.get("id")))
    runtime = (cursor.fetchone() or {}).get("runtime_config_json") or {}
    marker = runtime.get("riderra_acquisition") or {}
    if not marker:
        return True
    validate_persisted(marker, runtime.get("outreach_config") or {}, business_id=rules["business_id"])
    if marker["relationship_role"] != "buyer":
        return True
    import re
    from datetime import datetime, timezone, timedelta
    from decimal import Decimal, InvalidOperation
    from services.riderra_template_authorization_service import load_pricebook_attestation, PRICEBOOK_ATTESTATION_KIND
    pointers = [re.fullmatch(r"Riderra price book 005 attestation ([0-9a-f-]{36}), row ([0-9]+), version ([0-9a-f]{64})",
                             str(claim.get("source") or "")) for claim in rules.get("allowed_claims") or []]
    pointers = [value for value in pointers if value]
    if len(pointers) != 1:
        return False
    original_id, row_number, version = pointers[0].groups()
    # The reviewed source is immutable historical evidence. Freshness is checked
    # against a new canonical snapshot below; do not expire an unchanged price daily.
    cursor.execute("""SELECT event.id,event.payload_json,event.created_at,
        COALESCE(actor.is_active,FALSE) AND COALESCE(actor.is_superadmin,FALSE) AS actor_authorized
        FROM outreach_sender_account_events event LEFT JOIN users actor ON actor.id=event.actor_id
        WHERE event.id=%s AND event.sender_account_id=%s AND event.event_type='provider_snapshot_verified'
          AND event.payload_json->>'snapshot_kind'=%s""",
        (original_id, SENDER_ACCOUNT_ID, PRICEBOOK_ATTESTATION_KIND))
    original_event = dict(cursor.fetchone() or {})
    original_payload = original_event.get("payload_json") or {}
    original = original_payload.get("attestation") or {}
    from services.riderra_template_authorization_service import _iso_timestamp
    try:
        _iso_timestamp(original.get("verified_at"), require_fresh=False)
    except (ValueError, TypeError):
        return False
    if (not original_event.get("actor_authorized") or not original_event.get("created_at")
            or original_payload.get("attestation_id") != str(original_event.get("id"))
            or not original_payload.get("evidence_reference") or original.get("source_version") != version):
        return False
    original_row = (original.get("rows") or {}).get(row_number)
    record = (original.get("row_records") or {}).get(row_number) or {}
    if not isinstance(original_row, list) or len(original_row) != 7 or not record.get("record_id"):
        return False
    if str(original_row[2]).strip().casefold() != str(rules.get("sold_destination") or "").strip().casefold():
        return False
    cursor.execute("""SELECT id FROM outreach_sender_account_events
        WHERE sender_account_id=%s AND event_type='provider_snapshot_verified'
          AND payload_json->>'snapshot_kind'=%s ORDER BY created_at DESC,id DESC LIMIT 1""",
        (SENDER_ACCOUNT_ID, PRICEBOOK_ATTESTATION_KIND))
    latest_id = (cursor.fetchone() or {}).get("id")
    current = load_pricebook_attestation(cursor, str(latest_id)) if latest_id else {}
    try:
        observed = datetime.fromisoformat(str(current.get("verified_at") or "").replace("Z", "+00:00"))
        age = datetime.now(timezone.utc) - observed
        if not observed.tzinfo or age > timedelta(hours=2) or age < -timedelta(minutes=5):
            return False
    except (ValueError, TypeError):
        return False
    matches = [key for key, value in (current.get("row_records") or {}).items()
               if value.get("record_id") == record["record_id"]]
    if len(matches) != 1:
        return False
    current_row = (current.get("rows") or {}).get(str(matches[0]))
    def canonical(row):
        if not isinstance(row, list) or len(row) != 7:
            return None
        try:
            amount = Decimal(re.sub(r"[^0-9.,-]", "", str(row[5])).replace(",", "."))
            if not amount.is_finite() or amount <= 0:
                return None
            return tuple(str(value).strip().casefold() for value in row[:5]) + (amount, str(row[6]).strip().upper())
        except (InvalidOperation, ValueError):
            return None
    normalized = canonical(original_row)
    return normalized is not None and normalized == canonical(current_row)


def qualification_scope(config, state, workstream_id):
    """Apply the sourced supplier city without changing the reviewed configuration."""
    acquisition = state.get("riderra_acquisition") or {}
    if acquisition.get("scenario") != "supplier_by_city":
        return config
    index = (state.get("acquisition_workstream_locations") or {}).get(str(workstream_id))
    locations = acquisition.get("ordered_locations") or []
    if str(index) not in {str(value) for value in range(len(locations))}:
        raise ValueError("supplier_qualification_city_binding_missing")
    city = locations[int(index)]
    return {**config, "sold_destination": "", "audience": "Passenger transport operators",
            "requirements": [*(config.get("requirements") or []),
                             "Provides passenger transport services in " + city]}


def excluded_company(*, name="", website="", email=""):
    """An explicit owner exclusion survives punctuation, aliases and renamed results."""
    import re
    from urllib.parse import urlsplit
    canonical = re.sub(r"[^a-z0-9]", "", str(name).casefold())
    if "scanditravel" in canonical:
        return True
    domains = [str(email).strip().casefold().rsplit("@", 1)[-1]] if "@" in str(email) else []
    if website:
        try:
            domains.append(str(urlsplit(str(website) if "://" in str(website) else "https://" + str(website)).hostname or "").casefold())
        except ValueError:
            pass
    return any(domain == excluded or domain.endswith("." + excluded) for domain in domains for excluded in EXCLUDED_DOMAINS)


def ensure_current_pricebook(cursor, *, acquisition, config, actor_id):
    """Refresh unchanged canonical prices hourly in the existing job owner, never SMTP."""
    validate_persisted(acquisition, config, business_id=BUSINESS_ID)
    if acquisition.get('relationship_role') != 'buyer':
        return False
    from datetime import datetime, timezone, timedelta
    from services.outreach_ai_authorization import _sender_and_actor
    if not _sender_and_actor(cursor, actor_id, require_ready=False):
        raise PermissionError('pricebook_refresh_actor_unavailable')
    from services.riderra_template_authorization_service import PRICEBOOK_ATTESTATION_KIND
    cursor.execute('SELECT pg_advisory_xact_lock(hashtext(%s))', ('riderra:acquisition:pricebook-refresh',))
    cursor.execute("""SELECT payload_json->'attestation'->>'verified_at' AS verified_at
        FROM outreach_sender_account_events WHERE sender_account_id=%s
        AND event_type='provider_snapshot_verified' AND payload_json->>'snapshot_kind'=%s
        ORDER BY created_at DESC,id DESC LIMIT 1""", (SENDER_ACCOUNT_ID, PRICEBOOK_ATTESTATION_KIND))
    observed = (cursor.fetchone() or {}).get('verified_at')
    try:
        age = datetime.now(timezone.utc) - datetime.fromisoformat(str(observed).replace('Z', '+00:00'))
        if -timedelta(minutes=5) <= age < timedelta(hours=1):
            return False
    except (TypeError, ValueError):
        pass
    from services.riderra_systematic_outreach_service import refresh_pricebook_attestation
    try:
        refresh_pricebook_attestation(cursor, actor_id=actor_id)
    except Exception:
        import sys
        raise RuntimeError('pricebook_refresh_unavailable') from sys.exception()
    return True
