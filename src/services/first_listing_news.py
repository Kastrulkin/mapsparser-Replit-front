"""One unpublished news draft for a checked Yandex branch. No model or provider calls."""
import logging
import re

from services import listing_replies, review_followup, service_copy_privacy
from services.admin_map_connections import (
    _listing_id, _saved_provider, pending_yandex_access, verified_yandex_connection, yandex_cabinet_access_date,
)
from services.registration_map_onboarding import service_items

KEY = "first_listing_news"
logger = logging.getLogger(__name__)


def _topics(text):
    return {word[:5] for word in re.findall(r"[а-яёa-z]{5,}", text.lower())
            if word not in ("услуги", "услуга", "салон", "рядом", "очень", "можно")}


def _clean(value):
    text = " ".join(value.split()) if isinstance(value, str) else ""
    if re.search(r"[<>@#]|https?://|www\.|скидк|акци[яию]|гаранти|рядом|(?:^|\s)1\s*₽", text, re.I):
        return ""
    return service_copy_privacy.field(text)


def catalog(products, reviews=()):
    mentions = [_topics(text) for text in reviews]
    choices = {}
    for group in service_items(products):
        if not isinstance(group, dict):
            continue
        for item in group["items"] if isinstance(group.get("items"), list) else [group]:
            if not isinstance(item, dict):
                continue
            name = _clean(item.get("name") or item.get("title"))
            if not 3 <= len(name) <= 95 or not re.search(r"[а-яёa-z]{3}", name, re.I):
                continue
            description = _clean(item.get("description"))
            if description.casefold() == name.casefold() or len(description) < 25:
                description = ""
            if len(description) > 380:
                description = re.split(r"(?<=[.!?])\s+", description)[0]
                if len(description) > 380:
                    description = ""
            topic = _topics(name)
            score = sum(len(topic & tags) for tags in mentions)
            children = bool(re.search(r"детск\w*\s+стрижк|первая стрижка реб[её]нка", name, re.I))
            choices[name] = (score, children and score > 0, bool(description), -len(name), description, children)
    return choices


def compose(branch, address, products, reviews):
    """Rank real menu entries using topic matches only. Never copy a review into news."""
    branch, address = _clean(branch), _clean(address)
    if not branch or not address or len(branch) > 160 or len(address) > 260:
        return None
    choices = catalog(products, reviews)
    if not choices:
        return None
    name = max(choices, key=choices.get)
    score, _, _, _, description, children = choices[name]
    place = f"«{branch.strip('«»')}» · {address}"
    if children:
        text = (f"{name}. Как подготовиться к визиту?\n\n"
                "Если ребёнку предстоит первая стрижка, расскажите ему заранее, что будет делать парикмахер. "
                "Можно вместе выбрать фотографию причёски и показать её мастеру.\n\n"
                "При записи назовите возраст ребёнка и расскажите, какую длину хочется оставить.")
    elif re.search(r"(женск|мужск|волос|ч[её]лк|фейд|бокс\b).*стрижк|стрижк\w*.*(волос|ч[её]лк|фейд|бокс\b)", name, re.I):
        text = (f"{name}\n\nКак объяснить мастеру, какой результат вы хотите? "
                "Покажите фото и расскажите, как обычно укладываете волосы. "
                "Если хотите сохранить длину, покажите, до какой линии можно подстричь волосы.")
    elif description:
        ending = "" if description.endswith((".", "!", "?")) else "."
        text = f"{name}\n\n{description}{ending}\n\nЕсли у вас есть вопросы об услуге, свяжитесь с нами по контактам в карточке."
    elif len(choices) == 1:
        text = (f"{name} в «{branch.strip('«»')}»\n\n"
                "Хотите уточнить детали? Расскажите, что для вас важно, когда будете связываться с нами. "
                "Контакты и маршрут есть в карточке.")
    else:
        topics = sorted(choices, key=choices.get, reverse=True)[:3]
        text = ("Какие услуги можно выбрать в «" + branch.strip("«»") + "»?\n\n"
                + "\n".join("• " + topic for topic in topics)
                + "\n\nРасскажите, какой результат вам нужен. Поможем выбрать подходящий вариант.")
    return dict(text=f"{text}\n\n{place}", matched=bool(score))


def ready(result):
    checks = result and result.get("checks")
    return bool(checks and checks[0]["state"] == "completed" and not checks[0].get("draft_error")
                and result.get("monitoring") == "enabled" and not result.get("remaining")
                and not result.get("incomplete"))


def _source(result):
    return listing_replies._digest([KEY, result["location"], _listing_id("yandex", result["url"]),
                                    result["branch"], result["address"]])


def _installed(cursor):
    cursor.execute("""SELECT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid=to_regclass('usernews')
                       AND attname='prompt_key' AND NOT attisdropped) AS present""")
    return cursor.fetchone()["present"]


def access(cursor, business, url):
    return bool(yandex_cabinet_access_date(url) or verified_yandex_connection(cursor, business, url))


def offer(cursor, business, result, *, lock=False):
    if not ready(result) or not _installed(cursor):
        return None
    cursor.execute("""SELECT id, generated_text, source_text FROM usernews
        WHERE business_id=%s AND prompt_key=%s AND approved::text IN ('0','false')
          AND NULLIF(BTRIM(generated_text),'') IS NOT NULL
          AND source_text IN (%s,%s) ORDER BY created_at DESC LIMIT 1""" + (" FOR UPDATE" if lock else ""),
        (business, KEY, _source(result), _source(result) + ":reviews"))
    row = cursor.fetchone()
    if not row:
        # An existing Yandex draft from Content takes precedence over creating a second post.
        cursor.execute("SELECT to_regclass('social_posts') IS NOT NULL AS present")
        if not cursor.fetchone()["present"]:
            return None
        cursor.execute("""SELECT p.id, COALESCE(NULLIF(BTRIM(p.platform_text),''),BTRIM(p.base_text)) AS generated_text,
                    NULL AS source_text FROM social_posts p
            WHERE p.business_id=%s AND p.platform='yandex_maps' AND p.status IN ('draft','needs_review')
              AND p.published_at IS NULL AND p.updated_at>=NOW()-INTERVAL '60 days'
              AND COALESCE(to_jsonb(p)->'metadata_json'->>'company_location_id',%s)=%s
              AND COALESCE(NULLIF(BTRIM(p.platform_text),''),NULLIF(BTRIM(p.base_text),'')) IS NOT NULL
              AND NOT EXISTS (SELECT 1 FROM journey_actions a WHERE a.business_id=p.business_id
                    AND a.entity_type='funnel_work' AND a.action_type='prepare_publication'
                    AND a.status<>'cancelled' AND a.payload_json->'evidence_ids' @> jsonb_build_array(p.id))
            ORDER BY p.updated_at DESC,p.id LIMIT 1""" + (" FOR UPDATE OF p" if lock else ""),
            (business, result["location"], result["location"]))
        row = cursor.fetchone()
        if not row:
            return None
    url = result["url"]
    details = {}
    if _saved_provider(url) == "yandex" and _listing_id("yandex", url):
        details["access"] = access(cursor, business, url)
        if not details["access"]:
            pending = pending_yandex_access(cursor, business, url, for_replies=True) or pending_yandex_access(cursor, business, url)
            if pending:
                details["pending_access"] = pending
    version = listing_replies._digest([business, _source(result), row["id"], row["generated_text"],
                                       row["source_text"], details])
    return dict(kind="prepare_publication", followup=True, version=version, count=1, platform="yandex_maps",
                branch=result["branch"], address=result["address"], draft_id=row["id"],
                matched=row["source_text"].endswith(":reviews") if row["source_text"] else None,
                preview=row["generated_text"], **details)


def _prepare(cursor, business, owner):
    from services.operator_news_generation import _insert_news_draft
    result = review_followup.current(cursor, business, include_scheduled=True)
    if not ready(result):
        return
    cursor.execute("SELECT products FROM cards WHERE business_id=%s AND id=%s AND is_latest IS TRUE",
                   (business, result["card"]))
    card = cursor.fetchone()
    if not card:
        return
    cursor.execute("""SELECT LEFT(text,600) AS body FROM externalbusinessreviews
        WHERE business_id=%s AND company_location_id=%s AND is_current IS NOT FALSE
          AND source IN ('yandex','yandex_maps','yandex_business') AND rating>=4 AND text IS NOT NULL
        ORDER BY created_at DESC,id LIMIT 50""", (business, result["location"]))
    products = card["products"]
    reviews = [r["body"] for r in cursor.fetchall()]
    if not service_items(products):
        cursor.execute("""SELECT name,description FROM userservices
            WHERE business_id=%s AND is_active IS NOT FALSE AND NULLIF(BTRIM(name),'') IS NOT NULL
            ORDER BY id LIMIT 100""", (business,))
        products = [dict(service) for service in cursor.fetchall()]
    draft = compose(result["branch"], result["address"], products, reviews)
    if not draft:
        return
    cursor.execute("SELECT 1 FROM usernews WHERE business_id=%s LIMIT 1", (business,))
    if cursor.fetchone():
        return
    _insert_news_draft(cursor, business_id=business, user_id=owner, prompt_key=KEY,
                       source_text=_source(result) + (":reviews" if draft["matched"] else ""),
                       generated_text=draft["text"])


def prepare_due(cursor, scope):
    """Run inside the existing reconciliation transaction, never from a dashboard GET."""
    if not review_followup.has_history(cursor) or not _installed(cursor):
        return
    cursor.execute("SELECT to_regclass('social_posts') IS NOT NULL AS present")
    if not cursor.fetchone()["present"]:
        return
    cursor.execute("""SELECT s.business_id,b.owner_id
        FROM businesscardautomationsettings s JOIN businesses b ON b.id=s.business_id
        JOIN users u ON u.id=b.owner_id
        WHERE s.review_sync_enabled AND s.review_reply_enabled AND b.is_active IS NOT FALSE
          AND (%s OR s.business_id=%s) AND u.map_hint_preferences->>'enabled' IS DISTINCT FROM 'false'
          AND EXISTS (SELECT 1 FROM businesscardautomationevents e WHERE e.business_id=s.business_id
                      AND e.action_type='review_sync' AND e.status='success'
                      AND e.created_at>=NOW()-INTERVAL '7 days'
                      AND e.triggered_by IN ('reviews_delta','reviews_fallback','parser'))
          AND NOT EXISTS (SELECT 1 FROM usernews n WHERE n.business_id=s.business_id)
          AND NOT EXISTS (SELECT 1 FROM social_posts p WHERE p.business_id=s.business_id AND p.platform='yandex_maps')
          AND NOT EXISTS (SELECT 1 FROM journey_actions a WHERE a.business_id=s.business_id
                      AND a.entity_type IN ('funnel_work','today_map_work')
                      AND a.status IN ('ready','in_progress','waiting','blocked'))
        ORDER BY random() LIMIT 8 FOR UPDATE OF s SKIP LOCKED""", (scope in ("", "*"), scope))
    for row in cursor.fetchall():
        cursor.execute("SAVEPOINT prepare_listing_news")
        try:
            _prepare(cursor, row["business_id"], row["owner_id"])
        except Exception:
            cursor.execute("ROLLBACK TO SAVEPOINT prepare_listing_news")
            logger.exception("Could not prepare the first listing news draft")
        finally:
            cursor.execute("RELEASE SAVEPOINT prepare_listing_news")
