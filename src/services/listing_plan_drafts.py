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


_HAIR = re.compile(r"волос|пряд|колорист|мелировани|балаяж|парикмахер|(?:мужск|женск|детск)\w* стрижк", re.I)
_PRICE = re.compile(r"₽|рубл|\bруб\b|€|евро|\$|USD|EUR|RUB|\d\s*%", re.I)


def _fact(name, description):
    """Use only a clean, non-promotional fact from this exact service."""
    if not description or _PRICE.search(description) or re.search(
            r"бесплат|экономи|морщин|обеща|(?:цена|стоимость)\D{0,8}\d", description, re.I):
        return ""
    detail = re.sub(r"^" + re.escape(name) + r"\s*[.:–—-]\s*", "", description, flags=re.I)
    if not detail or detail.rstrip(".").casefold() == name.casefold() or detail.endswith("?"):
        return ""
    if re.search(r"\d+\s*(?:ч\b|час|мин)", detail, re.I):
        # Omit conflicting times, ranges and durations for a different service.
        if re.search(r"\d+\s*(?:ч\b|час|мин)", name, re.I):
            return ""
        match = re.fullmatch(r"(?:Продолжительность|Длительность)\s*[—–:-]?\s*([1-9]\d{0,2} минут)\.?", detail, re.I)
        return f"Продолжительность — {match[1]}." if match else ""
    return detail if detail.endswith((".", "!")) else detail + "."


def _service_copy(name, choices):
    description = choices[name][4]
    context = name + " " + description
    # Contouring and tinting also occur in makeup, aesthetics and car care.
    ambiguous = name.casefold() in {"контуринг", "тонирование"}
    hair = not re.search(
        r"авто|ст[её]ко?л|пл[её]нк|фар[аы]?\b|бров|ресниц|макияж|скул|губ|инъекц|тела|контуринг лица", context, re.I) and (
        _HAIR.search(context) or (ambiguous and any(_HAIR.search(service) for service in choices)))
    if hair and re.search(r"\bконтуринг\b", name, re.I):
        return (f"{name}. Какие пряди выделить у лица?",
                "Сделайте привычный пробор и уберите волосы за уши. Так легче показать мастеру, где хочется "
                "видеть светлый акцент. Если часто носите хвост, соберите волосы и посмотрите, какие пряди "
                "останутся у лица.")
    if re.search(r"\bмелировани", name, re.I):
        return (f"{name}. Тонкие блики или широкие пряди?",
                "На одном фото вам нравится цвет, а на другом — рисунок прядей? Покажите оба снимка "
                "и поясните, что именно хочется повторить. Обратите внимание на расстояние между светлыми "
                "прядями и на то, как далеко от корней они начинаются.")
    if hair and re.search(r"\bтонировани", name, re.I):
        example = ("«После мелирования мне нравится, насколько светлыми стали пряди. "
                   "Хочется только убрать желтизну на кончиках»."
                   if any(re.search(r"\bмелировани", service, re.I) for service in choices)
                   else "«Хочу оставить волосы такими же светлыми, только убрать желтизну на кончиках».")
        return (f"{name}. Как описать оттенок без номера краски",
                "Перед визитом посмотрите на волосы у окна. Сравните цвет у корней и на кончиках. "
                "Где оттенок уже нравится, а где хочется его изменить?\n\n"
                "Мастеру можно сказать, например, так — " + example)
    if re.search(r"\bмассаж\w*\b", name, re.I) and not re.search(r"массажн|аппарат|кресл", name, re.I):
        if re.search(r"\b(?:ног|стоп[аы]?|голеней)\b", name, re.I):
            return (f"{name}. Как распределить время сеанса?",
                    "Хотите, чтобы мастер уделил больше времени стопам? Скажите об этом в начале массажа. "
                    "Если планируете и массаж голеней, уточните при записи, входит ли он в сеанс.")
        if re.search(r"\b(?:спины|шеи|воротников)", name, re.I):
            return (f"{name}. Где хочется более мягкого нажатия?",
                    "Покажите, какой зоне хотите уделить больше времени. Например, можно попросить "
                    "начать с плеч и уточнить, входит ли в сеанс шея. Скажите заранее, какие участки нужно пропустить.")

    if re.search(r"\bманикюр", name, re.I):
        return (f"{name}. С какой длиной ногтей вам удобно?",
                "Вспомните, когда ногти начинают мешать — например, при наборе текста. Покажите мастеру "
                "самый удобный по длине ноготь и обсудите форму свободного края до того, как её начнут менять.")
    if re.search(r"педикюр", name, re.I):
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
    if re.search(r"окрашивани.*волос", name, re.I):
        return (f"{name}. Как объяснить, какой цвет вам нравится?",
                "Выберите фото при дневном свете. Покажите, что вам ближе — сам оттенок, "
                "светлые пряди у лица или плавный переход к кончикам. Расскажите мастеру, "
                "когда в последний раз окрашивали волосы.")
    fact = _fact(name, description)
    if re.search(r"\b(?:ремонт|настройка|диагностика)\b.*(?:велосипед|техник|телефон|ноутбук|автомобил|двигател)", name, re.I):
        return (f"{name}. Когда проявляется неполадка?",
                "Вспомните, при каком действии вы впервые заметили проблему. Она повторяется каждый раз "
                "или только при определённой нагрузке? Расскажите, что уже пробовали изменить.")
    if re.search(r"\b(?:установка|монтаж|замена)\b.*(?:багажник|шин\b|кол[её]с|запчаст|аккумулятор)", name, re.I):
        return (f"{name}. Как проверить совместимость?",
                "Есть своя деталь? При обращении назовите модель и маркировку. "
                "Уточните, подойдёт ли она и нужны ли дополнительные материалы для работы.")
    if fact:
        return (f"{name}. Что входит в услугу?",
                "Если вам нужна только часть услуги, уточните при записи, можно ли заказать её отдельно.")
    return (f"{name}. Как уточнить стоимость?",
            f"При обращении назовите услугу так, как она указана в прайсе — «{name}». "
            "Попросите назвать итоговую сумму и уточните, в каких случаях она может измениться.")


def service_topic(name, choices):
    title, _ = _service_copy(name, choices)
    return title, "Ответить на вопрос клиента перед записью — " + title


def compose(offer, choices, theme, index):
    branch = first_listing_news._clean(offer["branch"]).strip("«»")
    address = first_listing_news._clean(offer["address"])
    if not branch or not address:
        return None
    name = theme.rpartition(". ")[0]
    if name in choices:
        description = choices[name][4]
        title, body = _service_copy(name, choices)
        fact = _fact(name, description)
        # A short restatement of the headline adds no information to the post.
        details = {w[:4] for w in first_listing_news._topics(fact)}
        details -= {w[:4] for w in first_listing_news._topics(title + " " + body)}
        if fact and (re.search(r"\d", fact) or details - {"окра", "услу", "сало"}):
            if name.casefold() == "массаж ног" and fact.startswith("Продолжительность — "):
                fact = fact.replace("Продолжительность — ", "На массаж ног отведено ")
            body = fact + "\n\n" + body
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
    if (len(text) > 3000 or _PRICE.search(text)
            or unsupported_procedure_claims(text, [branch, address, *facts])):
        return None
    return text


def _article_body(text):
    parts = re.split(r"\n\s*\n", text.strip())
    if len(parts) > 1 and " · " in parts[-1] and parts[-1].startswith("«"):
        parts.pop()
    # Each generated article ends with its practical advice before the signature.
    return " ".join(parts[-1].casefold().split())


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
    # Legacy plans may have several variations of the same service. Changing
    # only the headline or the location must not count as a different article.
    seen = {_article_body(payload["offer"]["preview"])}
    seen.update(_article_body(i["text"]) for i in items if i.get("text"))
    for key, text in list(pending.items()):
        body = _article_body(text)
        if body in seen:
            del pending[key]
        seen.add(body)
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
