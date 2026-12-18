"""Text review within the four-topic listing plan. Never schedules a channel post."""
import re

from psycopg2.extras import Json

from services import content_rules, first_listing_news, listing_replies
from services.content_factual_safety import unsupported_procedure_claims


class Changed(ValueError):
    pass


def catalog(cursor, business, products):
    choices = first_listing_news.catalog(products)
    if not choices:
        cursor.execute("""SELECT name,description FROM userservices
            WHERE business_id=%s AND is_active IS NOT FALSE ORDER BY id LIMIT 100""", (business,))
        choices = first_listing_news.catalog([dict(item) for item in cursor.fetchall()])
    return choices


def _service_copy(name, index, description):
    if re.search(r"педикюр|маникюр", name, re.I):
        return (f"{name}. С покрытием или без?",
                "Если сейчас на ногтях есть покрытие, при записи скажите, нужно ли его снять. "
                "Расскажите, хотите ли вы нанести новый цвет или оставить ногти без покрытия. "
                "Так проще уточнить, что войдёт в стоимость и сколько времени оставить на визит.")
    if re.search(r"укладк\w* волос|укладк\w* (?:на |с )?локон", name, re.I):
        return (f"{name}. Что показать мастеру?",
                "Подберите два фото причёски — спереди и сзади. Отметьте, что хочется повторить "
                "на своих волосах, например объём у корней или форму локонов. "
                "Если собираетесь на мероприятие, скажите, к какому часу нужно закончить укладку.")
    if re.search(r"массаж голов", name, re.I):
        return (f"{name}. Что обсудить с мастером?",
                "Вам нравятся лёгкие прикосновения или более ощутимое давление? "
                "Расскажите об этом мастеру перед началом. Если есть участки, которых лучше "
                "не касаться, покажите их. Во время массажа можно попросить изменить темп или силу нажатия.")
    if re.search(r"(женск|мужск|волос|фейд|бокс\b).*стрижк|стрижк\w*.*(волос|фейд|бокс\b)", name, re.I):
        return (f"{name}. Что оставить, а что изменить?",
                "Покажите мастеру, какую длину хотите сохранить на висках и затылке. "
                "Вспомните, как волосы лежат через пару недель после стрижки. "
                "Если пряди начинают мешать или теряют форму, расскажите об этом до начала работы.")
    if re.search(r"тонировани|окрашивани.*волос", name, re.I):
        return (f"{name}. Как объяснить, какой цвет вам нравится?",
                "Выберите фото при дневном свете. Покажите, что вам ближе — сам оттенок, "
                "светлые пряди у лица или плавный переход к кончикам. Расскажите мастеру, "
                "когда в последний раз окрашивали волосы.")
    angles = [
        ("Что входит в стоимость?", "Перед записью уточните, что входит в услугу, а что можно добавить по желанию. "
         "Если вам важна конкретная деталь, спросите о ней сразу — так проще сравнить варианты."),
        ("Как подготовиться к визиту?", "При записи уточните, нужно ли что-то взять с собой и сколько времени "
         "запланировать. Если у вас уже есть пример желаемого результата, сохраните его на телефоне."),
        ("Подойдёт ли вам эта услуга?", "Начните с того, что хотите получить в итоге. "
         "Скажите, что для вас особенно важно, и спросите, какие есть варианты и чем они отличаются."),
        ("Что спросить перед записью?", "Можно ли выбрать удобное время? Как перенести визит, если планы изменятся? "
         "Уточните эти детали по контактам в карточке и сохраните дату и адрес филиала."),
    ]
    title, body = angles[index]
    if description and not re.search(r"бесплат|экономи|рубл|морщин|обеща|₽|€|евро|\$|USD|EUR|RUB|\d\s*%", description, re.I):
        body = description.rstrip(".") + ("" if description.endswith(("!", "?")) else ".") + "\n\n" + body
    return f"{name}. {title}", body


def service_topic(name, index):
    title, _ = _service_copy(name, index, "")
    return title, "Ответить на вопрос клиента перед записью — " + title


def compose(offer, choices, theme, index):
    branch = first_listing_news._clean(offer["branch"]).strip("«»")
    address = first_listing_news._clean(offer["address"])
    if not branch or not address:
        return None
    name = theme.rpartition(". ")[0]
    if name in choices:
        description = choices[name][4]
        title, body = _service_copy(name, index, description)
        facts = [name, description]
    elif theme in (f"Первый визит в «{branch}». Как нас найти", "Что рассказать при записи",
                   f"За кулисами «{branch}»", "Как выбрать удобное время для визита"):
        title = theme
        body = [
            "Откройте маршрут в нашей карточке на Яндекс Картах. Перед выходом сверьте адрес назначения "
            "с адресом филиала. Если не получается найти вход, свяжитесь с нами по контактам в карточке.",
            "Назовите услугу и пару удобных дат. Если к определённому часу вам нужно освободиться, "
            "скажите об этом сразу. Так легче подобрать время визита.",
            "Подготовка к встрече начинается ещё при записи. Расскажите, какой результат для вас важен "
            "и есть ли пожелания, которые стоит учесть заранее.",
            "Ориентируйтесь на время, к которому хотите закончить дела. Уточните продолжительность визита "
            "и оставьте запас на дорогу. Если планы изменятся, сообщите нам по контактам в карточке.",
        ][index]
        facts = []
    else:
        return None
    text = f"{title}\n\n{body}\n\n«{branch}» · {address}"
    if (len(text) > 3000 or re.search(r"₽|рубл|€|евро|\$|USD|EUR|RUB|\d\s*%", text, re.I)
            or unsupported_procedure_claims(text, [branch, address, *facts])):
        return None
    return text


def read(cursor, business, row, card, *, lock=False):
    payload = row["payload_json"]
    ref = payload["content_plan"]
    cursor.execute("""SELECT period_start,period_end,period_days,input_snapshot_json,generated_plan_json,
            scope_type,scope_target_id,plan_status FROM contentplans
        WHERE id=%s AND business_id=%s AND plan_status<>'archived' AND period_end>=CURRENT_DATE
          AND COALESCE(input_snapshot_json->>'company_location_id',%s)=%s""" + (" FOR UPDATE" if lock else ""),
        (ref["id"], business, card["location"], card["location"]))
    plan = cursor.fetchone()
    if not plan:
        return None, {}
    snapshot = plan["input_snapshot_json"] or {}
    generated = plan["generated_plan_json"]
    original = generated.get("items") if isinstance(generated, dict) else None
    managed = (ref.get("existing") is False and plan["scope_type"] == "single_business"
               and plan["scope_target_id"] == business and plan["period_days"] == 14
               and plan["plan_status"] in ("draft", "generated") and isinstance(original, list)
               and len(original) == 4 and all(isinstance(topic, dict) for topic in original)
               and snapshot.get("listing_action") == row["id"] and snapshot.get("platform") == "yandex_maps"
               and snapshot.get("company_location_id") == card["location"])
    cursor.execute("""SELECT i.id,i.scheduled_for,i.theme,i.goal,i.source_ref,i.content_type,i.status,
            i.draft_text,i.usernews_id,i.metadata_json,i.updated_at::text AS version,
            EXISTS (SELECT 1 FROM social_posts p WHERE p.business_id=i.business_id
                AND p.content_plan_item_id=i.id) AS linked
        FROM contentplanitems i WHERE i.plan_id=%s AND i.business_id=%s AND i.status<>'skipped'
        ORDER BY i.scheduled_for,i.id LIMIT 5""" + (" FOR UPDATE OF i" if lock else ""), (ref["id"], business))
    rows = cursor.fetchall()
    items = [dict(id=item["id"], date=item["scheduled_for"].isoformat(), theme=item["theme"]) for item in rows[:4]]
    result = dict(**ref, start=plan["period_start"].isoformat(), end=plan["period_end"].isoformat(),
                  days=plan["period_days"], items=items)
    if not managed or len(rows) > 4 or not rows:
        return result, {}
    if content_rules.active_rules(cursor, business):
        result["needs_rules_check"] = True
        return result, {}

    choices = None
    pending = {}
    versions = []
    for source, item in zip(rows, items):
        meta = source["metadata_json"] or {}
        if (source["source_ref"] != row["id"] or meta.get("listing_action") != row["id"]
                or meta.get("company_location_id") != card["location"] or source["content_type"] != "news"
                or source["usernews_id"] or source["linked"]):
            continue
        index = next((i for i, topic in enumerate(original) if topic.get("scheduled_for") == item["date"]
                      and topic.get("theme") == item["theme"] and topic.get("goal") == source["goal"]), None)
        if index is None:
            continue
        text = (source["draft_text"] or "").strip()
        status = source["status"]
        if not text and status == "planned" and not meta.get("generation_source"):
            if index and not any(i.get("primary") and i["status"] == "approved" for i in items):
                continue
            if choices is None:
                choices = catalog(cursor, business, card["products"])
            text = compose(payload["offer"], choices, item["theme"], index)
            if not text:
                continue
            if index:
                pending[item["id"]] = text
                continue
            # Older welcome plans can preview their first draft without a write on GET.
            status = "draft_generated"
        if text and status in ("draft_generated", "edited", "approved") and meta.get("generation_source") != "fallback":
            item.update(text=text, status=status, primary=index == 0)
            versions.append(source["version"])
    first = next((item for item in items if item.get("primary")), None)
    if not first:
        return result, {}
    existing = {tuple(text.split()) for text in [payload["offer"]["preview"], *(i["text"] for i in items if i.get("text"))]}
    pending = {key: text for key, text in pending.items() if tuple(text.split()) not in existing}
    result["remaining"] = list(pending)
    result["version"] = listing_replies._digest([business, row["id"], result, versions, pending])
    return result, pending


def change(cursor, business, user_id, row, card, command):
    plan, pending = read(cursor, business, row, card, lock=True)
    if not plan or not plan.get("version") or command.get("version") != plan["version"]:
        raise Changed()
    action = command.get("action")
    if action == "prepare_remaining":
        if not pending or command.get("items") != list(pending) or command.get("confirmed") is not True:
            raise ValueError("Проверьте темы оставшихся новостей.")
        for key, text in pending.items():
            cursor.execute("""UPDATE contentplanitems SET draft_text=%s,status='draft_generated',
                metadata_json=metadata_json || %s,updated_at=clock_timestamp()
                WHERE business_id=%s AND plan_id=%s AND id=%s AND status='planned'
                  AND NULLIF(BTRIM(draft_text),'') IS NULL""",
                (text, Json(dict(generation_source="setup_catalog", prepared_by=user_id)), business, plan["id"], key))
            if cursor.rowcount != 1:
                raise Changed()
    else:
        item = next((i for i in plan["items"] if i["id"] == command.get("item_id") and i.get("text")), None)
        if not item or item["status"] == "approved":
            raise Changed()
        text = command.get("text")
        if not isinstance(text, str) or "\x00" in text or not 1 <= len(text.strip()) <= 3000:
            raise ValueError("В новости должно быть от 1 до 3000 символов.")
        text = text.strip()
        other_texts = [row["payload_json"]["offer"]["preview"]]
        other_texts.extend(i["text"] for i in plan["items"] if i["id"] != item["id"] and i.get("text"))
        if any(text.split() == other.split() for other in other_texts):
            raise ValueError("Такая новость уже есть. Измените текст перед согласованием.")
        if action == "approve_draft":
            if command.get("confirmed") is not True or text != item["text"]:
                raise ValueError("Сначала сохраните правки и проверьте текст.")
            status = "approved"
            meta = dict(listing_text_approved_by=user_id, listing_text_revision=listing_replies._digest(text))
        elif action == "save_draft":
            status = "edited"
            meta = dict(generation_source="manual", edited_by=user_id)
        else:
            raise ValueError("Выберите действие с текстом.")
        cursor.execute("""UPDATE contentplanitems SET draft_text=%s,status=%s,
            metadata_json=metadata_json || %s,updated_at=clock_timestamp()
            WHERE business_id=%s AND plan_id=%s AND id=%s""",
            (text, status, Json(meta), business, plan["id"], item["id"]))
        if cursor.rowcount != 1:
            raise Changed()
    cursor.execute("UPDATE contentplans SET updated_at=clock_timestamp() WHERE id=%s AND business_id=%s",
                   (plan["id"], business))
