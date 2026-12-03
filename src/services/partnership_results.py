"""Private owner-facing outcomes; candidates never count as confirmed partners."""
from copy import deepcopy
from datetime import datetime, timezone
from psycopg2.extras import Json

TERM_FIELDS = ("details", "our_actions", "partner_actions", "client_benefit", "validity", "responsible", "contact", "trigger", "record_result", "promo_code")


def is_confirmed_partner(item):
    agreement = item.get('agreement_json') or {}
    return agreement.get('relationship_status') == 'confirmed' or agreement.get('status') == 'confirmed'


def result_counts(items):
    partners = [item for item in items if is_confirmed_partner(item)]
    launched = [item for item in partners if item.get('partnership_launched_at')]
    return {
        'partners': len({str(item.get('company_id') or item['id']) for item in partners}),
        'launched': len(launched),
        'preparing': sum(not item.get('partnership_launched_at') and (item.get('agreement_json') or {}).get('launch_status') == 'preparing' for item in partners),
        'launch_unrecorded': sum(not item.get('partnership_launched_at') and (item.get('agreement_json') or {}).get('launch_status') != 'preparing' for item in partners),
        'needs_decision': sum(bool(item.get('agreement_json')) and (item['agreement_json'].get('status') != 'confirmed' or not item['agreement_json'].get('instruction') or item['agreement_json'].get('instruction_terms_version') != item['agreement_json'].get('terms_version')) for item in items),
    }


_INSTRUCTION_COPY = {
    "ru": (
        "Когда предлагать",
        "Что объяснить клиенту",
        "Что сделать",
        "Действия партнёра",
        "Промокод",
        "Где отметить результат",
        "К кому обратиться",
        "Сроки",
        "Не указано в договорённости — уточните перед применением.",
        "Не указан",
    ),
    "en": (
        "When to offer it",
        "What to explain to the customer",
        "What to do",
        "What the partner does",
        "Promo code",
        "Where to record the result",
        "Who to contact",
        "Validity period",
        "Check this detail before using the offer.",
        "Not specified",
    ),
    "de": (
        "Wann das Angebot gemacht wird",
        "Was Kunden erklärt werden soll",
        "Was zu tun ist",
        "Aufgaben des Partners",
        "Aktionscode",
        "Wo das Ergebnis erfasst wird",
        "Ansprechperson",
        "Gültigkeitszeitraum",
        "Klären Sie diesen Punkt vor der Anwendung.",
        "Nicht angegeben",
    ),
    "fr": (
        "Quand présenter l’offre",
        "Qu’expliquer au client",
        "Que faire",
        "Rôle du partenaire",
        "Code promo",
        "Où consigner le résultat",
        "Qui contacter",
        "Période de validité",
        "Vérifiez ce point avant de proposer l’offre.",
        "Non renseigné",
    ),
    "es": (
        "Cuándo presentar la oferta",
        "Qué explicar al cliente",
        "Qué hacer",
        "Qué hace el socio",
        "Código promocional",
        "Dónde registrar el resultado",
        "A quién acudir",
        "Periodo de validez",
        "Aclara este punto antes de usar la oferta.",
        "Sin indicar",
    ),
    "el": (
        "Πότε παρουσιάζουμε την προσφορά",
        "Τι εξηγούμε στον πελάτη",
        "Τι κάνουμε",
        "Τι κάνει ο συνεργάτης",
        "Κωδικός προσφοράς",
        "Πού καταγράφουμε το αποτέλεσμα",
        "Με ποιον επικοινωνούμε",
        "Περίοδος ισχύος",
        "Διευκρινίστε αυτό το σημείο πριν χρησιμοποιήσετε την προσφορά.",
        "Δεν έχει οριστεί",
    ),
    "tr": (
        "Teklif ne zaman sunulur?",
        "Müşteriye ne anlatılır?",
        "Ne yapılır?",
        "İş ortağı ne yapar?",
        "Kampanya kodu",
        "Sonuç nereye kaydedilir?",
        "Kiminle iletişim kurulur?",
        "Geçerlilik süresi",
        "Teklifi kullanmadan önce bu ayrıntıyı netleştirin.",
        "Belirtilmemiş",
    ),
    "ar": (
        "متى نقدّم العرض",
        "ماذا نشرح للعميل",
        "ما المطلوب فعله",
        "ما الذي يفعله الشريك",
        "رمز العرض",
        "أين نسجّل النتيجة",
        "بمن نتواصل",
        "مدة الصلاحية",
        "تحقّق من هذه المعلومة قبل استخدام العرض.",
        "غير محدد",
    ),
    "th": (
        "ควรเสนอเมื่อไร",
        "ต้องอธิบายอะไรให้ลูกค้าฟัง",
        "ต้องทำอะไร",
        "พาร์ตเนอร์รับผิดชอบอะไร",
        "โค้ดโปรโมชัน",
        "บันทึกผลไว้ที่ไหน",
        "ติดต่อใคร",
        "ระยะเวลาที่มีผล",
        "ตรวจสอบรายละเอียดนี้ก่อนใช้ข้อเสนอ",
        "ไม่ได้ระบุ",
    ),
    "hy": (
        "Երբ ներկայացնել առաջարկը",
        "Ինչ բացատրել հաճախորդին",
        "Ինչ անել",
        "Ինչ է անում գործընկերը",
        "Զեղչի կոդ",
        "Որտեղ գրանցել արդյունքը",
        "Ում դիմել",
        "Գործողության ժամկետը",
        "Ճշտեք այս մանրամասն առաջարկից օգտվելուց առաջ։",
        "Նշված չէ",
    ),
    "ha": (
        "Lokacin gabatar da tayi",
        "Abin da za a bayyana wa kwastoma",
        "Abin da za a yi",
        "Abin da abokin hulɗa zai yi",
        "Lambar talla",
        "Inda za a rubuta sakamakon",
        "Wanda za a tuntuɓa",
        "Lokacin da tayin yake aiki",
        "Tabbatar da wannan bayani kafin amfani da tayin.",
        "Ba a bayyana ba",
    ),
    "kk": (
        "Ұсынысты қашан айту керек?",
        "Клиентке нені түсіндіру керек?",
        "Не істеу керек?",
        "Серіктес не істейді?",
        "Промокод",
        "Нәтижені қайда тіркеу керек?",
        "Кімге хабарласу керек?",
        "Қолданылу мерзімі",
        "Ұсынысты қолданбас бұрын осы мәліметті нақтылаңыз.",
        "Көрсетілмеген",
    ),
}


def instruction_draft(terms, language="ru"):
    locale = language.split("-", 1)[0].lower() if isinstance(language, str) else "ru"
    offer, explain, action, partner, promo, result, contact, validity, missing, no_promo = (
        _INSTRUCTION_COPY.get(locale, _INSTRUCTION_COPY["ru"])
    )

    def field(key):
        return terms.get(key) or missing

    return "\n\n".join([
        f"1. {offer}\n{field('trigger')}",
        f"2. {explain}\n{field('client_benefit')}",
        f"3. {action}\n{field('our_actions')}\n{partner}: {field('partner_actions')}\n{promo}: {terms.get('promo_code') or no_promo}",
        f"4. {result}\n{field('record_result')}",
        f"5. {contact}\n{field('responsible')}\n{field('contact')}",
        f"{validity}\n{field('validity')}",
    ])

def change_agreement(previous, command, payload, user_id):
    data = deepcopy(previous or {})
    revision = int(data.get("revision", 0))
    if payload.get("revision") != revision:
        last = (data.get("history") or [{}])[-1]
        if command in {"confirm", "approve_instruction"} and last.get("command") == command and last.get("user_id") == user_id and payload.get("revision") == revision - 1:
            return data
        raise ValueError("Договорённость изменилась. Откройте её заново.")
    now = datetime.now(timezone.utc).isoformat()
    if data.get('status') == 'confirmed':
        data.setdefault('relationship_status', 'confirmed')
    if command == "save":
        if not isinstance(payload.get("terms"), dict):
            raise ValueError("Укажите условия договорённости")
        terms = {key: str((payload.get("terms") or {}).get(key) or "").strip() for key in TERM_FIELDS}
        if not terms["details"]:
            raise ValueError("Запишите условия договорённости")
        if any(len(value) > 20000 for value in terms.values()):
            raise ValueError("Поле слишком длинное")
        if terms == data.get("terms"):
            return data
        data["terms"] = terms
        data["terms_version"] = int(data.get("terms_version", 0)) + 1
        data["status"] = "needs_confirmation"
    elif command == "confirm":
        if not (data.get("terms") or {}).get("details"):
            raise ValueError("Сначала сохраните условия")
        if data.get("status") == "confirmed":
            return data
        data.update(status="confirmed", relationship_status="confirmed", confirmed_at=now, confirmed_by=user_id)
    elif command == "prepare_instruction":
        if data.get("status") != "confirmed":
            raise ValueError("Сначала подтвердите условия")
        data["instruction_draft"] = instruction_draft(data["terms"], payload.get("language"))
        data["draft_terms_version"] = data["terms_version"]
    elif command == "save_instruction":
        if data.get("status") != "confirmed" or data.get("draft_terms_version") != data.get("terms_version"):
            raise ValueError("Сначала подготовьте черновик по актуальным условиям")
        text = str(payload.get("text") or "").strip()
        if not text or len(text) > 30000:
            raise ValueError("Введите инструкцию до 30 000 символов")
        data["instruction_draft"] = text
        data["draft_terms_version"] = data.get("terms_version")
    elif command == "approve_instruction":
        if data.get("status") != "confirmed" or not data.get("instruction_draft") or data.get("draft_terms_version") != data.get("terms_version"):
            raise ValueError("Обновите черновик по подтверждённым условиям")
        if data.get("instruction") == data["instruction_draft"] and data.get("instruction_terms_version") == data["terms_version"]:
            return data
        data.update(instruction=data["instruction_draft"], instruction_terms_version=data["terms_version"], instruction_approved_at=now, instruction_approved_by=user_id)
    else:
        raise ValueError("Неизвестное действие")
    snapshot = {key: value for key, value in (previous or {}).items() if key != "history"}
    data["history"] = [*(data.get("history") or []), {"command": command, "user_id": user_id, "at": now, "previous": snapshot}]
    data.update(revision=revision + 1, updated_at=now, updated_by=user_id)
    return data


def read_results(cursor, business_ids):
    if not business_ids:
        return []
    cursor.execute("""SELECT w.id, w.client_business_id, w.agreement_json, w.partnership_launched_at,
        w.partnership_outcome_json, p.company_id, p.name, b.name AS business_name
        FROM lead_workstreams w JOIN prospectingleads p ON p.id=w.lead_id
        JOIN businesses b ON b.id=w.client_business_id
        WHERE w.workstream_type='client_partnership' AND w.client_business_id=ANY(%s)
        ORDER BY w.updated_at DESC, w.id""", (list(business_ids),))
    columns = [column[0] for column in cursor.description]
    return [dict(row) if hasattr(row, "keys") else dict(zip(columns, row)) for row in cursor.fetchall()]


def save_agreement(cursor, workstream_id, business_ids, command, payload, user_id):
    cursor.execute("SELECT agreement_json FROM lead_workstreams WHERE id=%s AND client_business_id=ANY(%s) AND workstream_type='client_partnership' FOR UPDATE", (workstream_id, list(business_ids)))
    row = cursor.fetchone()
    if not row:
        raise PermissionError("Партнёр недоступен")
    old = row.get("agreement_json") if hasattr(row, "get") else row[0]
    data = change_agreement(old, command, payload, user_id)
    cursor.execute("UPDATE lead_workstreams SET agreement_json=%s, updated_at=NOW() WHERE id=%s", (Json(data), workstream_id))
    return data
