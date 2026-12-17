"""Source-only checks for a branch's draft. No network, model, or provider writes."""
from collections import defaultdict
from hashlib import sha256
import json
import re

from services import service_copy_privacy


def _normalized(text):
    return ' '.join(text.casefold().split()) if isinstance(text, str) else ''


def _editable(row):
    return (not row.get('accepted') and not row.get('price_conflict')
            and row.get('previous_name') in (None, '', row.get('original'))
            and row.get('previous_description') in (None, '', row.get('description')))


def _public(row):
    return (row.get('original') and not service_copy_privacy.sensitive(row['original'])
            and not service_copy_privacy.sensitive(row.get('description')))


def _groups(items):
    """Only group equal descriptions, categories and tariffs within the same source."""
    groups = defaultdict(list)
    for i, row in enumerate(items):
        description = _normalized(row.get('description'))
        if (len(description.split()) < 4 or not _public(row) or row.get('price_conflict')
                or re.fullmatch(r'(?:цена|стоимость|длительность|продолжительность)\b[\s\d₽.,—–-]+', description)):
            continue
        group = (row.get('source_business_id'), row.get('source_url'), _normalized(row.get('category')),
                 _normalized(str(row.get('price_text') or '')), description)
        groups[group].append(i)
    return [indices for indices in groups.values() if len(indices) > 1]


def _group_copy(row):
    """Unify only standalone tariff sentences. Never infer price or duration from another row."""
    match = re.fullmatch(
        r'((?:Женская|Мужская|Детская)(?: модельная)? стрижка)( для детей до \d+ лет)?\. '
        r'Цена ((?:от |до )?[\d ]+ ₽)\. Продолжительность — (\d+(?:[–-]\d+)? минут)\.',
        row.get('description') or '')
    if not match:
        return None
    title = match[1]
    base = title.split()[0] + ' стрижка'
    if not re.fullmatch(re.escape(base) + r' (?:на|у метро|метро|рядом с метро) [А-ЯЁа-яё -]+', row['original']):
        return None
    if not _matches_price(row, match[3]):
        return None
    if match[2]:
        if title != 'Детская стрижка':
            return None
        title = 'Стрижка' + match[2]
    return f'{title} занимает {match[4]} и стоит {match[3]}.'


def _matches_price(row, quoted):
    """A separate price field must not contradict the inline amount."""
    price = str(row.get('price_text') or '').strip()
    if not price:
        return True
    raw = re.fullmatch(r'(?:(от|до)\s+)?([\d\s]+)(?:[.,]00?)?\s*(?:₽|руб\.?|RUB)?', price, re.I)
    if not raw or raw[1] and not quoted.startswith(raw[1].lower() + ' '):
        return False
    return re.sub(r'\D', '', raw[2]) == re.sub(r'\D', '', quoted)


def suggestions(items):
    """One representative per identical tariff, without merging or deleting the other listings."""
    for group in _groups(items):
        if any(not _editable(items[i]) or items[i].get('reason') or items[i].get('ai_edit') for i in group):
            continue
        copies = {_group_copy(items[i]) for i in group}
        if len(copies) == 1 and None not in copies:
            yield group[0], copies.pop(), 'Объединили условия стрижки, время и цену. Для совпадающих описаний подготовили один вариант.'
    for i, row in enumerate(items):
        if row.get('reason') or row.get('ai_edit') or not _editable(row) or not _public(row):
            continue
        name = row['original']
        description = row.get('description') or ''
        tariff = re.fullmatch(r'([А-ЯЁ][а-яё -]+) ((?:в|с|без|для|по|на) [а-яё -]+)\. '
                              r'(?:Цена|Стоимость) ((?:от |до )?[\d ]+ ₽)\.', description)
        if (tariff and name in (tariff[1], tariff[1] + ' рядом') and _matches_price(row, tariff[3])
                and tariff[1].split()[0].endswith(('ние', 'ка', 'ж', 'юр', 'ция', 'ход'))):
            yield i, f'{tariff[1]} {tariff[2]} стоит {tariff[3]}.', 'Связали цену с конкретным вариантом услуги.'
        care = re.fullmatch(r'([А-ЯЁ][а-яё]+ние) волос для (?:гладкости|блеска|мягкости)'
                            r'(?:, (?:гладкости|блеска|мягкости))?(?: и защиты от повреждений)?\. '
                            r'Помогает (уменьшить пушение|уменьшить спутывание) и облегчает '
                            r'((?:ежедневную )?укладку|расчёсывание) волос\.', description)
        if care and name == care[1] + ' волос':
            yield i, f'{care[1]} помогает {care[2]} волос и облегчить {care[3]}.', (
                'Убрали повтор и сохранили конкретную пользу процедуры для волос.')


def duration_options(row):
    """Allow an owner to reconcile exactly two stated durations, never free-form changes."""
    text = row.get('description') or ''
    source = re.fullmatch(r'([1-9]\d?) ч[.]? ([А-ЯЁа-яё -]+)\. (?:Продолжительность|Длительность) (?:— )?([1-9]\d{0,3}) минут\.', text)
    if not source or not row.get('key') or not _editable(row) or not _public(row):
        return None
    name = row['original']
    service = source[2]
    stated, tagged = int(source[3]), int(source[1]) * 60
    if stated == tagged or name not in (service, f'{service} {stated} минут') or len(name) > 230:
        return None
    stamp = json.dumps([row['key'], name, text, row.get('source_business_id'), row.get('source_url'),
                        row.get('price_text'), row.get('service_id')], ensure_ascii=False, default=str)
    return dict(key=row['key'], name=service, minutes=[stated, tagged], source=sha256(stamp.encode()).hexdigest())


def resolution(row, options):
    answer = row.get('duration_answer') or {}
    if options and isinstance(answer, dict) and answer.get('source') == options['source']:
        value = answer.get('choice')
        if value == 'later' or type(value) is int and value in options['minutes']:
            return value


def duration_proposal(row):
    options = duration_options(row)
    minutes = resolution(row, options)
    if not minutes or minutes == 'later':
        return None
    name = options['name']
    title = name if row['original'] == name else f'{name} {minutes} минут'
    return dict(proposed=title, proposed_description=f'{name} длится {minutes} минут.',
                reason='Использовали подтверждённую вами длительность и убрали противоречие во времени.')


def analyze(items):
    groups = _groups(items)
    result = dict(duplicates=[[items[i]['original'] for i in group] for group in groups],
                  prices=[], missing=[], search_titles=[], durations=[])
    for row in items:
        if not _public(row):
            continue
        name = row['original']
        price = str(row.get('price_text') or '').strip()
        if re.fullmatch(r'(?:от\s+)?1(?:[.,]00?)?\s*(?:₽|руб\.?|RUB)?', price, re.I):
            result['prices'].append(name)
        if not (row.get('description') or '').strip() and not row.get('proposed_description'):
            result['missing'].append(name)
        if re.search(r'\bрядом$|^(?:салон красоты|парикмахерская)\s+', name, re.I):
            result['search_titles'].append(name)
        options = duration_options(row)
        if options:
            result['durations'].append(dict(options, choice=resolution(row, options)))
    return result if any(result.values()) else None
