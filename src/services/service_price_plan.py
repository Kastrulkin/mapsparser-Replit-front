"""A branch-scoped, immutable price preview. Building or checking it makes no external changes."""
import re

from services import service_price_quality, service_copy_privacy


def _clean(value):
    return ' '.join(value.split()) if isinstance(value, str) else ''


def _price(value):
    if value is None:
        return ''
    text = _clean(str(value))
    return service_price_quality._ruble_price(text) or text


def _replace_placeholder(description, amount):
    # Only replace an explicit one-ruble tariff, never a quantity or a larger amount.
    return re.sub(r'(?<![\d.,])(?<!\d )(?:(?:от|От) )?1(?:[.,]00?)?\s*(?:₽|руб\.?(?!\w)|RUB)',
                  lambda _: amount, description)


def build(items, edits, business, answers):
    quality = service_price_quality.analyze(items, business=business, answers=answers, include_keys=True) or {}
    decisions = quality.get('decisions', [])
    durations = quality.get('durations', [])
    if not decisions and not durations and not (edits and any(item.get('price_text') for item in items)):
        return None
    unresolved = sum(item.get('choice') in (None, 'later') for item in decisions + durations)
    indexed = {item.get('key'): item for item in items}
    if (len(indexed) != len(items) or not all(indexed) or any(
            item.get('price_conflict') or not item.get('original')
            or (item.get('business_id') or business) != business or item.get('source_business_id') != business
            or service_copy_privacy.sensitive(item['original']) or service_copy_privacy.sensitive(item.get('description'))
            for item in items)):
        return {'blocked': True}
    groups = {}
    prices = {}
    separated = set()
    removed = set()
    for decision in decisions:
        keys = decision['keys']
        if decision['choice'] == 'merge':
            groups[keys[0]] = decision
            removed.update(keys[1:])
        elif decision['choice'] == 'keep':
            separated.update(keys)
        elif decision['choice'] in ('price', 'confirm'):
            amount = decision['price'] if decision['choice'] == 'confirm' else decision['amount']
            if not amount or service_price_quality._ruble_price(amount) != amount:
                return {'blocked': True}
            prices[keys[0]] = amount
    times = {item['key']: item['choice'] for item in durations if type(item['choice']) is int}
    changed = {item['key'] for item in edits}
    rows = []
    for key, item in indexed.items():
        if key in removed:
            continue
        group = groups.get(key)
        keys = group['keys'] if group else [key]
        price = _price(item.get('price_text'))
        if item.get('currency') not in (None, '', 'RUB', '₽', 'RUR'):
            price = _clean(str(item.get('price_text') or ''))
        amount = prices.get(key, price)
        minutes = times.get(key)
        if any(prices.get(other, price) != amount or times.get(other) != minutes for other in keys):
            return {'blocked': True}
        before = item.get('description') or ''
        name = item['original']
        proposed, after = name, before
        if key in changed:
            proposed = item.get('proposed') or name
            after = item.get('proposed_description') or ''
        if group:
            proposed = group['title']
        if amount != price:
            after = _replace_placeholder(after, amount)
        entry = dict(id=key, name=name, proposed=proposed, before=before, after=after,
                     price_before=price, price_after=amount, currency=item.get('currency'),
                     category=item.get('category'), source_keys=keys)
        if group:
            entry['merged_names'] = group['names']
        if key in separated:
            entry['separate'] = True
        if key in prices:
            entry['price_confirmed'] = True
        if minutes:
            if f'{minutes} минут' not in after or key not in changed:
                return {'blocked': True}
            entry['minutes'] = minutes
        if key in changed:
            entry.update({field: item[field] for field in ('reason', 'ai_edit', 'search_query') if item.get(field)})
        entry['changed'] = bool(group or name != proposed or before != after or amount != price or minutes)
        rows.append(entry)
    final_titles = {_clean(row['proposed']).casefold() for row in rows}
    if len(final_titles) != len(rows) or any(
            _clean(old).casefold() in final_titles and old != row['proposed']
            for row in rows for old in row.get('merged_names', [])):
        return {'blocked': True}
    summary = dict(original=len(items), total=len(rows), pending=unresolved,
                   edits=sum(row['name'] != row['proposed'] or row['before'] != row['after'] for row in rows),
                   merges=len(groups), kept=sum(d['choice'] == 'keep' for d in decisions),
                   prices=len(prices), corrected=sum(row['price_after'] != row['price_before'] for row in rows),
                   durations=len(times), changed=sum(row['changed'] for row in rows))
    return dict(summary=summary, rows=rows)


def _tariff_matches(entry, expected):
    currency = _clean(entry.get('currency')).upper()
    if currency in ('RUB', 'RUR', 'РУБ', 'РУБ.', '₽'):
        currency = 'RUB'
    if currency and currency != (expected.get('currency') if expected.get('currency') not in (None, '', 'RUR', '₽')
                                 else 'RUB'):
        return False
    values = [entry[field] for field in ('price_text', 'price') if entry.get(field) not in (None, '')]
    if not expected['price_after'] and (values or any(entry.get(field) not in (None, '')
                                                      for field in ('price_min', 'price_max'))):
        return False
    if expected['price_after']:
        if not values:
            return False
        shown = _price(values[0])
        if shown != expected['price_after']:
            return False
        if len(values) > 1 and _price(values[1]) not in (shown, shown.removeprefix('от ')):
            return False
        if entry.get('price_min') is not None and _price(entry['price_min']) != shown.removeprefix('от '):
            return False
        if entry.get('price_max') is not None and _price(entry['price_max']) != shown:
            return False
        if 'price_from' in entry and type(entry['price_from']) is bool and entry['price_from'] != shown.startswith('от '):
            return False
    minutes = expected.get('minutes')
    if minutes:
        for field in ('duration_minutes', 'duration'):
            value = entry.get(field)
            if value not in (None, '') and _clean(str(value)) not in (
                    str(minutes), f'{minutes} мин', f'{minutes} минут', f'{minutes} мин.'):
                return False
        if f'{minutes} минут' not in _clean(entry.get('description')):
            return False
    return True


def matches(entries, rows):
    """Require positive evidence for every final position and absence of merged originals."""
    if not rows or not entries or len(entries) != len(rows):
        return False
    by_title = {}
    for entry in entries:
        key = _clean(entry.get('name') or entry.get('title')).casefold()
        if not key:
            return False
        by_title.setdefault(key, []).append(entry)
    for row in rows:
        target = _clean(row['proposed']).casefold()
        hits = by_title.get(target, [])
        if len(hits) != 1 or any(_clean(old).casefold() in by_title and _clean(old).casefold() != target
                                 for old in row.get('merged_names', [row['name']])):
            return False
        entry = hits[0]
        if (_clean(entry.get('name') or entry.get('title')) != _clean(row['proposed'])
                or _clean(entry.get('description')) != _clean(row['after'])
                or (row['before'] and 'description' not in entry)
                or not _tariff_matches(entry, row)):
            return False
    return True
