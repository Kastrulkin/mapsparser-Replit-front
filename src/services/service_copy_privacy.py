"""Service-only checks. Keep contact and review anonymization independent of the catalog."""
import re


# A brand exception is a fixed product AND its usage context. Never infer one
# from capitalization, repeated names, a customer's review or the model's output.
_PRODUCTS = re.compile(r'(?<![\w@./-])(?:Access Bars|Studex System 75)(?![\w@/-])', re.I)
_CONTEXT = {
    'access bars': re.compile(r'\b(?:массаж\w*|техник\w*|метод\w*|сеанс\w*|процедур\w*)\s+[«"]?$', re.I),
    'studex system 75': re.compile(r'\b(?:прокол\w*(?: мочек)? ушей|аппарат\w*|систем\w*|оборудовани\w*)\s+[«"]?$', re.I),
}
_PRIVATE = re.compile(r'<<PII_|\b(?:[a-z_]*redacted|(?:person|phone|email|pii)_\d+)\b', re.I)
_CONTACT = re.compile(r'https?://|www\.|@|(?:t|wa)\.me/|(?<!\w)\+?\d(?:[ ().–-]*\d){9,14}(?!\w)', re.I)
_ROLE = re.compile(r'\b(?i:мастер|специалист|клиент|пациент|администратор|менеджер|фио|имя)\s*[:=]?\s+[А-ЯЁA-Z]\w+')
# Only known public station names paired with a service. Never strip a
# category from an arbitrary pair such as "Массаж Анна".
_STATION = re.compile(r'^(?:Маникюр|Педикюр|Массаж|Стрижка|Ремонт|Доставка) Беговая$')


def products(text):
    return [m[0] for m in _PRODUCTS.finditer(text or '')]


def _product_context(text, match):
    return _CONTEXT[match[0].casefold()].search(text[:match.start()])


def public_products(prompt, business):
    # Only the two server-defined trade names. Never declare a whole title,
    # arbitrary catalog label, website or neighboring words public.
    from services.pii_protection.public_context import PublicSpan

    spans = []
    for match in _PRODUCTS.finditer(prompt):
        if _product_context(prompt, match):
            source = 'service-product:' + match[0].casefold().replace(' ', '-')
            spans.append(PublicSpan(business, source, 'ORGANIZATION', match.start(), match.end(), match[0]))
            if len(spans) == 100:
                break
    return tuple(spans)


def sensitive(text):
    from services.llm.analytics import redact_review_text
    from services.llm.policy import CREDENTIAL_PATTERN, NAMED_PERSON_PATTERN

    raw = (text or '').strip()
    if not raw:
        return False
    if any(pattern.search(raw) for pattern in (_PRIVATE, _CONTACT, _ROLE, CREDENTIAL_PATTERN, NAMED_PERSON_PATTERN)):
        return True
    if _STATION.fullmatch(raw):
        return False

    def classify(match):
        # Ignore only verified spans for classification. Never reverse a PII marker.
        if raw == match[0] or _product_context(raw, match):
            return '•'
        return match[0]

    check = _PRODUCTS.sub(classify, raw)
    return redact_review_text(check) != check


def field(text):
    # A partially masked description is not evidence. Don't send fragments
    # of a person's identity or teach the model to copy placeholders.
    return '' if sensitive(text) else (text or '').strip()
