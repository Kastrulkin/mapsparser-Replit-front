"""Evidence-backed Today offers and a manual LocalOS work queue for map listings."""

import hashlib
import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit

from core.parsing_runtime_config import REGISTRATION_YANDEX_SOURCE
from services import first_listing_report, service_price_plan, service_seo
from services.admin_map_connections import pending_yandex_access, verified_yandex_connection, yandex_cabinet_access_date
from services.business_permissions import actor_roles, require_permission, roles_allow
from services.card_growth_service import _latest_sources
from services.dashboard_hint_preferences import dismiss_offers, preferences, schema_available, set_preferences
from services.map_card_initial_audit import entity_key, linked_map_providers, public_url


CREATE_KINDS = {"create_2gis": "2gis", "create_yandex": "yandex", "create_google": "google"}
ACCESS_KINDS = {"access_yandex": "yandex", "access_2gis": "2gis", "access_google": "google"}
KINDS = {**CREATE_KINDS, **ACCESS_KINDS, "update_yandex_services": "yandex"}
TITLES = {
    "access_yandex": "Доступ к Яндекс Картам",
    "access_2gis": "Доступ к 2ГИС",
    "access_google": "Доступ к Google Картам",
    "create_2gis": "Добавление филиала в 2ГИС",
    "create_yandex": "Добавление филиала на Яндекс Карты",
    "create_google": "Добавление филиала на Google Карты",
    "update_yandex_services": "Обновление услуг на Яндекс Картах",
}
ENTITY = "today_map_work"
TRANSITIONS = {
    "ready": {"in_progress", "blocked", "cancelled"},
    "blocked": {"in_progress", "cancelled"},
    "in_progress": {"waiting", "blocked", "completed", "cancelled"},
    "waiting": {"blocked", "in_progress", "completed", "cancelled"},
}


class MapWorkConflict(ValueError):
    pass


def pilot_configured():
    return os.getenv("LOCALOS_MAP_WORK_PILOT") == "1" and bool(
        os.getenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "").strip() or os.getenv("LOCALOS_MAP_WORK_PILOT_EMAIL", "").strip()
    )


def pilot_business_id(cursor=None):
    if os.getenv("LOCALOS_MAP_WORK_PILOT") != "1":
        return ""
    configured_id = os.getenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "").strip()
    if configured_id:
        return configured_id
    email = os.getenv("LOCALOS_MAP_WORK_PILOT_EMAIL", "").strip().lower()
    if not email or cursor is None:
        return ""
    cursor.execute("""SELECT b.id FROM businesses b JOIN users u ON u.id=b.owner_id
        WHERE LOWER(u.email)=%s AND u.is_verified IS TRUE AND b.is_active IS NOT FALSE
          AND EXISTS (SELECT 1 FROM parsequeue q WHERE q.business_id=b.id AND q.user_id=u.id AND q.source=%s)
        LIMIT 2""", (email, REGISTRATION_YANDEX_SOURCE))
    rows = cursor.fetchall()
    return str(rows[0]["id"]) if len(rows) == 1 else ""


def enabled_for_scope(scope, cursor=None):
    if scope.get("kind") != "business":
        return False
    business_id = pilot_business_id(cursor)
    return bool(business_id and scope.get("kind") == "business" and scope.get("id") == business_id)


def _version(data):
    return hashlib.sha256(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


def _edit_fields(change):
    # Changing an explanation or a Wordstat snapshot alone must not reopen a completed order.
    return {key: value for key, value in change.items() if key not in ('reason', 'search_query', 'ai_edit')}


def _access(cursor, offer):
    url, business = offer["listing_url"], offer["business_id"]
    date = yandex_cabinet_access_date(url) or verified_yandex_connection(cursor, business, url)
    if date:
        offer["access_verified_at"] = date
    else:
        pending = pending_yandex_access(cursor, business, url)
        if pending:
            offer["pending_access"] = pending


def _offer_version(offer):
    if 'changes' in offer:
        offer = dict(offer, changes=[_edit_fields(edit) for edit in offer['changes']])
    return _version(offer)


def _service_content(offer):
    return _offer_version({key: value for key, value in offer.items()
                           if key not in ("access_verified_at", "pending_access", "version")})


def _hint_key(offer):
    # An access change invalidates consent previews, but does not cancel a user's snooze.
    return _service_content(offer) if offer["kind"] == "update_yandex_services" else offer["version"]


def _dismissal(state, offer):
    dismissed = state["dismissals"]
    return dismissed.get(_hint_key(offer)) or dismissed.get(offer["version"], "")


def _listing_url(provider, value):
    try:
        url = public_url(provider, value) if isinstance(value, str) else ""
        if provider == "google" and url:
            parsed = urlsplit(url)
            query = parse_qs(parsed.query)
            if parsed.hostname in {"goo.gl", "maps.app.goo.gl"} or not (
                parsed.path.startswith("/maps/place/") and parsed.path.rstrip("/") != "/maps/place"
                or any(query.get(key) for key in ("cid", "query_place_id"))
            ):
                return ""
        return url
    except ValueError:
        return ""


def _map_record(provider, links, parsed):
    return _listing_url(provider, (links.get(provider) or {}).get("url")) or _listing_url(provider, (parsed.get(provider) or {}).get("url"))


def _branch_formats(business):
    return ", ".join(dict.fromkeys(value.strip() for value in (business["city"], business["address"]) if value and value.strip()))


def candidates(cursor, business_id, *, only_listings=False):
    cursor.execute("""SELECT name, city, address, business_type, phone, website, working_hours, yandex_url, updated_at
        FROM businesses WHERE id=%s AND is_active IS DISTINCT FROM FALSE""", (business_id,))
    business = cursor.fetchone()
    if not business:
        return []
    branch = {"business_id": business_id, "business_name": business["name"], "address": _branch_formats(business)}
    links, parsed = _latest_sources(cursor, business_id)
    result = []
    if all(business[key] and business[key].strip() for key in ("name", "city", "address", "business_type", "phone")):
        known = set(links) | set(parsed) | linked_map_providers(cursor, business_id)
        if business["yandex_url"] and business["yandex_url"].strip():
            known.add("yandex")
        cursor.execute("""SELECT action_type FROM journey_actions
            WHERE business_id=%s AND entity_type=%s AND status='completed'
              AND action_type=ANY(%s) AND NULLIF(payload_json->>'result_url','') IS NOT NULL""",
            (business_id, ENTITY, list(CREATE_KINDS)))
        known.update(CREATE_KINDS[row["action_type"]] for row in cursor.fetchall())
        cursor.execute("""SELECT DISTINCT ON (a.payload_json->>'provider')
                a.id::text, a.payload_json->>'provider' AS provider, a.payload_json->>'status' AS status,
                a.payload_json->>'method' AS method
            FROM agent_artifacts a JOIN agent_runs r ON r.id=a.run_id
            WHERE r.business_id=%s AND a.artifact_type='map_card_initial_audit'
              AND a.payload_json->>'provider'=ANY(%s) AND a.created_at>=now()-interval '30 days'
              AND a.created_at>=COALESCE(%s, '-infinity'::timestamptz)
            ORDER BY a.payload_json->>'provider', a.created_at DESC, a.id DESC""",
            (business_id, list(set(CREATE_KINDS.values()) - known), business["updated_at"]))
        confirmed = {row["provider"]: row["id"] for row in cursor.fetchall()
                     if row["status"] == "not_created" and row["method"] == "owner_confirmation"}
        fields = {key: business[key].strip() for key in ("name", "city", "address", "business_type", "phone", "website", "working_hours") if business[key] and business[key].strip()}
        result.extend({**branch, "kind": kind, "fields": fields, "evidence_id": confirmed[provider]}
                      for kind, provider in CREATE_KINDS.items() if provider in confirmed)
    yandex_url = _map_record("yandex", links, parsed) or _listing_url("yandex", business["yandex_url"])
    if yandex_url and not only_listings:
        welcome = _welcome_services(cursor, business_id, yandex_url)
        if welcome is not None:
            return [dict(entry, version=_offer_version(entry)) for entry in welcome + result]
        cursor.execute("""SELECT id, name, COALESCE(description,'') AS before, btrim(optimized_description) AS after, external_id
            FROM userservices WHERE business_id=%s AND is_active IS DISTINCT FROM FALSE
              AND source IN ('yandex_maps','yandex_business') AND NULLIF(btrim(external_id),'') IS NOT NULL
              AND NULLIF(btrim(optimized_description),'') IS NOT NULL
              AND btrim(optimized_description) IS DISTINCT FROM btrim(COALESCE(description,''))
            ORDER BY id""", (business_id,))
        saved = [dict(item) for item in cursor.fetchall()]
        reviewed = service_seo.review_catalog([dict(original=item['name'], description=item['before'],
                                                     proposed_description=item['after']) for item in saved])
        changes = [dict(item, reason=edit['reason']) for item, edit in zip(saved, reviewed)
                   if edit.get('reason') and edit['proposed_description'] == item['after']]
        if changes:
            offer = {**branch, "kind": "update_yandex_services", "listing_url": yandex_url, "changes": changes}
            _access(cursor, offer)
            result.append(offer)
    return [{**entry, "version": _offer_version(entry)} for entry in result]


def _access_candidates(cursor, business_id):
    """Use the admin report's decision and a verified URL, never present a missing link as missing access."""
    from services.admin_map_connections import build_report, _listing_id
    cursor.execute("""SELECT to_regclass('externalbusinessaccounts') IS NOT NULL AND
        to_regclass('businessmaplinks') IS NOT NULL AS supported""")
    if not cursor.fetchone()["supported"]:
        return []
    cursor.execute("""SELECT b.id, b.name, b.city, b.address, b.yandex_url, to_jsonb(b)->>'entity_group' AS entity_group,
            NULL AS network_name FROM businesses b WHERE id=%s AND is_active IS NOT FALSE""", (business_id,))
    business = cursor.fetchone()
    if not business or not business["address"] or not business["name"] or business["entity_group"] == "demo":
        return []
    report = build_report(cursor, [business])[0]["maps"]
    links, parsed = _latest_sources(cursor, business_id)
    result = []
    for kind, provider in ACCESS_KINDS.items():
        if report[provider].get("next_action") != "request_access":
            continue
        url = _map_record(provider, links, parsed) or (
            _listing_url(provider, business["yandex_url"]) if provider == "yandex" else "")
        if not url or not _listing_id(provider, url):
            continue
        offer = dict(kind=kind, business_id=business_id, business_name=business["name"],
                     address=_branch_formats(business), listing_url=url)
        result.append(dict(offer, version=_offer_version(offer)))
    return result


def direct_candidates(cursor, business_id):
    """Welcome and established branches use the same verified links and creation evidence."""
    cursor.execute("""SELECT to_regclass('businessmaplinks') IS NOT NULL
        AND to_regclass('agent_runs') IS NOT NULL AND to_regclass('agent_artifacts') IS NOT NULL AS supported""")
    if not cursor.fetchone()["supported"]:
        return []
    return candidates(cursor, business_id)


def _welcome_services(cursor, business_id, url):
    from services.registration_map_onboarding import service_changes
    cursor.execute("""SELECT to_regclass('initial_business_setups') IS NOT NULL
                   AND to_regclass('company_locations') IS NOT NULL AS present""")
    if not cursor.fetchone()["present"]:
        return None
    cursor.execute("""SELECT s.data->'services' items, s.data->>'seo_dirty' dirty,
               s.data->'price_review' answers, c.id source_card, c.company_location_id::text location,
               s.data->>'registration_check_id' check_id, c.title, c.address, c.url,
               s.data->>'seo_prepared' prepared, s.data->'service_ai'->>'state' seo_state
        FROM initial_business_setups s JOIN cards c ON c.business_id=s.business_id
            AND c.is_latest IS TRUE AND c.overview::jsonb->>'registration_check_id'=s.data->>'registration_check_id'
        WHERE s.business_id=%s AND NOT s.provisional AND s.data->>'registration_details_enabled'='true'
          AND s.data->>'saved' IS DISTINCT FROM 'true'
          AND c.overview::jsonb->'registration_details'->>'status' IN ('ready','partial')
        LIMIT 2""", (business_id,))
    rows = cursor.fetchall()
    if not rows:
        return None
    if len(rows) != 1 or not rows[0]["url"] or entity_key("yandex", rows[0]["url"]) != entity_key("yandex", url):
        return []
    row = rows[0]
    if row["seo_state"] in ("queued", "pending") or (row["prepared"] != "true" and row["seo_state"] != "ready"):
        return []
    items, changes = service_changes(row, business_id, url)
    if row["dirty"] == "true" or not row["title"] or not row["address"] or len(items) != len(row["items"] or []):
        return []
    plan = service_price_plan.build(items, changes, business_id, row["answers"])
    if not changes and not plan:
        return []
    offer = dict(business_id=business_id, business_name=row["title"], address=row["address"],
                 kind="update_yandex_services", listing_url=url, registration_id=row["check_id"],
                 changes=[dict(id=item["key"], name=item["original"], before=item.get("description") or "",
                               proposed=item.get("proposed") or item["original"],
                               after=item.get("proposed_description") or "", reason=item["reason"],
                               search_query=item.get("search_query"), ai_edit=item.get("ai_edit")) for item in changes])
    if plan:
        if plan.get('blocked'):
            offer.update(price_plan=dict(blocked=True), changes=[])
        else:
            offer.update(price_plan=plan['summary'], changes=plan['rows'],
                         source_card=str(row['source_card']), location=row['location'])
    _access(cursor, offer)
    return [offer]


def _matches_scope(scope, business_id):
    if scope.get("kind") == "business":
        return business_id == scope.get("id")
    if scope.get("kind") == "network":
        return business_id in (scope.get("business_ids") or [])
    return False


def _user_id(user):
    return str(user.get("user_id") or user.get("id") or "")


def _public_order(row):
    data = row["payload_json"]
    return {"id": str(row["id"]), "status": row["status"], "revision": row["version"],
            "result_url": data.get("result_url"), "verified_at": (data.get("result_proof") or {}).get("observed_at"),
            "confirmation": data.get("confirmation"), "next_step": data.get("next_step"), "offer": data["offer"]}


def overview(cursor, scope, user):
    state = preferences(cursor, _user_id(user))
    ids = [scope["id"]] if scope["kind"] == "business" else scope.get("business_ids") or []
    allowed = [bid for bid in ids if roles_allow(actor_roles(cursor, bid, user), "business.settings.write")]
    operator = bool(user.get("is_superadmin"))
    orders = []
    if allowed:
        cursor.execute("""SELECT id, status, version, payload_json FROM journey_actions
            WHERE business_id=ANY(%s) AND entity_type=%s AND status <> 'superseded'
            ORDER BY updated_at DESC LIMIT 50""", (allowed, ENTITY))
        orders = [_public_order(row) for row in cursor.fetchall()]
    offers = []
    if state["enabled"] and state["maps_enabled"]:
        now = datetime.now(timezone.utc).isoformat()
        visible_kinds = set()
        ordered_versions = {order["offer"]["version"] for order in orders}
        ordered_versions.update(_hint_key(order["offer"]) for order in orders if order["status"] == "completed")
        pending_kinds = {(order["offer"]["business_id"], order["offer"]["kind"]) for order in orders if order["status"] in TRANSITIONS}
        for business_id in allowed:
            for offer in candidates(cursor, business_id):
                dismissal = _dismissal(state, offer)
                if (offer["kind"] not in visible_kinds and offer["version"] not in ordered_versions and (business_id, offer["kind"]) not in pending_kinds
                        and _hint_key(offer) not in ordered_versions and dismissal != "hidden" and dismissal <= now):
                    offers.append(offer)
                    visible_kinds.add(offer["kind"])
            if visible_kinds == KINDS.keys():
                break
    return {"offers": offers, "orders": orders, "can_manage": operator}


def _report_candidates(cursor, business_id, report_id, *, starting=False):
    cursor.execute("""SELECT id::text, payload_json FROM journey_actions
        WHERE business_id=%s AND entity_type='funnel_work' AND flow_type='work_journal'
          AND action_type='review_first_results' AND status='completed' AND completed_at IS NOT NULL
          AND payload_json->>'result_proof' IS NOT NULL
        ORDER BY completed_at DESC, id DESC LIMIT 1""", (business_id,))
    row = cursor.fetchone()
    if not row or row["id"] != report_id:
        return []
    payload = row["payload_json"]
    latest = first_listing_report.preview(cursor, business_id, payload, include_edits=True)
    if not latest:
        return []
    branch = latest["report"]
    if any(branch[key] != payload["result"][key] for key in ("title", "address")):
        return []
    url = _listing_url("yandex", latest["listing_url"])
    if not url:
        return []
    results = []
    # The same registration catalog retains its snooze across the first report.
    welcome = _welcome_services(cursor, business_id, url) if not starting else None
    if welcome is not None:
        results.extend(dict(item, version=_offer_version(item)) for item in welcome)
    elif latest["edits"]:
        offer = dict(business_id=business_id, business_name=branch["title"], address=branch["address"],
                     kind="update_yandex_services", listing_url=url, report_id=report_id,
                     changes=[dict(item, id=_version([i, _edit_fields(item)])) for i, item in enumerate(latest["edits"])])
        _access(cursor, offer)
        results.append(dict(offer, version=_offer_version(offer)))
    cursor.execute("""SELECT to_regclass('agent_runs') IS NOT NULL AND
        to_regclass('agent_artifacts') IS NOT NULL AS audits""")
    if not cursor.fetchone()["audits"]:
        return results
    if latest["edits"] is not None:
        cursor.execute("""SELECT 1 FROM agent_artifacts a JOIN agent_runs r ON r.id=a.run_id
            WHERE r.business_id=%s AND a.artifact_type='map_card_initial_audit'
              AND a.created_at>=now()-interval '30 days' AND a.payload_json->>'status'='not_created' LIMIT 1""",
            (business_id,))
        if not cursor.fetchone():
            return results
    for entry in candidates(cursor, business_id, only_listings=latest["edits"] is not None):
        if entry["kind"] == "update_yandex_services":
            if entity_key("yandex", entry["listing_url"]) == entity_key("yandex", url):
                results.insert(0, entry)
        elif (entry["kind"] != "create_yandex" and entry["business_name"] == branch["title"]
              and entry["address"] == branch["address"]):
            results.append(entry)
    return results


def report_work(cursor, business_id, user, report_id, state):
    """Same work queue and approvals in Chat and Today, limited to the confirmed branch."""
    cursor.execute("""SELECT id, status, version, payload_json FROM journey_actions
        WHERE business_id=%s AND entity_type=%s AND status <> 'superseded'
        ORDER BY updated_at DESC LIMIT 50""", (business_id, ENTITY))
    orders = [_public_order(row) for row in cursor.fetchall()]
    result = dict(offers=[], orders=orders, can_manage=bool(user.get("is_superadmin")))
    if not state["enabled"] or not state["maps_enabled"]:
        return result
    active = {o["offer"]["kind"] for o in orders if o["status"] in TRANSITIONS}
    now = datetime.now(timezone.utc).isoformat()
    ordered = {order["offer"]["version"] for order in orders}
    completed_keys = {_hint_key(order["offer"]) for order in orders if order["status"] == "completed"}
    available = (_report_candidates(cursor, business_id, report_id) if report_id
                 else direct_candidates(cursor, business_id))
    for offer in sorted(available, key=lambda item: item["kind"] != "update_yandex_services"):
        if offer["kind"] in active:
            continue
        if _hint_key(offer) in completed_keys:
            continue
        version = offer["version"]
        dismissal = _dismissal(state, offer)
        if version not in ordered and dismissal != "hidden" and dismissal <= now:
            result["offers"].append(offer)
            if offer["kind"] == "update_yandex_services":
                break
    if not result["offers"] and not active:
        for offer in _access_candidates(cursor, business_id):
            if offer["kind"] == "access_yandex" and (pending_yandex_access(cursor, business_id, offer["listing_url"])
                    or any(item["kind"] == "update_yandex_services" for item in available)):
                continue
            version = offer["version"]
            dismissed = state["dismissals"].get(version, "")
            if version not in ordered and dismissed != "hidden" and dismissed <= now:
                result["offers"].append(offer)
                break
    return result


def _event(cursor, action_id, user_id, command, before, after, revision):
    cursor.execute("""INSERT INTO journey_action_events
        (id,action_id,event_type,command,from_status,to_status,actor_id,idempotency_key)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
        (str(uuid.uuid4()), action_id, "map_work", command, before, after, user_id, f"map-work:{revision}"))


def change(cursor, scope, user, command, *, report_id=None, from_journal=False):
    business_id = command.get("business_id")
    if not isinstance(business_id, str):
        raise ValueError("Укажите филиал и действие.")
    if not _matches_scope(scope, business_id):
        raise PermissionError("Филиал недоступен.")
    require_permission(cursor, business_id, user, "business.settings.write")
    action = command.get("action")
    user_id = _user_id(user)
    if action == "set_status":
        kind = command.get("kind")
        if not isinstance(kind, str) or kind not in KINDS:
            raise ValueError("Укажите площадку.")
        if not user.get("is_superadmin"):
            raise PermissionError("Статус меняет команда LocalOS.")
        return _update_order(cursor, business_id, kind, user_id, command)
    if action not in ("accept", "later", "hide"):
        raise ValueError("Действие недоступно.")
    batch = command.get("offers", [command])
    allowed_kinds = CREATE_KINDS if "offers" in command else KINDS
    if not isinstance(batch, list) or not 1 <= len(batch) <= len(allowed_kinds):
        raise ValueError("Выберите площадки из предложения.")
    requested = {}
    for item in batch:
        kind = item.get("kind") if isinstance(item, dict) else None
        version = item.get("version") if isinstance(item, dict) else None
        if not isinstance(kind, str) or kind not in allowed_kinds or kind in requested:
            raise ValueError("Выберите площадки из предложения.")
        if not isinstance(version, str) or len(version) != 64:
            raise ValueError("Откройте актуальное предложение.")
        requested[kind] = version

    action_ids = {}
    if action == "accept":
        for kind, version in sorted(requested.items()):
            cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"today-map-work:{business_id}:{kind}",))
            action_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"today-map-work:{business_id}:{kind}:{version}"))
            cursor.execute("SELECT status FROM journey_actions WHERE id=%s", (action_id,))
            if not cursor.fetchone():
                action_ids[kind] = action_id
        requested = {kind: version for kind, version in requested.items() if kind in action_ids}
        if not requested:
            return

    if "update_yandex_services" in requested and action == "accept":
        cursor.execute("SELECT to_regclass('initial_business_setups') IS NOT NULL AS present")
        if cursor.fetchone()["present"]:
            cursor.execute("SELECT 1 FROM initial_business_setups WHERE business_id=%s FOR SHARE", (business_id,))
    if report_id or from_journal:
        state = preferences(cursor, user_id, lock=action == "accept")
        available = report_work(cursor, business_id, user, report_id, state)["offers"]
    else:
        available = candidates(cursor, business_id)
    offers = {item["kind"]: item for item in available}
    if any(offers.get(kind, {}).get("version") != version for kind, version in requested.items()):
        raise MapWorkConflict("Данные изменились. Обновите «Сегодня» и проверьте предложение снова.")
    if action != "accept":
        dismiss_offers(cursor, user_id, (_hint_key(offers[kind]) for kind in requested), hide=action == "hide")
        return
    if "update_yandex_services" in requested:
        plan = offers["update_yandex_services"].get("price_plan") or {}
        if plan.get("pending") or plan.get("blocked") or plan.get("changed") == 0:
            raise MapWorkConflict("Сначала проверьте решения по прайсу.")
    cursor.execute("""SELECT 1 FROM journey_actions WHERE business_id=%s AND entity_type=%s
        AND action_type=ANY(%s) AND status IN ('ready','blocked','waiting','in_progress') LIMIT 1""",
        (business_id, ENTITY, list(requested)))
    if cursor.fetchone():
        raise MapWorkConflict("Поручение для этой площадки уже в работе.")
    for kind, action_id in action_ids.items():
        from services.listing_replies import confirmation_choice
        consent = {}
        if kind in ("update_yandex_services", "access_yandex") and not offers[kind].get("access_verified_at") and not offers[kind].get("pending_access"):
            consent["confirmation"] = confirmation_choice(command)
        cursor.execute("""INSERT INTO journey_actions
            (id,business_id,user_id,flow_type,entity_type,entity_id,action_type,status,title,cta_label,cta_target_json,payload_json,dedupe_key)
            VALUES (%s,%s,%s,'work_journal',%s,%s,%s,'ready',%s,'Открыть поручение',%s::jsonb,%s::jsonb,%s)""",
            (action_id, business_id, user_id, ENTITY, business_id, kind, TITLES[kind],
             json.dumps({"screen": "today"}), json.dumps({"offer": offers[kind], **consent}, ensure_ascii=False), f"map-work:{business_id}:{kind}"))
        _event(cursor, action_id, user_id, "accept", None, "ready", 1)


def _catalog_matches(products, changes, *, full_price=False):
    from services.registration_map_onboarding import service_items
    entries = []
    for group in service_items(products):
        if not isinstance(group, dict):
            continue
        children = group.get("items")
        entries.extend(item for item in (children if isinstance(children, list) else [group])
                       if isinstance(item, dict))

    if full_price:
        return service_price_plan.matches(entries, changes)

    def normalized(value):
        return " ".join((value or "").split()) if isinstance(value, str) else ""

    for change in changes:
        title = normalized(change.get("proposed") or change.get("name"))
        matches = [entry for entry in entries
                   if title and normalized(entry.get("name") or entry.get("title")) == title]
        if change.get("external_id"):
            matches = [item for item in matches
                       if str(item.get("external_id") or item.get("id") or "") == change["external_id"]]
        if len(matches) != 1 or normalized(matches[0].get("description")) != normalized(change.get("after")):
            return False
        if not normalized(change.get("after")) and change.get("before") and "description" not in matches[0]:
            return False
        entries.remove(matches[0])
    return bool(changes)


def _map_proof(cursor, business_id, offer, url, since):
    """A team check alone cannot prove an external write. Read a later snapshot."""
    kind = offer["kind"]
    provider = KINDS[kind]
    if not since or not url or offer.get("business_id") != business_id:
        return None
    if kind in ACCESS_KINDS:
        from services.admin_map_connections import _listing_id, ACCOUNT_PROVIDERS, GOOGLE_LOCATION
        if entity_key(provider, url) != entity_key(provider, offer["listing_url"]):
            return None
        identity = _listing_id(provider, url)
        if not identity:
            return None
        if provider == "yandex":
            checked = yandex_cabinet_access_date(url)
            if checked and checked >= str(since)[:10]:
                return {"cabinet": identity, "observed_at": checked}
        cursor.execute("""SELECT external_id, last_sync_at FROM externalbusinessaccounts
            WHERE business_id=%s AND source=ANY(%s) AND is_active IS TRUE
              AND NULLIF(btrim(auth_data_encrypted),'') IS NOT NULL AND NULLIF(btrim(last_error),'') IS NULL
              AND last_sync_at > %s""",
            (business_id, [key for key, value in ACCOUNT_PROVIDERS.items() if value == provider], since))
        accounts = cursor.fetchall()
        if len(accounts) != 1:
            return None
        account = accounts[0]
        external_id = (account["external_id"] or "").strip()
        if provider == "google":
            # A Business Profile location id and a public Maps place id are distinct.
            if not GOOGLE_LOCATION.fullmatch(external_id):
                return None
            cursor.execute("""SELECT a.payload_json->>'url' AS url
                FROM agent_artifacts a JOIN agent_runs r ON r.id=a.run_id
                WHERE r.business_id=%s AND a.artifact_type='map_card_initial_audit' AND a.created_at > %s
                  AND a.payload_json->>'provider'='google' AND a.payload_json->>'method'='google_api'
                  AND a.payload_json->>'status'='completed' AND a.payload_json->>'identity'=%s
                ORDER BY a.created_at DESC LIMIT 1""", (business_id, since, external_id))
            audit = cursor.fetchone()
            if not audit or not _listing_url(provider, audit["url"]) or _listing_id(provider, audit["url"]) != identity:
                return None
        elif external_id != identity:
            return None
        return {"connection": external_id, "observed_at": account["last_sync_at"].isoformat()}
    if kind == "update_yandex_services":
        if entity_key(provider, url) != entity_key(provider, offer["listing_url"]):
            return None
        cursor.execute("""SELECT id::text, url, products, created_at, to_jsonb(cards)->>'company_location_id' location FROM cards
            WHERE business_id=%s AND is_latest IS TRUE AND created_at > %s
              AND NULLIF(btrim(title),'') IS NOT NULL AND NULLIF(btrim(address),'') IS NOT NULL
            ORDER BY created_at DESC LIMIT 2""", (business_id, since))
        cards = cursor.fetchall()
        if len(cards) != 1:
            return None
        row = cards[0]
        if (not _listing_url(provider, row["url"]) or entity_key(provider, row["url"]) != entity_key(provider, url)
                or (offer.get("location") and row["location"] != offer["location"])
                or (offer.get("price_plan") and (offer["price_plan"]["total"] != len(offer["changes"])
                                               or row["id"] == offer.get("source_card")))
                or not _catalog_matches(row["products"], offer.get("changes", []), full_price=bool(offer.get("price_plan")))):
            return None
        observed = row["created_at"]
        # Legacy cards store UTC without an offset. Browsers interpret bare dates in the viewer’s timezone.
        if observed.tzinfo is None:
            observed = observed.replace(tzinfo=timezone.utc)
        return {"card": row["id"], "observed_at": observed.isoformat()}
    cursor.execute("""SELECT a.id::text, a.created_at, a.payload_json->>'url' AS url
        FROM agent_artifacts a JOIN agent_runs r ON r.id=a.run_id
        WHERE r.business_id=%s AND a.artifact_type='map_card_initial_audit' AND a.created_at > %s
          AND a.payload_json->>'provider'=%s AND a.payload_json->>'status'='completed'
        ORDER BY a.created_at DESC LIMIT 1""", (business_id, since, provider))
    row = cursor.fetchone()
    if (row and _listing_url(provider, row["url"])
            and entity_key(provider, row["url"]) == entity_key(provider, url)):
        return {"audit": row["id"], "observed_at": row["created_at"].isoformat()}
    return None


def reconcile_map_work(cursor, scope):
    """Only submitted work with a known destination can finish in the background."""
    cursor.execute("""SELECT id::text, business_id, payload_json, version, status FROM journey_actions
        WHERE entity_type='today_map_work' AND status IN ('waiting','in_progress')
          AND action_type=ANY(%s) AND payload_json->>'verify_after' IS NOT NULL
          AND (payload_json->'offer'->>'listing_url' IS NOT NULL OR payload_json->>'submitted_url' IS NOT NULL)
          AND (%s OR business_id=%s) ORDER BY random() LIMIT 12 FOR UPDATE SKIP LOCKED""",
        (list(KINDS), scope in ("*", ""), scope))
    for row in cursor.fetchall():
        data = row["payload_json"]
        if data["offer"].get("price_plan") and row["status"] != "waiting":
            continue
        url = data.get("submitted_url") or data["offer"].get("listing_url")
        proof = _map_proof(cursor, row["business_id"], data["offer"], url, data["verify_after"])
        if not proof:
            continue
        data.update(result_url=url, result_proof=proof)
        cursor.execute("""UPDATE journey_actions SET status='completed', version=version+1,
            completed_at=NOW(), updated_at=NOW(), payload_json=%s::jsonb WHERE id=%s""",
            (json.dumps(data, ensure_ascii=False), row["id"]))
        cursor.execute("""INSERT INTO journey_action_events
            (id,action_id,event_type,command,from_status,to_status,actor_type,surface,idempotency_key)
            VALUES (%s,%s,'map_work','verify_map',%s,'completed','system','system',%s)""",
            (str(uuid.uuid4()), row["id"], row["status"], f"map-work:{row['version']+1}"))


def _consent_matches(current, approved):
    if current["version"] == approved["version"]:
        return True
    # Gaining access after consent does not change which service texts were approved.
    if current["kind"] != "update_yandex_services" or not current.get("access_verified_at"):
        return False
    return _service_content(current) == _service_content(approved)


def _update_order(cursor, business_id, kind, user_id, command):
    try:
        identifier = str(uuid.UUID(str(command.get("id"))))
    except ValueError:
        raise ValueError("Откройте актуальное поручение.") from None
    cursor.execute("""SELECT id,status,version,payload_json,updated_at FROM journey_actions
        WHERE id=%s AND business_id=%s AND entity_type=%s AND action_type=%s FOR UPDATE""", (identifier, business_id, ENTITY, kind))
    row = cursor.fetchone()
    if not row or row["version"] != command.get("revision"):
        raise MapWorkConflict("Поручение изменилось. Обновите список.")
    status = command.get("status")
    if not isinstance(status, str) or status not in TRANSITIONS.get(row["status"], ()):
        raise MapWorkConflict("Переход к этому статусу сейчас недоступен.")
    data = {key: value for key, value in row["payload_json"].items() if key != "next_step"}
    if status == "in_progress":
        # After submission, an approved creation request may already have a listing
        # when the owner confirms it. Starting a new request still uses fresh evidence.
        needs_review = row["status"] in {"ready", "blocked"} and (kind not in CREATE_KINDS or not data.get("started"))
        if needs_review:
            report_id = data["offer"].get("report_id")
            if kind in ACCESS_KINDS:
                current = _access_candidates(cursor, business_id)
            elif data["offer"].get("price_plan"):
                current = [dict(item, version=_offer_version(item)) for item in
                           _welcome_services(cursor, business_id, data["offer"]["listing_url"]) or []]
            elif report_id:
                current = _report_candidates(cursor, business_id, report_id, starting=True)
            else:
                current = candidates(cursor, business_id)
            if not any(offer["kind"] == kind and _consent_matches(offer, data["offer"]) for offer in current):
                raise MapWorkConflict("Подтверждённые данные изменились. Отмените устаревшее поручение и запросите новое согласие.")
        data["started"] = True
        data.setdefault("verify_after", datetime.now(timezone.utc).isoformat())
    if status == "waiting" and data["offer"].get("price_plan"):
        # Only observations made after submission may close this price list.
        data["verify_after"] = datetime.now(timezone.utc).isoformat()
    if status == "waiting" and kind in CREATE_KINDS and command.get("result_url"):
        url = _listing_url(KINDS[kind], command["result_url"])
        if not url:
            raise ValueError("Укажите ссылку на карточку этой площадки.")
        data["submitted_url"] = url
    if status == "blocked":
        step = command.get("next_step")
        if not isinstance(step, str) or not 1 <= len(step.strip()) <= 300:
            raise ValueError("Опишите, что нужно сделать владельцу.")
        data["next_step"] = step.strip()
    if status == "completed":
        if data["offer"].get("price_plan") and row["status"] != "waiting":
            raise MapWorkConflict("Перед сверкой переведите прайс на проверку площадки.")
        url = _listing_url(KINDS[kind], command.get("result_url"))
        if not url or command.get("verified") is not True:
            raise ValueError("Укажите ссылку и подтвердите проверку результата на карте.")
        if kind == "update_yandex_services" and entity_key("yandex", url) != entity_key("yandex", data["offer"]["listing_url"]):
            raise ValueError("Укажите ссылку на карточку из поручения.")
        if data.get("submitted_url") and entity_key(KINDS[kind], url) != entity_key(KINDS[kind], data["submitted_url"]):
            raise ValueError("Укажите ссылку на карточку из поручения.")
        proof = _map_proof(cursor, business_id, data["offer"], url, data.get("verify_after") or row["updated_at"])
        if not proof:
            raise MapWorkConflict("Нет свежего подтверждения с карты. Обновите данные площадки и повторите проверку.")
        data.update(result_url=url, result_proof=proof)
    revision = row["version"] + 1
    cursor.execute("""UPDATE journey_actions SET status=%s,version=%s,payload_json=%s::jsonb,updated_at=NOW(),
        completed_at=CASE WHEN %s='completed' THEN NOW() ELSE NULL END WHERE id=%s""",
        (status, revision, json.dumps(data, ensure_ascii=False), status, identifier))
    _event(cursor, identifier, user_id, "set_status", row["status"], status, revision)
