"""Evidence-backed Today offers and a manual LocalOS work queue for map listings."""

import hashlib
import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit

from core.parsing_runtime_config import REGISTRATION_YANDEX_SOURCE
from services import first_listing_report, service_seo
from services.admin_map_connections import yandex_cabinet_access_date
from services.business_permissions import actor_roles, require_permission, roles_allow
from services.card_growth_service import _latest_sources
from services.dashboard_hint_preferences import dismiss_offers, preferences, schema_available, set_preferences
from services.map_card_initial_audit import entity_key, linked_map_providers, public_url


CREATE_KINDS = {"create_2gis": "2gis", "create_yandex": "yandex", "create_google": "google"}
KINDS = {**CREATE_KINDS, "update_yandex_services": "yandex"}
TITLES = {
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


def _offer_version(offer):
    if 'changes' in offer:
        offer = dict(offer, changes=[_edit_fields(edit) for edit in offer['changes']])
    return _version(offer)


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
            checked_at = yandex_cabinet_access_date(yandex_url)
            if checked_at:
                offer["access_verified_at"] = checked_at
            result.append(offer)
    return [{**entry, "version": _offer_version(entry)} for entry in result]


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
            "result_url": data.get("result_url"), "next_step": data.get("next_step"), "offer": data["offer"]}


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
        pending_kinds = {(order["offer"]["business_id"], order["offer"]["kind"]) for order in orders if order["status"] in TRANSITIONS}
        for business_id in allowed:
            for offer in candidates(cursor, business_id):
                dismissal = state["dismissals"].get(offer["version"], "")
                if (offer["kind"] not in visible_kinds and offer["version"] not in ordered_versions and (business_id, offer["kind"]) not in pending_kinds
                        and dismissal != "hidden" and dismissal <= now):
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
    if not starting and branch["unanswered"]:
        return []
    url = _listing_url("yandex", latest["listing_url"])
    if not url:
        return []
    results = []
    if latest["edits"]:
        offer = dict(business_id=business_id, business_name=branch["title"], address=branch["address"],
                     kind="update_yandex_services", listing_url=url, report_id=report_id,
                     changes=[dict(item, id=_version([i, _edit_fields(item)])) for i, item in enumerate(latest["edits"])])
        access = yandex_cabinet_access_date(url)
        if access:
            offer["access_verified_at"] = access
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
    if not state["enabled"] or not state["maps_enabled"] or any(o["status"] in TRANSITIONS for o in orders):
        return result
    now = datetime.now(timezone.utc).isoformat()
    ordered = {order["offer"]["version"] for order in orders}
    for offer in _report_candidates(cursor, business_id, report_id):
        version = offer["version"]
        dismissal = state["dismissals"].get(version, "")
        if version not in ordered and dismissal != "hidden" and dismissal <= now:
            result["offers"].append(offer)
            if offer["kind"] == "update_yandex_services":
                break
    return result


def _event(cursor, action_id, user_id, command, before, after, revision):
    cursor.execute("""INSERT INTO journey_action_events
        (id,action_id,event_type,command,from_status,to_status,actor_id,idempotency_key)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
        (str(uuid.uuid4()), action_id, "map_work", command, before, after, user_id, f"map-work:{revision}"))


def change(cursor, scope, user, command, *, report_id=None):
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

    if report_id:
        state = preferences(cursor, user_id, lock=action == "accept")
        available = report_work(cursor, business_id, user, report_id, state)["offers"]
    else:
        available = candidates(cursor, business_id)
    offers = {item["kind"]: item for item in available}
    if any(offers.get(kind, {}).get("version") != version for kind, version in requested.items()):
        raise MapWorkConflict("Данные изменились. Обновите «Сегодня» и проверьте предложение снова.")
    if action != "accept":
        dismiss_offers(cursor, user_id, requested.values(), hide=action == "hide")
        return
    cursor.execute("""SELECT 1 FROM journey_actions WHERE business_id=%s AND entity_type=%s
        AND action_type=ANY(%s) AND status IN ('ready','blocked','waiting','in_progress') LIMIT 1""",
        (business_id, ENTITY, list(requested)))
    if cursor.fetchone():
        raise MapWorkConflict("Поручение для этой площадки уже в работе.")
    for kind, action_id in action_ids.items():
        cursor.execute("""INSERT INTO journey_actions
            (id,business_id,user_id,flow_type,entity_type,entity_id,action_type,status,title,cta_label,cta_target_json,payload_json,dedupe_key)
            VALUES (%s,%s,%s,'work_journal',%s,%s,%s,'ready',%s,'Открыть поручение',%s::jsonb,%s::jsonb,%s)""",
            (action_id, business_id, user_id, ENTITY, business_id, kind, TITLES[kind],
             json.dumps({"screen": "today"}), json.dumps({"offer": offers[kind]}, ensure_ascii=False), f"map-work:{business_id}:{kind}"))
        _event(cursor, action_id, user_id, "accept", None, "ready", 1)


def _update_order(cursor, business_id, kind, user_id, command):
    try:
        identifier = str(uuid.UUID(str(command.get("id"))))
    except ValueError:
        raise ValueError("Откройте актуальное поручение.") from None
    cursor.execute("""SELECT id,status,version,payload_json FROM journey_actions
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
            current = (_report_candidates(cursor, business_id, report_id, starting=True)
                       if report_id else candidates(cursor, business_id))
            if not any(offer["kind"] == kind and offer["version"] == data["offer"]["version"] for offer in current):
                raise MapWorkConflict("Подтверждённые данные изменились. Отмените устаревшее поручение и запросите новое согласие.")
        data["started"] = True
    if status == "blocked":
        step = command.get("next_step")
        if not isinstance(step, str) or not 1 <= len(step.strip()) <= 300:
            raise ValueError("Опишите, что нужно сделать владельцу.")
        data["next_step"] = step.strip()
    if status == "completed":
        url = _listing_url(KINDS[kind], command.get("result_url"))
        if not url or command.get("verified") is not True:
            raise ValueError("Укажите ссылку и подтвердите проверку результата на карте.")
        if kind == "update_yandex_services" and entity_key("yandex", url) != entity_key("yandex", data["offer"]["listing_url"]):
            raise ValueError("Укажите ссылку на карточку из поручения.")
        data = {**data, "result_url": url}
    revision = row["version"] + 1
    cursor.execute("""UPDATE journey_actions SET status=%s,version=%s,payload_json=%s::jsonb,updated_at=NOW(),
        completed_at=CASE WHEN %s='completed' THEN NOW() ELSE NULL END WHERE id=%s""",
        (status, revision, json.dumps(data, ensure_ascii=False), status, identifier))
    _event(cursor, identifier, user_id, "set_status", row["status"], status, revision)
