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
                 _normalized(str(row.get('price_text') or '')), row.get('currency'),
                 row.get('price_min'), row.get('price_max'), description)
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


def _stamp(kind, rows, business):
    fields = ('key', 'original', 'description', 'category', 'source_business_id', 'source_url',
              'service_id', 'price_text', 'price_min', 'price_max', 'currency')
    snapshot = [[row.get(field) for field in fields] for row in rows]
    return sha256(json.dumps([business, kind, snapshot], ensure_ascii=False, default=str).encode()).hexdigest()


def _ruble_price(text):
    if not isinstance(text, str) or len(text) > 32:
        return None
    match = re.fullmatch(r'(от )?([1-9]\d{0,7}|[1-9]\d{0,2}(?: \d{3}){1,2})(?:[.,](\d{1,2}))?(?: ?(?:₽|руб\.?|RUB))?',
                         ' '.join(text.lower().split()), re.I)
    if not match:
        return None
    whole = match[2].replace(' ', '')
    if len(whole) > 8:
        return None
    fraction = (match[3] or '').ljust(2, '0')
    return (match[1] or '') + whole + (',' + fraction if fraction != '00' else '') + ' ₽'


def _reference_prices(sources, business):
    """Only compare observed prices from this branch's own non-competing sources."""
    candidates = defaultdict(set)
    if not business or not isinstance(sources, dict):
        return candidates
    for source in sources.values():
        if (not isinstance(source, dict) or source.get('status') != 'ready' or source.get('competitor')
                or (source.get('source_business_id') or business) != business
                or source.get('kind') not in ('website', 'map')
                or (source.get('business_id') or business) != business):
            continue
        for row in source.get('catalog') or []:
            if (not isinstance(row, dict) or (row.get('source_business_id') or business) != business
                    or (row.get('business_id') or business) != business or row.get('competitor')
                    or row.get('price_conflict') or row.get('currency') not in (None, '', 'RUB', '₽')):
                continue
            price = _ruble_price(row.get('price_text') or row.get('reference_price'))
            if price and price not in ('1 ₽', 'от 1 ₽'):
                candidates[_normalized(row.get('name'))].add((
                    _normalized(row.get('category')), price, source['kind'], source.get('url') or ''))
    return candidates


def _decision(kind, rows, business, answers, include_keys, **details):
    if include_keys:
        details['keys'] = [row['key'] for row in rows]
    source = _stamp(kind, rows, business)
    prior = answers.get(source) or {}
    return dict(kind=kind, source=source, names=[row['original'] for row in rows],
                choice=prior.get('choice'), amount=prior.get('amount'), **details)


def analyze(items, *, business=None, answers=None, sources=None, include_keys=False):
    items = [row for row in items if isinstance(row, dict) and (
        not business or ((row.get('source_business_id') or business) == business
                         and (row.get('business_id') or business) == business))]
    groups = _groups(items)
    keys = defaultdict(int)
    names = defaultdict(int)
    for row in items:
        keys[row.get('key')] += 1
        names[_normalized(row.get('original'))] += 1

    def actionable(row):
        return row.get('key') and keys[row['key']] == 1 and _editable(row)

    answers = answers or {}
    references = _reference_prices(sources or {}, business)
    result = dict(duplicates=[[items[i]['original'] for i in group] for group in groups],
                  prices=[], missing=[], search_titles=[], durations=[], decisions=[])
    for group in groups:
        rows = [items[i] for i in group]
        if not all(actionable(row) for row in rows):
            continue
        titles = {re.split(r' (?:на|у метро|метро|рядом с метро) ', row['original'], maxsplit=1)[0] for row in rows}
        title = rows[0]['original']
        if len(titles) == 1 and any(' метро ' in row['original'] for row in rows):
            base = next(iter(titles))
            if base.strip() and not names[_normalized(base)]:
                title = base
        result['decisions'].append(_decision('duplicate', rows, business, answers, include_keys, title=title,
            description=rows[0]['description'], price=rows[0].get('price_text')))
    for row in items:
        if not _public(row):
            continue
        name = row['original']
        price = str(row.get('price_text') or '').strip()
        if (row.get('currency') in (None, '', 'RUB', '₽')
                and re.fullmatch(r'(?:от\s+)?1(?:[.,]00?)?\s*(?:₽|руб\.?|RUB)?', price, re.I)):
            result['prices'].append(name)
            if actionable(row):
                category = _normalized(row.get('category'))
                matches = [(amount, kind) for group, amount, kind, url in references[_normalized(name)]
                           if (not group or not category or category == group)
                           and (not url or url != row.get('source_url'))]
                distinct = {amount for amount, _ in matches}
                unique = len(distinct) == 1 and names[_normalized(name)] == 1
                suggestion = next(iter(distinct)) if unique else None
                origin = 'website' if any(kind == 'website' for _, kind in matches) else 'map'
                result['decisions'].append(_decision('price', [row], business, answers, include_keys,
                    price='от 1 ₽' if price.lower().startswith('от') else '1 ₽', suggestion=suggestion, origin=origin if suggestion else None,
                    conflicting=len(distinct) > 1))
        if not (row.get('description') or '').strip() and not row.get('proposed_description'):
            result['missing'].append(name)
        if re.search(r'\bрядом$|^(?:салон красоты|парикмахерская)\s+', name, re.I):
            result['search_titles'].append(name)
        options = duration_options(row)
        if options and actionable(row):
            result['durations'].append(dict(options, choice=resolution(row, options)))
    return result if any(result.values()) else None


def save_decision(data, business, payload, actor_id):
    quality = analyze(data.get('services') or [], business=business,
                      sources=data.get('sources'), answers=data.get('price_review'))
    current = next((item for item in (quality or {}).get('decisions', [])
                    if item['source'] == payload.get('source')), None)
    if not current:
        return False
    choice = payload.get('choice')
    allowed = ('merge', 'keep', 'later') if current['kind'] == 'duplicate' else ('price', 'confirm', 'later')
    if choice not in allowed:
        raise ValueError('Выберите решение для этой позиции.')
    answer = dict(choice=choice, actor_id=actor_id, names=current['names'])
    if choice == 'price':
        amount = _ruble_price(payload.get('amount'))
        if not amount or amount in ('1 ₽', 'от 1 ₽'):
            raise ValueError('Введите стоимость в рублях или подтвердите цену 1 ₽ отдельно.')
        answer.update(amount=amount, original_price=current['price'])
    if choice == 'merge':
        answer.update(title=current['title'], description=current['description'], aliases=current['names'])
    data.setdefault('price_review', {})[current['source']] = answer
    return True
