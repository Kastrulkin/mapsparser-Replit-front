"""One supervised news request. Read parser snapshots, never send or queue a post."""
from datetime import datetime, timedelta, timezone
import json
import uuid

from psycopg2.extras import Json

from services import content_rules, first_listing_news, first_listing_report, listing_plan_drafts, listing_replies
from services.admin_map_connections import _listing_id, _saved_provider


def _matches(raw, text, approved_at=None):
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except ValueError:
            return False
    if not isinstance(raw, list):
        return False
    expected = " ".join(text.split())
    for item in raw:
        if not isinstance(item, dict) or item.get("is_published") is False:
            continue
        if item.get("status") and item["status"] not in ("published", "active", "public"):
            continue
        published = item.get("published_at") or item.get("date")
        if approved_at and isinstance(published, str) and published[:4].isdigit():
            try:
                seen, approved = datetime.fromisoformat(published), datetime.fromisoformat(approved_at)
            except ValueError:
                continue
            if (seen.tzinfo and seen < approved) or (not seen.tzinfo and seen.date() < approved.date()):
                continue
        body = item.get("text") or item.get("description") or item.get("content")
        if not isinstance(body, str) or not body.strip():
            continue
        title = item.get("title") or ""
        if expected in (" ".join(body.split()), " ".join(f"{title} {body}".split())):
            return True
    return False


def approve(cursor, business, result, news, command):
    text = command.get("text")
    if command.get("confirmed") is not True or "access" not in news:
        raise ValueError("Проверьте филиал и подтвердите публикацию.")
    if not isinstance(text, str) or "\x00" in text or not 1 <= len(text.strip()) <= 3000:
        raise ValueError("Проверьте текст новости. Можно отправить от 1 до 3000 символов.")
    text = text.strip()
    offer = dict(news, listing_url=result["url"], preview=text)
    if not news["access"] and not news.get("pending_access"):
        offer["confirmation"] = listing_replies.confirmation_choice(command)
    cursor.execute("""SELECT news, clock_timestamp() AS approved_at FROM cards
        WHERE business_id=%s AND id=%s AND is_latest IS TRUE""", (business, result["card"]))
    card = cursor.fetchone()
    if not card or _matches(card["news"], text):
        raise ValueError("Такая новость уже есть на картах. Проверьте текст.")
    if news["matched"] is not None:
        cursor.execute("""UPDATE usernews SET generated_text=%s, approved=1, updated_at=NOW(),
            edited_before_approve=(original_generated_text IS DISTINCT FROM %s)
            WHERE business_id=%s AND id=%s AND approved::text IN ('0','false')""",
            (text, text, business, news["draft_id"]))
    else:
        # This approval applies to the reviewed text only. It must not arm a
        # social post, its attachments or an external publishing workflow.
        cursor.execute("""UPDATE social_posts SET platform_text=%s, updated_at=NOW()
            WHERE business_id=%s AND id=%s AND platform='yandex_maps'
              AND status IN ('draft','needs_review') AND published_at IS NULL""",
            (text, business, news["draft_id"]))
    if cursor.rowcount != 1:
        raise ValueError("Откройте актуальный черновик.")
    return dict(offer=offer, evidence_ids=[news["draft_id"]], location=result["location"],
                listing_post=dict(card=result["card"], approved_at=card["approved_at"].isoformat()))


def _same_listing(card, payload):
    url = payload["offer"]["listing_url"]
    return bool(card and card["location"] == payload["location"] and _saved_provider(card["url"]) == "yandex"
                and _listing_id("yandex", card["url"]) == _listing_id("yandex", url))


def _plan(cursor, row, card):
    business = row["business_id"]
    cursor.execute("""SELECT id FROM contentplans WHERE business_id=%s AND plan_status<>'archived'
        AND (scope_type IS DISTINCT FROM 'network_location' OR scope_target_id=%s)
        AND COALESCE(input_snapshot_json->>'company_location_id',%s)=%s
        AND period_end>=CURRENT_DATE ORDER BY period_start, id LIMIT 1""",
        (business, business, card["location"], card["location"]))
    existing = cursor.fetchone()
    if existing:
        return dict(id=existing["id"], existing=True)

    offer = row["payload_json"]["offer"]
    choices = listing_plan_drafts.catalog(cursor, business, card["products"])
    branch = offer["branch"].strip("«»")
    themes = [
        (f"Первый визит в «{branch}». Как нас найти", "Показать вход и маршрут до филиала"),
        ("Что рассказать при записи", "Собрать частые вопросы клиентов перед визитом"),
        (f"За кулисами «{branch}»", "Показать, как проходит подготовка к приёму"),
        ("Как выбрать удобное время для визита", "Объяснить, как уточнить свободное время и перенести запись"),
    ]
    # Avoid a series of the same advice with only a different service name.
    questions = set()
    for name in sorted(choices, key=choices.get, reverse=True):
        if name.casefold() in offer["preview"].casefold():
            continue
        topic = listing_plan_drafts.service_topic(name, choices)
        question = topic[0].rpartition(". ")[-1]
        if question in questions:
            continue
        themes[len(questions)] = topic
        questions.add(question)
        if len(questions) == len(themes):
            break

    start = card["today"] + timedelta(days=1)
    end = start + timedelta(days=13)
    items = [dict(scheduled_for=(start + timedelta(days=offset)).isoformat(), theme=theme,
                  goal=goal, content_type="news", source_kind="manual", source_ref=row["id"])
             for offset, (theme, goal) in zip((0, 3, 7, 10), themes)]
    plan_id = str(uuid.uuid4())
    title = f"«{branch}» · Новости на две недели"
    snapshot = dict(listing_action=row["id"], company_location_id=card["location"], platform="yandex_maps")
    plan = dict(title=title, period_start=start.isoformat(), period_end=end.isoformat(), period_days=14, items=items)
    cursor.execute("""INSERT INTO contentplans(id,business_id,scope_type,scope_target_id,title,period_days,
        period_start,period_end,plan_status,generation_mode,input_snapshot_json,generated_plan_json,created_by)
        VALUES (%s,%s,'single_business',%s,%s,14,%s,%s,'draft','manual',%s,%s,%s)""",
        (plan_id, business, business, title, start, end, Json(snapshot), Json(plan), row["user_id"]))
    draft = None
    if not content_rules.active_rules(cursor, business):
        draft = listing_plan_drafts.compose(offer, choices, items[0]["theme"], 0)
    for index, item in enumerate(items):
        text = draft if index == 0 else None
        metadata = dict(snapshot, generation_source="setup_catalog") if text else snapshot
        cursor.execute("""INSERT INTO contentplanitems(id,plan_id,business_id,scheduled_for,content_type,
            theme,goal,source_kind,source_ref,status,metadata_json,draft_text)
            VALUES (%s,%s,%s,%s,'news',%s,%s,'manual',%s,%s,%s,%s)""",
            (str(uuid.uuid4()), plan_id, business, item["scheduled_for"], item["theme"],
             item["goal"], row["id"], "draft_generated" if text else "planned", Json(metadata), text))
    return dict(id=plan_id, existing=False)


def _checked_at(value):
    # cards.created_at and earlier receipts store UTC without an offset.
    instant = datetime.fromisoformat(value) if isinstance(value, str) else value
    if instant.tzinfo is None:
        instant = instant.replace(tzinfo=timezone.utc)
    return instant.astimezone(timezone.utc).isoformat()


def verify(cursor, row):
    payload = row["payload_json"]
    post = payload["listing_post"]
    cursor.execute("""SELECT c.id::text AS id,c.company_location_id::text AS location,c.url,c.news,
        c.products,c.created_at,CURRENT_DATE AS today """ + first_listing_report._CARD + """
        AND c.id<>%s AND c.created_at>%s::timestamptz FOR SHARE OF c""",
        (row["business_id"], post["card"], post["approved_at"]))
    card = cursor.fetchone()
    if not _same_listing(card, payload) or not _matches(card["news"], payload["offer"]["preview"], post["approved_at"]):
        return None
    return dict(publication_proof=dict(card=card["id"], checked_at=_checked_at(card["created_at"])),
                content_plan=_plan(cursor, row, card))


def view(cursor, business, row):
    payload = row["payload_json"]
    offer = payload["offer"]
    cursor.execute("""SELECT c.company_location_id::text AS location,c.url,c.products """ + first_listing_report._CARD, (business,))
    card = cursor.fetchone()
    if not _same_listing(card, payload):
        return None
    result = dict(id=row["id"], revision=row["revision"], status=row["status"],
                  text=offer["preview"], branch=offer["branch"], address=offer["address"],
                  listing_url=offer["listing_url"], confirmation=offer.get("confirmation"))
    if row["status"] != "completed":
        result.update(access=first_listing_news.access(cursor, business, offer["listing_url"]),
                      pending_access=bool(offer.get("pending_access")))
        return result
    result["verified_at"] = _checked_at(payload["publication_proof"]["checked_at"])
    plan, _ = listing_plan_drafts.read(cursor, business, row, card)
    if plan:
        result["plan"] = plan
    return result


def change_plan(cursor, business, user_id, command):
    cursor.execute("""SELECT id::text,payload_json FROM journey_actions WHERE business_id=%s
        AND entity_type='funnel_work' AND flow_type='work_journal' AND action_type='prepare_publication'
        AND status='completed' AND completed_at IS NOT NULL AND payload_json->'publication_proof' IS NOT NULL
        AND id::text=%s FOR UPDATE""", (business, command.get("id")))
    row = cursor.fetchone()
    cursor.execute("""SELECT c.company_location_id::text AS location,c.url,c.products """
                   + first_listing_report._CARD + " FOR SHARE OF c", (business,))
    card = cursor.fetchone()
    if not row or not _same_listing(card, row["payload_json"]):
        raise listing_plan_drafts.Changed()
    listing_plan_drafts.change(cursor, business, user_id, row, card, command)
