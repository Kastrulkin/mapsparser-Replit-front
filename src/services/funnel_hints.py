"""Contextual offers backed by existing business data and supervised work."""

from datetime import datetime, timezone
import logging
from hashlib import sha256
import json
import os
import uuid
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from psycopg2.extras import Json

from services import first_listing_news, listing_plan_drafts, listing_publication
from services import dashboard_hint_preferences, first_listing_report, journey_pilot, listing_replies, review_followup, today_map_work


ENTITY = "funnel_work"
ACTIVE = ("ready", "in_progress", "waiting", "blocked")
TRANSITIONS = {
    "ready": ("in_progress", "cancelled"),
    "in_progress": ("waiting", "blocked", "completed", "cancelled"),
    "waiting": ("in_progress", "completed", "cancelled"),
    "blocked": ("in_progress", "cancelled"),
}

# A rule selects only records the client can include in this particular request.
# The first column identifies the records and the second captures their version.
RULES = {
    "setup_sources": (
        "progress", "onboarding", "Проверить источники карточки", ("businesses", "cards", "parsequeue"), """
        SELECT id, yandex_url AS revision FROM businesses b WHERE id=%s
          AND NULLIF(BTRIM(yandex_url),'') IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM cards c WHERE c.business_id=b.id AND c.is_latest IS TRUE)
          AND NOT EXISTS (SELECT 1 FROM parsequeue q WHERE q.business_id=b.id
                          AND q.status IN ('awaiting_registration_email','pending','processing','queued','running','captcha'))""",
    ),
    "review_first_results": (
        "progress", "first_result", "Разобрать результаты проверки карточки", ("cards",), """
        SELECT id, url AS revision FROM cards WHERE business_id=%s AND is_latest IS TRUE
          AND NULLIF(BTRIM(title),'') IS NOT NULL AND NULLIF(BTRIM(address),'') IS NOT NULL
          AND created_at >= CURRENT_TIMESTAMP - INTERVAL '30 days'
        ORDER BY created_at DESC, id LIMIT 1""",
    ),
    "review_replies": (
        "reviews", "first_assignment", "Подготовить ответы на отзывы", ("externalbusinessreviews",), """
        SELECT id, md5(COALESCE(text,'')) AS revision FROM externalbusinessreviews WHERE business_id=%s
          AND COALESCE(is_current,TRUE) AND NULLIF(BTRIM(COALESCE(response_text,'')),'') IS NULL
          AND source IN ('yandex','yandex_maps','yandex_business','2gis','2gis_maps','two_gis','google','google_business')
        ORDER BY COALESCE(published_at,created_at) DESC NULLS LAST, id LIMIT 10""",
    ),
    "prepare_publication": (
        "content", "first_assignment", "Подготовить публикацию к согласованию", ("social_posts",), """
        SELECT id, updated_at::text AS revision, platform,
               LEFT(COALESCE(NULLIF(BTRIM(platform_text),''), BTRIM(base_text)),600) AS preview
        FROM social_posts p WHERE business_id=%s AND status IN ('draft','needs_review') AND published_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM journey_actions a WHERE a.business_id=p.business_id
              AND a.entity_type='funnel_work' AND a.action_type='prepare_publication'
              AND a.payload_json->'listing_post' IS NOT NULL AND a.payload_json->'offer'->>'draft_id'=p.id::text
              AND a.status<>'cancelled')
          AND platform IN ('yandex_maps','two_gis','google_business','vk','telegram')
          AND COALESCE(NULLIF(BTRIM(platform_text),''),NULLIF(BTRIM(base_text),'')) IS NOT NULL
        ORDER BY updated_at DESC NULLS LAST, id LIMIT 1""",
    ),
    "prepare_content_plan": (
        "content", "regular_work", "Составить контент-план на две недели", ("usernews", "contentplans"), """
        SELECT n.id, md5(n.generated_text) AS revision FROM usernews n
        WHERE n.business_id=%s AND n.approved::text IN ('true','1')
          AND NULLIF(BTRIM(n.generated_text),'') IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM journey_actions a WHERE a.business_id=n.business_id
              AND a.entity_type='funnel_work' AND a.action_type='prepare_publication'
              AND a.payload_json->'listing_post' IS NOT NULL AND a.payload_json->'offer'->>'draft_id'=n.id::text)
          AND COALESCE(n.updated_at,n.created_at)>=CURRENT_TIMESTAMP-INTERVAL '60 days'
          AND NOT EXISTS (SELECT 1 FROM contentplans p WHERE p.business_id=n.business_id
                          AND p.plan_status<>'archived' AND p.period_end>=CURRENT_DATE)
        ORDER BY COALESCE(n.updated_at,n.created_at) DESC,n.id LIMIT 1""",
    ),
    "connect_publication_channels": (
        "content", "regular_work", "Подключить площадку из плана к публикации",
        ("contentplans", "social_posts", "externalbusinessaccounts"), """
        SELECT p.id, p.updated_at::text AS revision, sp.platform FROM contentplans p
        JOIN social_posts sp ON sp.content_plan_id=p.id AND sp.business_id=p.business_id
        WHERE p.business_id=%s AND p.plan_status<>'archived' AND p.period_end>=CURRENT_DATE
          AND sp.status IN ('approved','needs_manual_publish','needs_supervised_publish')
          AND sp.published_at IS NULL AND sp.approved_at IS NOT NULL
          AND sp.platform IN ('vk','google_business') AND sp.external_account_id IS NULL
          AND NOT EXISTS (SELECT 1 FROM externalbusinessaccounts a WHERE a.business_id=p.business_id
            AND (a.source=sp.platform OR (sp.platform='vk' AND a.source IN ('vk_group','vk_business')))
            AND a.is_active IS NOT FALSE)
        ORDER BY p.updated_at DESC, p.id, sp.platform LIMIT 1""",
    ),
    "video_ideas": (
        "content", "additional_services", "Предложить сценарий видео по публикациям", ("social_posts", "contentplans"), """
        SELECT s.id, s.updated_at::text AS revision FROM social_posts s
        WHERE s.business_id=%s AND s.status='published'
          AND s.published_at>=CURRENT_TIMESTAMP-INTERVAL '60 days'
          AND NULLIF(BTRIM(COALESCE(NULLIF(s.platform_text,''),s.base_text)),'') IS NOT NULL
          AND s.media_json='[]'::jsonb
          AND NOT EXISTS (SELECT 1 FROM social_posts v WHERE v.business_id=s.business_id
            AND v.status='published' AND v.published_at>=CURRENT_TIMESTAMP-INTERVAL '60 days'
            AND (v.media_json @> '[{"type":"video"}]'::jsonb OR v.media_json @> '[{"kind":"video"}]'::jsonb))
        ORDER BY s.published_at DESC,s.id LIMIT 3""",
    ),
    "partner_offers": (
        "partnerships", "additional_services", "Подготовить предложения партнёрам",
        ("lead_workstreams", "prospectingleads", "lead_relationship_states"), """
        SELECT w.id, w.updated_at::text AS revision FROM lead_workstreams w
        JOIN prospectingleads l ON l.id=w.lead_id
        LEFT JOIN lead_relationship_states r ON r.workstream_id=w.id
        WHERE w.client_business_id=%s AND w.workstream_type='client_partnership'
          AND (w.status IN ('qualified','shortlisted','prepared')
               OR w.status='in_progress' AND l.qualified_at IS NOT NULL)
          AND w.last_contact_at IS NULL AND COALESCE(r.do_not_call,FALSE)=FALSE
          AND NULLIF(BTRIM(COALESCE(l.disqualification_reason,'')),'') IS NULL
        ORDER BY w.updated_at DESC, w.id LIMIT 10""",
    ),
    "creator_offers": (
        "influencers", "additional_services", "Подготовить предложения авторам", ("creator_business_preferences",), """
        SELECT creator_profile_id AS id, updated_at::text AS revision FROM creator_business_preferences
        WHERE business_id=%s AND disposition='shortlisted'
        ORDER BY updated_at DESC, creator_profile_id LIMIT 10""",
    ),
    "finance_summary": (
        "finance", "first_result", "Подготовить финансовую сводку", ("finance_daily_summaries",), """
        SELECT id, version::text AS revision FROM finance_daily_summaries
        WHERE business_id=%s AND is_voided IS FALSE AND date>=CURRENT_DATE-30
        ORDER BY date DESC, id LIMIT 30""",
    ),
    "service_packages": (
        "average_ticket", "additional_services", "Подготовить сочетания услуг", ("userservices",), """
        SELECT id, md5(name || ':' || price::text) AS revision FROM userservices WHERE business_id=%s
          AND is_active IS DISTINCT FROM FALSE AND NULLIF(BTRIM(price::text),'') IS NOT NULL
        ORDER BY id LIMIT 20""",
    ),
    "review_monitoring": (
        "automation", "additional_services", "Настроить регулярную проверку отзывов",
        ("externalbusinessreviews", "businesscardautomationsettings"), """
        SELECT to_char(date_trunc('week',r.created_at),'YYYY-MM-DD') AS id, '' AS revision
        FROM externalbusinessreviews r WHERE r.business_id=%s AND r.created_at>=CURRENT_DATE-28
          AND r.is_current IS DISTINCT FROM FALSE
          AND NOT EXISTS (SELECT 1 FROM businesscardautomationsettings a
                          WHERE a.business_id=r.business_id AND a.review_sync_enabled IS TRUE)
        GROUP BY date_trunc('week',r.created_at) ORDER BY date_trunc('week',r.created_at) DESC LIMIT 4""",
    ),
    "plan_consultation": (
        "growth", "additional_services", "Подобрать тариф для регулярного ведения", ("subscriptions",), """
        SELECT a.id, s.tariff_id AS revision FROM subscriptions s
        JOIN journey_actions a ON a.business_id=s.business_id
        WHERE s.business_id=%s AND s.status='active'
          AND s.tariff_id IN ('starter_monthly','pro_monthly')
          AND a.status='completed' AND a.entity_type IN ('today_map_work','funnel_work')
          AND a.action_type<>'plan_consultation' AND a.completed_at>=CURRENT_DATE-60
        ORDER BY a.completed_at DESC, a.id LIMIT 2""",
    ),
}
SURFACES = {"today", *(rule[0] for rule in RULES.values())}
ONE_OFF = {"setup_sources", "review_first_results", "plan_consultation", "review_monitoring"}
CONTENT_FOLLOWUPS = {"prepare_content_plan", "connect_publication_channels", "video_ideas"}
MINIMUM = {"video_ideas": 3, "service_packages": 2, "review_monitoring": 2, "plan_consultation": 2}


class Conflict(ValueError):
    pass


def enabled():
    opted_in = os.getenv("LOCALOS_FUNNEL_HINTS_ENABLED", "").strip().lower() in {"1", "true"}
    pilot_id = os.getenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "").strip()
    return opted_in and (bool(pilot_id) or os.getenv("APP_ENV", "").strip().lower() != "production")


def allowed_scope(business_id):
    pilot_id = os.getenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "").strip()
    return bool(business_id and enabled() and (not pilot_id or pilot_id in ("*", business_id)))


def _report_enabled(business_id):
    return os.getenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "").strip() == "*" or journey_pilot.matches(business_id)


def _completed_work(cursor, business_id):
    cursor.execute("""SELECT EXISTS (
        SELECT 1 FROM journey_actions WHERE business_id=%s AND entity_type IN ('today_map_work','funnel_work')
        AND status='completed' AND completed_at IS NOT NULL AND action_type<>'plan_consultation'
    ) AS present""", (business_id,))
    return cursor.fetchone()["present"]


def candidate(cursor, business_id, kind, completed_work=None):
    _, stage, _, tables, query = RULES[kind]
    branch_replies = kind == "review_replies" and _report_enabled(business_id)
    listing = kind == "review_first_results" and _report_enabled(business_id)
    if listing:
        tables = (*tables, "externalbusinessreviews", "userservices", "initial_business_setups")
        query = first_listing_report.LISTING
    if branch_replies:
        # A report includes its drafts. Never ask again, including from a stale tab.
        return None
    if stage == "additional_services":
        completed = _completed_work(cursor, business_id) if completed_work is None else completed_work
        if not completed:
            return None
    cursor.execute("SELECT bool_and(to_regclass(name) IS NOT NULL) AS present FROM unnest(%s::text[]) AS names(name)", (list(tables),))
    if not cursor.fetchone()["present"]:
        return None
    cursor.execute(query, (business_id,))
    rows = [{**dict(row), "id": str(row["id"])} for row in cursor.fetchall()]
    if len(rows) < MINIMUM.get(kind, 1):
        return None
    # Review counts are live context, not part of the confirmed branch identity.
    remaining = rows[0].pop("remaining") if listing else None
    version = sha256(json.dumps([business_id, kind, rows], sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    offer = {"kind": kind, "stage": stage, "count": len(rows), "version": version}
    if listing:
        offer.update(branch=rows[0]["branch"], address=rows[0]["address"], platform="yandex_maps", remaining=remaining)
    if kind == "connect_publication_channels":
        offer.update(platform=rows[0]["platform"])
    if kind == "prepare_publication":
        offer.update(platform=rows[0]["platform"], preview=rows[0]["preview"])
    return offer, [row["id"] for row in rows]


def _kinds(surface):
    return [kind for kind, rule in RULES.items() if surface == "today" or surface == rule[0]]


def _orders(cursor, business_id, kinds):
    cursor.execute("""SELECT id::text, action_type, version AS revision, status, payload_json, completed_at
        FROM journey_actions WHERE business_id=%s AND entity_type=%s AND action_type=ANY(%s)
        ORDER BY updated_at DESC, id LIMIT 60""", (business_id, ENTITY, kinds))
    return [dict(row) for row in cursor.fetchall()]


def _branch_timezone(cursor, business_id, location):
    from services.business_input_settings import city_timezone, resolve

    # The location belongs to the already matched current card.
    cursor.execute("SELECT timezone, city FROM company_locations WHERE id=%s", (location,))
    branch = cursor.fetchone() or {}
    zone = (branch.get("timezone") or "").strip()
    if zone:
        try:
            return ZoneInfo(zone).key
        except (ValueError, ZoneInfoNotFoundError):
            pass
    settings = resolve(cursor, business_id)
    return settings.get("timezone") or city_timezone(branch.get("city")) or "UTC"


def overview(cursor, business_id, user, surface):
    user_id = user.get("user_id") or user.get("id")
    state = dashboard_hint_preferences.preferences(cursor, user_id)
    kinds = _kinds(surface)
    lookup = [*kinds, "review_first_results"] if surface == "reviews" and _report_enabled(business_id) else kinds
    existing = _orders(cursor, business_id, lookup)
    if surface == "progress" and _report_enabled(business_id):
        existing.extend(row for row in _orders(cursor, business_id, ["review_replies"])
                        if row["payload_json"]["offer"].get("publication"))
        existing.extend(row for row in _orders(cursor, business_id, ["prepare_publication"])
                        if row["payload_json"].get("listing_post"))
    live = {row["action_type"] for row in existing if row["status"] in ACTIVE}
    can_manage = bool(user.get("is_superadmin"))
    report_enabled = _report_enabled(business_id)
    orders = []
    first = None
    publication = None
    publication_location = None
    for row in existing:
        payload = row["payload_json"]
        if payload.get("listing_post"):
            if (not publication and row["status"] != "cancelled"
                    and (surface != "content" or row["status"] in ACTIVE)):
                publication = listing_publication.view(cursor, business_id, row)
                if publication:
                    publication_location = payload["location"]
            continue
        confirmed = row["status"] == "completed" and row["completed_at"] and payload.get("result")
        if row["status"] not in ACTIVE and not (row["status"] == "completed" and (surface != "today" or confirmed or payload.get("approved_replies"))):
            continue
        order = {key: row[key] for key in ("id", "status", "revision")}
        order["offer"] = payload["offer"]
        if payload.get("approved_replies"):
            order["approved_replies"] = payload["approved_replies"]
            if row["status"] in ACTIVE and payload["offer"].get("publication"):
                order["verified_count"] = len(listing_replies.verified_ids(cursor, business_id, row["id"], payload))
        if row["action_type"] == "review_first_results" and (report_enabled or payload.get("requires_report") or confirmed):
            order["requires_report"] = True
            if confirmed:
                confirmed = first_listing_report.current_service_summary(cursor, business_id, payload)
                order["result"] = {**confirmed, "confirmed_at": row["completed_at"].isoformat()}
                if confirmed.get("unanswered") and payload.get("result_proof") and report_enabled:
                    if payload.get("reply_batch") or not any(r["action_type"] == "review_replies" for r in existing):
                        order["replies"] = listing_replies.view(cursor, business_id, payload)
            elif can_manage and row["status"] in ("in_progress", "waiting"):
                order["preview"] = first_listing_report.preview(cursor, business_id, payload)
            if first is None and (confirmed or row["status"] in ACTIVE):
                first = row
        orders.append(order)
    response = {"offer": None, "orders": orders, "can_manage": can_manage}
    if publication:
        response["publication"] = publication
    if not state["enabled"]:
        response["enabled"] = False
    if report_enabled and surface in ("today", "progress", "reviews"):
        if "review_replies" not in live and (any(order["offer"].get("publication") for order in orders)
                or review_followup.scheduled(cursor, business_id)):
            followup = review_followup.current(cursor, business_id, include_scheduled=True)
            if followup:
                review_followup.personalize(followup, state)
                response["review_followup"] = followup
    reviews = response.get("review_followup") or {}
    if publication_location or reviews.get("checks") or reviews.get("next_run"):
        zone = _branch_timezone(cursor, business_id, publication_location or reviews["location"])
        if publication:
            publication["timezone"] = zone
        if reviews:
            reviews["timezone"] = zone
    if (surface in ("today", "progress") and first and first["status"] == "completed"
            and report_enabled and first["payload_json"].get("result_proof")):
        work = today_map_work.report_work(cursor, business_id, user, first["id"], state)
        if work["offers"] or work["orders"]:
            response["map_work"] = work
    elif surface in ("today", "progress") and report_enabled and not first:
        work = today_map_work.report_work(cursor, business_id, user, None, state)
        if work["offers"] or work["orders"]:
            response["map_work"] = work
    map_work = response.get("map_work", {})
    if any(order["status"] in ACTIVE for order in map_work.get("orders", [])):
        return response
    if publication and (publication["status"] in ACTIVE or publication.get("plan")):
        if map_work.get("offers"):
            map_work["offers"] = []
        return response
    # A verified recurring check may lead to one saved draft. Never sell an
    # unrelated upgrade or restart onboarding while reviews need attention.
    if response.get("review_followup"):
        if surface in ("today", "progress") and state["enabled"] and not live and not publication:
            news = first_listing_news.offer(cursor, business_id, response["review_followup"])
            if news:
                dismissal = state["dismissals"].get(news["version"], "")
                if dismissal != "hidden" and dismissal <= datetime.now(timezone.utc).isoformat():
                    response["offer"] = news
                    # Keep map history available without a competing recommendation.
                    if map_work.get("offers"):
                        map_work["offers"] = []
        return response
    if map_work.get("offers") or not state["enabled"] or any(
            order["offer"].get("publication") and order["status"] in ACTIVE for order in orders):
        return response
    finished = {row["action_type"] for row in existing if row["status"] == "completed"}
    if first:
        # The result is useful independently of the user's hint preference.
        if first["status"] in ACTIVE or surface != "today" or "review_replies" in live:
            return response
        batch = next((order["replies"] for order in orders if "replies" in order), None)
        if batch and (batch["state"] in ("pending","preparing") or batch["items"]):
            return response
    versions = {row["payload_json"]["offer"]["version"] for row in existing}
    now = datetime.now(timezone.utc).isoformat()
    completed_work = None
    for kind in kinds:
        if kind in CONTENT_FOLLOWUPS and live.intersection(CONTENT_FOLLOWUPS | {"prepare_publication"}):
            continue
        if kind == "plan_consultation" and live:
            continue
        if kind in live or kind in ONE_OFF and kind in finished:
            continue
        if RULES[kind][1] == "additional_services" and completed_work is None:
            completed_work = _completed_work(cursor, business_id)
        match = candidate(cursor, business_id, kind, completed_work)
        if not match:
            continue
        offer, _ = match
        dismissed = state["dismissals"].get(offer["version"], "")
        if offer["version"] not in versions and dismissed != "hidden" and dismissed <= now:
            return {**response, "offer": offer}
    return response


def _event(cursor, action_id, actor_id, command, before, after, revision):
    cursor.execute("""INSERT INTO journey_action_events
        (id,action_id,event_type,command,from_status,to_status,actor_id,idempotency_key,actor_type,surface)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
        (str(uuid.uuid4()), action_id, ENTITY, command, before, after, actor_id, f"funnel-work:{revision}",
         "system" if actor_id is None else "user", "system" if actor_id is None else "web"))


def change(cursor, business_id, user, surface, command):
    user_id = user.get("user_id") or user.get("id")
    kind, action = command.get("kind"), command.get("action")
    if kind == "listing_plan":
        if (surface not in ("today", "progress") or not _report_enabled(business_id)
                or not isinstance(command.get("id"), str)):
            raise ValueError("Откройте актуальный план новостей.")
        try:
            listing_publication.change_plan(cursor, business_id, user_id, command)
        except listing_plan_drafts.Changed:
            raise Conflict("План изменился. Проверьте актуальные тексты и даты.") from None
        return
    if action == "report_map_work" and surface in ("today", "progress") and _report_enabled(business_id):
        request = command.get("request")
        if not isinstance(request, dict) or request.get("business_id") != business_id:
            raise ValueError("Проверьте выбранный филиал.")
        report_id = command.get("report_id")
        if report_id is not None and (not isinstance(report_id, str) or not report_id):
            raise ValueError("Откройте актуальный разбор.")
        cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"{ENTITY}:{business_id}:review_replies",))
        if request.get("action") != "set_status":
            current = _orders(cursor, business_id, ["review_first_results", "review_replies"])
            if any(row["status"] in ACTIVE and row["action_type"] == "review_first_results" for row in current):
                raise Conflict("По карточке уже есть поручение.")
            if report_id is None and any(row["action_type"] == "review_first_results"
                                         and row["status"] == "completed" and row["payload_json"].get("result_proof")
                                         for row in current):
                raise Conflict("Откройте актуальный разбор.")
            if report_id is not None and not any(row["id"] == report_id and row["action_type"] == "review_first_results"
                       and row["status"] == "completed" and row["payload_json"].get("result_proof") for row in current):
                raise Conflict("Откройте актуальный разбор.")
        try:
            today_map_work.change(cursor, {"kind": "business", "id": business_id}, user, request, report_id=report_id, from_journal=True)
        except today_map_work.MapWorkConflict:
            raise Conflict("Данные изменились. Проверьте предложение ещё раз.")
        return
    if kind == "prepare_publication" and command.get("followup") is True:
        if (surface not in ("today", "progress") or not _report_enabled(business_id)
                or action not in ("later", "hide", "restore", "request_publication")):
            raise ValueError("Откройте актуальный черновик.")
        requesting = action == "request_publication"
        if requesting:
            cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"{ENTITY}:{business_id}:{kind}",))
            for order in _orders(cursor, business_id, [kind]):
                saved = order["payload_json"]
                if saved.get("listing_post") and saved["offer"]["version"] == command.get("version"):
                    if (command.get("confirmed") is True and command.get("text") == saved["offer"]["preview"]
                            and order["status"] != "cancelled"):
                        return
                    raise Conflict("Проверьте уже сохранённое поручение.")
                if order["status"] in ACTIVE:
                    raise Conflict("По этой публикации уже есть поручение.")
        state = dashboard_hint_preferences.preferences(cursor, user_id, lock=True)
        result = review_followup.current(cursor, business_id, include_scheduled=True, lock=requesting)
        news = first_listing_news.offer(cursor, business_id, result, lock=requesting)
        if not state["enabled"] or not news or news["version"] != command.get("version"):
            raise Conflict("Черновик или результаты проверки изменились.")
        if requesting:
            payload = listing_publication.approve(cursor, business_id, result, news, command)
            action_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{ENTITY}:{business_id}:{kind}:" + news["version"]))
            _accept(cursor, business_id, user_id, kind, action_id, payload, "Опубликовать согласованную новость на Яндекс Картах")
        elif action == "restore":
            dashboard_hint_preferences.restore_dismissed_offer(cursor, user_id, news["version"])
        else:
            dashboard_hint_preferences.dismiss_offers(cursor, user_id, [news["version"]], hide=action == "hide")
        return
    if kind == "review_monitoring" and command.get("followup") is True:
        if surface not in ("today", "progress", "reviews") or not _report_enabled(business_id):
            raise Conflict("Откройте актуальный результат публикации.")
        _monitor_reviews(cursor, business_id, user_id, command)
        return
    if kind == "review_replies" and action == "request_publication" and surface in ("today", "progress", "reviews"):
        if not _report_enabled(business_id):
            raise Conflict("Разбор недоступен.")
        cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"{ENTITY}:{business_id}:{kind}",))
        payload = listing_replies.publication(cursor, business_id, command, user_id)
        action_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{ENTITY}:{business_id}:{kind}:" + payload["offer"]["version"]))
        existing = _orders(cursor, business_id, [kind])
        if any(row["id"] == action_id for row in existing):
            return
        if any(row["status"] in ACTIVE for row in existing):
            raise Conflict("Уже есть поручение по ответам.")
        _accept(cursor, business_id, user_id, kind, action_id, payload, "Опубликовать согласованные ответы на Яндекс Картах")
        return
    if not isinstance(kind, str) or kind not in _kinds(surface):
        raise ValueError("Выберите поручение из этого раздела.")
    if action == "set_status":
        if not user.get("is_superadmin"):
            raise PermissionError("Статус меняет команда LocalOS.")
        _set_status(cursor, business_id, user_id, kind, command)
        return
    version = command.get("version")
    if action not in ("accept", "later", "hide", "restore") or not isinstance(version, str) or len(version) != 64:
        raise ValueError("Откройте актуальное предложение.")
    action_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{ENTITY}:{business_id}:{kind}:{version}"))
    if action == "accept":
        cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"{ENTITY}:{business_id}:{kind}",))
        cursor.execute("SELECT 1 FROM journey_actions WHERE id=%s", (action_id,))
        if cursor.fetchone():
            return
        existing = _orders(cursor, business_id, [kind])
        if any(row["status"] in ACTIVE or kind in ONE_OFF and row["status"] == "completed" for row in existing):
            raise Conflict("По этому шагу уже сохранено поручение.")
    if not dashboard_hint_preferences.preferences(cursor, user_id, lock=action == "accept")["enabled"]:
        raise Conflict("Подсказки отключены в профиле.")
    current = candidate(cursor, business_id, kind)
    if not current or current[0]["version"] != version:
        raise Conflict("Данные изменились. Откройте предложение ещё раз.")
    if action == "restore":
        dashboard_hint_preferences.restore_dismissed_offer(cursor, user_id, version)
        return
    if action != "accept":
        dashboard_hint_preferences.dismiss_offers(cursor, user_id, [version], hide=action == "hide")
        return
    offer, evidence_ids = current
    payload = {"offer": offer, "evidence_ids": evidence_ids}
    if kind == "review_first_results" and _report_enabled(business_id):
        payload["requires_report"] = True
    _accept(cursor, business_id, user_id, kind, action_id, payload, RULES[kind][2])


def _monitor_reviews(cursor, business, actor, command):
    action, version = command.get("action"), command.get("version")
    if action not in ("enable_monitoring", "later", "hide", "restore") or not isinstance(version, str) or len(version) != 64:
        raise ValueError("Проверьте условия регулярного ведения.")
    for kind in ("review_replies", "review_monitoring"):
        cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"{ENTITY}:{business}:{kind}",))
    action_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{ENTITY}:{business}:review_monitoring:{version}"))
    if action == "enable_monitoring":
        cursor.execute("SELECT 1 FROM journey_actions WHERE business_id=%s AND id=%s", (business, action_id))
        if cursor.fetchone():
            return
    preferences = dashboard_hint_preferences.preferences(cursor, actor, lock=True)
    if not preferences["enabled"]:
        raise Conflict("Подсказки отключены в профиле.")
    cursor.execute("""SELECT 1 FROM journey_actions WHERE business_id=%s AND entity_type=%s
        AND action_type='review_replies' AND status IN ('ready','in_progress','waiting','blocked')""",
        (business, ENTITY))
    if cursor.fetchone():
        raise Conflict("Дождитесь проверки текущего поручения.")
    result = review_followup.current(cursor, business, lock=True)
    if not result or result.get("monitoring") != "available" or version != result["version"]:
        raise Conflict("Отзывы или настройки изменились. Проверьте результат заново.")
    if action == "restore":
        dashboard_hint_preferences.restore_dismissed_offer(cursor, actor, version)
        return
    if action != "enable_monitoring":
        dashboard_hint_preferences.dismiss_offers(cursor, actor, [version], hide=action == "hide")
        return
    review_followup.personalize(result, preferences)
    if result.get("monitoring") != "available" or command.get("confirmed") is not True:
        raise Conflict("Сначала подтвердите условия регулярного ведения.")
    review_followup.enable(cursor, business, actor, result)
    offer = dict(kind="review_monitoring", stage="additional_services", count=result["confirmed"],
                 version=version, branch=result["branch"], address=result["address"], platform="yandex_maps",
                 listing_url=result["url"], sync_already_enabled=result["sync"],
                 drafts_already_enabled=result["drafts"], estimated_credits=result["estimated_credits"])
    payload = dict(offer=offer, evidence_ids=[result["latest"]], review_order=result["latest"])
    _accept(cursor, business, actor, "review_monitoring", action_id, payload, RULES["review_monitoring"][2])
    _record_step(cursor, action_id, None, "enable_monitoring", "ready", "completed", 1, {})


def _accept(cursor, business_id, user_id, kind, action_id, payload, title):
    cursor.execute("""INSERT INTO journey_actions
        (id,business_id,user_id,flow_type,entity_type,entity_id,action_type,status,title,
         cta_label,cta_target_json,payload_json,dedupe_key)
        VALUES (%s,%s,%s,'work_journal',%s,%s,%s,'ready',%s,%s,%s,%s,%s)""",
        (action_id, business_id, user_id, ENTITY, business_id, kind, title, "Открыть поручение",
         Json({"screen": "today"}), Json(payload),
         f"{ENTITY}:{business_id}:{kind}"))
    _event(cursor, action_id, user_id, "accept", None, "ready", 1)
    if payload.get("requires_report"):
        _complete_listing(cursor, business_id, action_id, payload, 1)


def _complete_listing(cursor, business_id, action_id, payload, revision):
    # The caller owns a newly inserted or locked ready request. No provider writes.
    preview = first_listing_report.preview(cursor, business_id, payload)
    if not preview:
        return False
    evidence = {"result": {**preview["report"], "automatic": True}, "result_proof": preview["proof"]}
    batch = listing_replies.ready_batch(cursor, business_id, {**payload, **evidence})
    if batch:
        evidence["reply_batch"] = batch
    _record_step(cursor, action_id, None, "start_report", "ready", "in_progress", revision, {})
    _record_step(cursor, action_id, None, "complete_report", "in_progress", "completed", revision + 1, evidence)
    return True


def reconcile_listing_reports(cursor):
    """Retry accepted reports after parsing. Skip staff-owned, blocked and cancelled work."""
    if not enabled():
        return 0
    scope = os.getenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "").strip()
    # Rotate across pending branches so a few incomplete listings cannot stall the rest.
    cursor.execute("""SELECT id, business_id, payload_json, version FROM journey_actions
        WHERE entity_type=%s AND flow_type='work_journal' AND action_type='review_first_results'
          AND status='ready' AND completed_at IS NULL
          AND (%s OR business_id=%s)
          AND payload_json->'offer'->>'kind'='review_first_results'
          AND payload_json->'offer'->>'version' IS NOT NULL
          AND EXISTS (SELECT 1 FROM journey_action_events e WHERE e.action_id=journey_actions.id
                      AND e.command='accept' AND e.to_status='ready' AND e.event_type=journey_actions.entity_type
                      AND e.actor_id=journey_actions.user_id)
        ORDER BY random() LIMIT 12 FOR UPDATE SKIP LOCKED""", (ENTITY, scope in ("", "*"), scope))
    pending = cursor.fetchall()
    completed = 0
    for row in pending:
        business_id = row["business_id"]
        if not allowed_scope(business_id) or not _report_enabled(business_id):
            continue
        if _complete_listing(cursor, business_id, row["id"], row["payload_json"], row["version"]):
            completed += 1
    cursor.execute("""SELECT id::text AS id,business_id,payload_json,status,version FROM journey_actions
        WHERE entity_type=%s AND flow_type='work_journal' AND action_type='review_replies'
          AND status IN ('ready','in_progress','waiting') AND completed_at IS NULL
          AND payload_json->'offer'->>'publication'='true' AND payload_json->'approved_replies' IS NOT NULL
          AND (%s OR business_id=%s) ORDER BY random() LIMIT 12 FOR UPDATE SKIP LOCKED""",
        (ENTITY, scope in ("", "*"), scope))
    for row in cursor.fetchall():
        business_id = row["business_id"]
        if (_report_enabled(business_id) and listing_replies.published(cursor, business_id, row["id"], row["payload_json"])):
            _record_step(cursor, row["id"], None, "verify_published", row["status"], "completed", row["version"], {})
    today_map_work.reconcile_map_work(cursor, scope)
    cursor.execute("""SELECT id::text AS id,business_id,user_id,payload_json,status,version FROM journey_actions
        WHERE entity_type=%s AND flow_type='work_journal' AND action_type='prepare_publication'
          AND status IN ('ready','in_progress','waiting') AND completed_at IS NULL
          AND payload_json->'listing_post' IS NOT NULL
          AND (%s OR business_id=%s) ORDER BY random() LIMIT 12 FOR UPDATE SKIP LOCKED""",
        (ENTITY, scope in ("", "*"), scope))
    for row in cursor.fetchall():
        if not _report_enabled(row["business_id"]):
            continue
        cursor.execute("SAVEPOINT listing_news_proof")
        try:
            evidence = listing_publication.verify(cursor, row)
            if evidence:
                _record_step(cursor, row["id"], None, "verify_published", row["status"], "completed", row["version"], evidence)
        except Exception:
            cursor.execute("ROLLBACK TO SAVEPOINT listing_news_proof")
            logging.getLogger(__name__).exception("Cannot reconcile the listing news request")
        finally:
            cursor.execute("RELEASE SAVEPOINT listing_news_proof")
    first_listing_news.prepare_due(cursor, scope)
    return completed


def _set_status(cursor, business_id, user_id, kind, command):
    try:
        action_id = str(uuid.UUID(str(command.get("id"))))
    except ValueError:
        raise ValueError("Выберите поручение.") from None
    cursor.execute("""SELECT status, version, payload_json FROM journey_actions WHERE id=%s AND business_id=%s
        AND entity_type=%s AND action_type=%s FOR UPDATE""", (action_id, business_id, ENTITY, kind))
    row = cursor.fetchone()
    status = command.get("status")
    if (not row or row["version"] != command.get("revision") or not isinstance(status, str)
            or status not in TRANSITIONS.get(row["status"], ())):
        raise Conflict("Статус поручения изменился. Обновите список.")
    evidence = {}
    if status == "completed" and row["payload_json"].get("listing_post"):
        raise Conflict("Дождитесь подтверждения публикации при проверке Яндекс Карт.")
    if status == "completed" and row["payload_json"].get("approved_replies"):
        if not listing_replies.published(cursor, business_id, action_id, row["payload_json"]):
            raise Conflict("Пока не видим согласованные ответы на Яндекс Картах. Обновите отзывы после публикации.")
    if (status == "completed" and kind == "review_first_results"
            and (row["payload_json"].get("requires_report") or _report_enabled(business_id))):
        preview = first_listing_report.preview(cursor, business_id, row["payload_json"])
        if not preview or command.get("proof") != preview["proof"]:
            raise Conflict("Разбор изменился или данные ещё не готовы. Проверьте результат заново.")
        evidence = {"result": preview["report"], "result_proof": preview["proof"]}
    _record_step(cursor, action_id, user_id, "confirm_report" if evidence else "set_status",
                 row["status"], status, row["version"], evidence)


def _record_step(cursor, action_id, actor_id, command, before, status, revision, evidence):
    cursor.execute("""UPDATE journey_actions SET status=%s, version=version+1, updated_at=NOW(),
        payload_json=payload_json || %s::jsonb,
        completed_at=CASE WHEN %s='completed' THEN NOW() ELSE NULL END
        WHERE id=%s AND status=%s AND version=%s""",
        (status, Json(evidence), status, action_id, before, revision))
    if cursor.rowcount != 1:
        raise Conflict("Статус поручения изменился. Обновите список.")
    _event(cursor, action_id, actor_id, command, before, status, revision + 1)
