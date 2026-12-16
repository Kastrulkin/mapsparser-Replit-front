"""Bounded, source-based search variants. A category is never evidence for a specific offer."""
from collections import Counter
import re

from core.service_keyword_scoring import normalize_keyword_token
from services import service_copy_privacy
from core.service_safe_wordstat import incomplete_service_query, is_unsafe_query, normalize_query_text


def safe_title(text):
    return bool(text and len(text) <= 220 and normalize_query_text(text)
                and not service_copy_privacy.sensitive(text)
                and not re.search(r'@|https?://|www\.|\+?\d[\d ()-]{6,}', text, re.I))


def _signature(text):
    # Keep prepositions, negations, numbers and qualifiers. Wordstat may reorder
    # words and change their inflection, but "стрижка с чёлкой" has an extra "с".
    exact = {'рядом', 'возле', 'около', 'вместо', 'кроме', 'близко', 'только'}
    return Counter(t if t in exact else normalize_keyword_token(re.sub(r'ские$', 'ская', t))
                   for t in normalize_query_text(text).split())


def equivalent(left, right):
    if len(normalize_query_text(right).split()) <= 1:
        return normalize_query_text(left) == normalize_query_text(right)
    return _signature(left) == _signature(right)


def alternatives(name):
    """Search variants in decreasing specificity. Never transmit free-form descriptions."""
    if not safe_title(name):
        return []
    title = normalize_query_text(name)
    if re.search(r'\b(?:без|не|кроме|вместо|только|исключая|доплата)\b', title):
        return []
    result = []
    seen = {title}

    def add(text, kind='broader'):
        clean = normalize_query_text(text)
        if (clean in seen or not safe_title(clean) or incomplete_service_query(clean)
                or is_unsafe_query(clean)[0] or len(clean.split()) < 2):
            return
        seen.add(clean)
        result.append((clean, kind))

    # Explicit synonyms and local service wording. Never substitute a different
    # method, material or audience; allow no inferred attributes in the listing.
    substitutions = (
        (r'\b(?:с техникой|в технике) (\w+)$', r'\1'),
        (r'\baccess bars\b', 'аксесс барс'),
        (r'\bбиоботокс\b', 'био ботокс'),
        (r'^(\w+) для волос$', r'\1 волос'),
        (r'^стрижка челки$', 'стрижка челки в салоне'),
        (r'^стрижка челки$', 'подстричь челку'),
        (r'^обучение (.+) для себя$', r'\1 для себя обучение'),
        (r'^первая стрижка ребенка в салоне$', 'первая детская стрижка'),
        (r'^детская стрижка (до \d+ лет)$', r'стрижка для детей \1'),
        (r'\b60 минут$', '1 час'),
        (r'^изготовление (.+) на заказ$', r'\1 на заказ'),
        (r'^ремонт (.+) с выездом на дом$', r'ремонт \1 на дому'),
    )
    for pattern, replacement in substitutions:
        if re.search(pattern, title):
            add(re.sub(pattern, replacement, title), 'variant')

    # Below this line a distinguishing detail is missing. Keep such evidence
    # outside the list of keywords a customer can apply.
    base = re.sub(r'\s*\((?:до \d+ лет|дети до \d+ лет|\d+ (?:сеансов|минут|занятий|шт)|\d+[-–]\d+ насадки)\)\s*$',
                  '', name, flags=re.I)
    base = normalize_query_text(base)
    base = re.sub(r' \d+ (?:минут|мин|сеансов|занятий|часа?)$', '', base)
    base = re.sub(r' (?:у метро|метро|рядом с метро) [а-я -]+$', '', base)
    add(base)
    generic = re.sub(r'^(?:курс|комплекс|пакет|индивидуальн(?:ое|ая|ый)|профессиональн(?:ое|ая|ый)) ', '', base)
    add(generic)
    add(re.sub(r' (?:на дому|с выездом|с доставкой|под ключ|на заказ|в студии|в салоне)$', '', generic))
    if base.endswith('массаж лица кобидо'):
        add('массаж кобидо для лица')
    if re.search(r'\bмассаж ', base):
        add(base[base.index('массаж '):])
    if re.search(r'массаж [a-z]+ [a-z]+$', base):
        add(base.split('массаж ')[-1])
    cut = re.match(r'((?:мужская|женская|детская) стрижка) (?:на |метро |у метро )', title)
    if cut:
        add(cut[1])
    if title.startswith('первая стрижка ребенка '):
        add('первая стрижка ребенка')
        add('детская стрижка')
    technique = re.fullmatch(r'(?:мужская|женская) стрижка с техникой (\w+)', title)
    if technique:
        add('стрижка ' + technique[1])
    if title.startswith('стрижка ровный срез '):
        add('стрижка ровный срез')
    if title.startswith('диагностика кожи головы и волос '):
        add('диагностика волос и кожи головы')
        add('диагностика кожи головы')
    if re.search(r'\bвосстановление волос\b', title):
        if title.startswith('глубокое '):
            add('глубокое восстановление волос')
        add('восстановление волос')
    if title.startswith('уход против выпадения волос '):
        add('уход за волосами против выпадения')
    specialist = re.fullmatch(r'консультация ([а-яё]+)-[а-яё]+', name.casefold())
    if specialist:
        add('консультация ' + specialist[1])
    if title.startswith('прокол ушей '):
        add(' '.join(title.split()[:3]))
        add('прокол ушей')
    return result[:4]
