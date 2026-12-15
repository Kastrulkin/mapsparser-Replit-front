"""Build reviewable, source-bound service copy. No provider calls or writes on reads."""
from collections import Counter
import re

from core.service_safe_wordstat import incomplete_service_query, is_unsafe_query

REVISION = 1
_SENTENCE = re.compile(r'(?<=[.!?])\s+(?=[А-ЯЁA-Z0-9])')
_PROMISE = re.compile(
    r'\b(?:гарантиру\w*|гарантирован\w*|лучши[йея]|безболезнен\w*|без риска|'
    r'навсегда|мгновенн\w+ результат|лечит|излеч\w+|омоложени\w*|самовосстановлени\w*)\b|100\s*%', re.I)
_BENEFIT = re.compile(
    r'\b(?:бесплатн\w*|подар\w*|премиальн\w*|эксклюзивн\w*|скидк\w*|сертифицирован\w*|'
    r'круглосуточн\w*|без доплат\w*|без очеред\w*|без ограничений)\b', re.I)
_TERMS = re.compile(
    r'(?:(?:от|до|за|около|с)\s+)?\d+(?:[.,:–—-]\d+)*(?:\s*(?:₽|%|минут\w*|руб\w*|час\w*|лет))?'
    r'|\b(?:без|кроме|не|только|бесплатно|вместо|доплат\w*)\b', re.I)
_FILLER = re.compile(
    r'^(?:идеальн(?:о|ый уход) для |быстро, (?:точно|аккуратно)[,.]|'
    r'запишитесь (?:прямо )?сейчас|индивидуальный подход к каждому|'
    r'высокое качество (?:и|по) |лучшие цены\b)', re.I)
_INCLUDED = re.compile(r'^(?:включает\b|в (?:услугу|комплекс|стоимость|цену) .{0,35}(?:вход|включ)|'
                       r'материалы приносит|при записи необходим)', re.I)
_INTRO = re.compile(r'^(?:профессиональн(?:ое|ая|ый|ые)|уникальн(?:ое|ая|ый|ые))\s+', re.I)
_DURATION = re.compile(r'^(?:длительность|продолжительность|сеанс|длится)\s*[—–-]?\s*\d', re.I)
# These may denote actual constraints. Never drop a sentence containing one.
_CONDITION = re.compile(r'\d|₽|%|\b(?:без|только|кроме|не|при|если|до|от|после|перед|доплат\w*)\b', re.I)


def _words(text):
    return re.findall(r'\w+', (text or '').casefold().replace('ё', 'е'))


def _key(text):
    return ' '.join(_words(text))


def _sentence(text):
    return text[:1].upper() + text[1:]


def search_label(name, text):
    """A short explicit service heading can clarify an abbreviated price-list title."""
    lead = re.split(r'[.,!?:;\n]|\s[—–]\s', _INTRO.sub('', text or ''), maxsplit=1)[0].strip()
    if (not lead.casefold().startswith(name.casefold() + ' ') or len(lead) > 80
            or len(_words(lead)) > len(_words(name)) + 4 or _CONDITION.search(lead)
            or not re.fullmatch(r'[\w -]+', lead)
            or re.search(r'\b(?:рядом|или|дешево|срочно|есть|стоит|занимает|включает|возможна|недоступ\w*)\b', lead, re.I)):
        return name
    return _sentence(lead)


def query_for(name, keywords, description):
    """A measured phrase must identify the service. A query never supplies a fact."""
    title = _words(name)
    expanded = _words(search_label(name, description))
    matches = []
    for query in keywords or []:
        if not isinstance(query, dict) or query.get('source') != 'Wordstat':
            continue
        views = query.get('views')
        phrase = query.get('text')
        if not isinstance(views, int) or isinstance(views, bool) or views <= 0 or not isinstance(phrase, str):
            continue
        words = _words(phrase)
        if len(phrase) > 220 or incomplete_service_query(phrase) or is_unsafe_query(phrase)[0]:
            continue
        if words not in (title, expanded) and (
                sum(len(word) >= 3 for word in words) < 2 or Counter(words) - Counter(title)):
            continue
        if any(word in title and word not in words for word in ('без', 'не', 'до', 'от')):
            continue
        matches.append(query)
    if matches:
        best = max(matches, key=lambda q: (bool(q.get('region_id')), len(_words(q['text'])), q['views']))
        evidence = {key: best.get(key) for key in ('text', 'views', 'dated')}
        if best.get('region') and best.get('region_id'):
            evidence.update(region=best['region'], region_id=best['region_id'])
        return evidence


def _legacy(name, before, after):
    # The old generator appended "service — listing, city." even to empty descriptions.
    prefix = f'{before} {name} — '.lstrip()
    return after.startswith(prefix) and bool(re.fullmatch(r'.+, .+\.', after[len(prefix):]))


def _own_description(item):
    variants = {v['description'].strip() for v in item.get('source_variants') or []
                if isinstance(v, dict) and not v.get('competitor') and v.get('description')
                and _key(v.get('name')) == _key(item['original'])}
    if len(variants) == 1:
        text = variants.pop()
        if len(text) <= 1200 and len(set(_words(text)) - set(_words(item['original']))) >= 3:
            return text
    return ''


def _rewrite(name, text, query):
    """Compose from the service's own wording, keeping qualifications and numbers intact."""
    parts = _SENTENCE.split(text)
    reasons = []
    proposed = name
    expanded = search_label(name, text)
    if expanded != name and query and _key(query['text']) == _key(expanded):
        proposed = expanded
        reasons.append('Уточнили название по описанию и поисковому запросу, чтобы было понятно, о какой услуге речь.')
    if query and len(_words(name)) == 2 and _words(query['text']) == _words(name)[::-1]:
        # Only restore a natural adjective + noun order. Search syntax is not prose.
        match = re.fullmatch(r'([А-ЯЁа-яё]+) ([а-яё]+(?:ая|ый|ое|ие|ые))', name)
        if match:
            proposed = _sentence(match[2]) + ' ' + match[1].lower()
            reasons.append('В названии использовали привычный порядок слов из поискового запроса.')
    keep = []
    seen = set()
    for part in parts:
        if re.match(r'^Быстро, (точно|аккуратно)(,| и) с уч[её]том ', part):
            # Keep the qualifier verbatim, attached to the actual service.
            if not keep or keep[-1][-1:] != '.':
                return name, text, []
            qualifier = re.sub(r'^Быстро, (точно|аккуратно)(,| и) ', '', part)
            keep[-1] = keep[-1][:-1] + ' ' + qualifier
            reasons.append('Убрали обещание скорости и оставили критерии подбора, чтобы клиент понимал, как проходит услуга.')
            continue
        if _key(part) in seen:
            reasons.append('Убрали повтор, чтобы условия услуги читались один раз.')
        elif _FILLER.search(part) and not _CONDITION.search(part):
            reasons.append('Убрали рекламную фразу, чтобы было проще увидеть состав услуги.')
        else:
            seen.add(_key(part))
            keep.append(part)
    if not keep:
        return name, text, []
    if _key(keep[0]) == _key(proposed) and len(keep) > 1:
        if proposed == name:
            reasons.append('Убрали повтор названия, чтобы сразу показать условия услуги.')
        keep.pop(0)
    first = _sentence(_INTRO.sub('', keep[0]))
    # Keep the measured wording at the start and surface real alternatives in the title.
    if query and _key(query['text']) == _key(name) and first.casefold().startswith(name.casefold() + ' '):
        option = re.split(r'[.,:]| с подбором | для ', first[len(name) + 1:], maxsplit=1)[0]
        if re.fullmatch(r'[а-яё -]{3,35} или [а-яё -]{3,35}', option) and len(name + option) < 80:
            proposed = name + ' ' + option
            reasons.append('В названии сразу видны оба варианта услуги.')
    variants = re.fullmatch(r'(.+ с подбором [^—.]+) — ([а-яё, -]+ или [а-яё -]+)[.]?', first, re.I)
    if variants and variants[2].count(',') >= 2:
        first = variants[1] + '. Варианты — ' + variants[2] + '.'
        reasons.append('Выделили варианты отдельно, чтобы было проще выбрать подходящий.')
    # Recompose a factual list with its subject and qualifier. Do not split a time or a price.
    if ': ' in first and len(first) > 85:
        heading, details = first.split(': ', 1)
        if (_key(name) in _key(heading) and details.count(',') >= 2
                and not _CONDITION.search(heading.replace('без покрытия', ''))
                and re.match(r'^(обработка|коррекция|обрезная обработка|диагностика|очищение|замена|проверка|мойка|снятие) ', details)):
            first = heading + '. В услугу входят ' + details
            reasons.append('Отделили перечень работ от названия.')
    # If the title now states the options, open with a separate detail, not the new title again.
    if proposed != name and first.startswith(proposed + ' с подбором '):
        detail = first[len(proposed + ' с подбором '):].rstrip('.')
        if re.fullmatch(r'(?:(?:идеального|подходящего) )?(оттенка|цвета|размера|материала)', detail):
            noun = {'оттенка': 'оттенок', 'цвета': 'цвет', 'размера': 'размер', 'материала': 'материал'}
            first = 'Подбираем ' + noun[detail.split()[-1]] + '.'
    if 'вашими материалами — ' in first and 'Материалы приносит клиент.' in keep:
        action = first.split('вашими материалами — ', 1)[1]
        if (action.startswith('работаем с ') and action.endswith(' клиента.')
                and not _CONDITION.search(first) and len(first.split('вашими материалами')[0].split()) <= 2):
            first = _sentence(action)
            keep.remove('Материалы приносит клиент.')
            reasons.append('Объединили повторяющиеся условия о материалах клиента.')
    keep[0] = first
    inclusion = next((i for i, line in enumerate(keep) if i > 1 and _INCLUDED.search(line)), None)
    if inclusion and not any(re.match(r'^(?:это|также|затем|после|она|он|они|далее)\b', line, re.I)
                             for line in keep[1:inclusion + 1]):
        line = keep.pop(inclusion)
        keep.insert(1, re.sub(r'^Включает ', 'Услуга включает ', line))
        if line.lower().startswith(('при записи', 'материалы')):
            reasons.append('Подняли условие записи выше, чтобы клиент знал, что взять с собой.')
        else:
            reasons.append('Перенесли состав услуги в начало описания, чтобы клиент сразу видел, что входит в услугу.')
    elif len(keep) > 1 and _DURATION.match(keep[-1]) and len(keep[0]) > 95:
        keep.insert(0, keep.pop())
        reasons.append('Вынесли длительность в начало, чтобы было проще спланировать визит.')
    # A cosmetic rewrite by itself is not an improvement.
    if not reasons:
        return name, text, []
    return proposed, ' '.join(keep), list(dict.fromkeys(reasons))


def _changed(name, before, proposed, after):
    return _key(name) != _key(proposed) or _key(before) != _key(after)


def _review(item, prepare):
    if 'keywords' in item:
        item = dict(item, keywords=[keyword for keyword in item.get('keywords') or []
                                    if isinstance(keyword, dict) and isinstance(keyword.get('text'), str)
                                    and (keyword.get('source') != 'Wordstat' or
                                         (not incomplete_service_query(keyword['text'])
                                          and not is_unsafe_query(keyword['text'])[0]))])
    if item.get('accepted'):
        return dict(item)
    name, before = (item.get('original') or '').strip(), (item.get('description') or '').strip()
    proposed = (item.get('proposed') or '').strip() or name
    after = (item.get('proposed_description') or '').strip() or before
    result = dict(item, proposed=name, proposed_description=before, seo_revision=REVISION)
    result.pop('reason', None)
    result.pop('search_query', None)
    if not name or item.get('price_conflict'):
        return result
    query = query_for(name, item.get('keywords'), before)
    legacy = _legacy(name, before, after)
    source = before or _own_description(item)
    if legacy or (prepare and not item.get('seo_revision') and not _changed(name, before, proposed, after)):
        proposed, after, reasons = _rewrite(name, source, query)
        if source and not before:
            reasons.insert(0, 'Добавили сведения об этой услуге из каталога бизнеса, чтобы клиент видел условия до записи.')
        if not reasons:
            return result
        reason = ' '.join(reasons[:1] + reasons[-1:] if len(reasons) > 2 else reasons)
    else:
        # Preserve individually saved drafts. Never pass a search term off as their source.
        reason = item.get('reason') if item.get('seo_revision') == REVISION else None
        if not reason:
            if not before and after:
                reason = 'Добавили описание из сохранённого варианта, чтобы услугу можно было оценить до записи.'
            elif _key(name) != _key(proposed):
                reason = 'Предлагаем сохранённое название, чтобы услугу было проще отличить в списке.'
            else:
                reason = 'Сравните описание с сохранённой редакцией перед переносом на карту.'
    if not _changed(name, before, proposed, after) or len(after) > 1200 or len(proposed) > 240:
        return result
    basis, draft = (name + ' ' + source).lower(), (proposed + ' ' + after).lower()
    if Counter(_TERMS.findall(basis)) != Counter(_TERMS.findall(draft)):
        return result
    if set(_BENEFIT.findall(draft)) - set(_BENEFIT.findall(basis)):
        return result
    if proposed.startswith(name + ' — ') and _key(before) == _key(after):
        return result
    if (after and _key(after) != _key(before) and
            len(_SENTENCE.split(after)) != len({_key(part) for part in _SENTENCE.split(after)})):
        return result
    if _PROMISE.search(after) or _PROMISE.search(proposed) or (_key(after) == _key(name) and proposed == name):
        return result
    if any(_FILLER.search(line) for line in _SENTENCE.split(after)):
        return result
    if before and _key(after).startswith(_key(before) + ' ') and _key(after)[len(_key(before)) + 1:].startswith(_key(name) + ' '):
        return result
    result.update(proposed=proposed, proposed_description=after, reason=reason)
    if query:
        result['search_query'] = query
    return result


def _copy_key(text):
    # Detect boilerplate that differs only by punctuation or the order of sentences.
    return tuple(sorted(_key(part) for part in _SENTENCE.split(text or '') if part))


def review_catalog(items, *, prepare=False):
    """Keep all originals for manual editing. Only substantive changes carry a reason."""
    reviewed = [_review(item, prepare) for item in items if isinstance(item, dict)]
    titles = Counter(_key(item.get('original')) for item in reviewed)
    originals = Counter(_copy_key(item.get('description')) for item in reviewed)
    texts = Counter(_copy_key(item.get('proposed_description')) for item in reviewed)
    proposals = Counter(_key(item.get('proposed')) for item in reviewed)
    endings = Counter(_key(_SENTENCE.split(item['proposed_description'])[-1])
                      for item in reviewed if item.get('reason') and item.get('proposed_description'))
    for item in reviewed:
        if not item.get('reason') or item.get('accepted'):
            continue
        title = _key(item['proposed'])
        text = _copy_key(item['proposed_description'])
        last = _key(_SENTENCE.split(item['proposed_description'])[-1])
        if ((title != _key(item['original']) and (titles[title] or proposals[title] > 1))
                or (text and text != _copy_key(item.get('description')) and (originals[text] or texts[text] > 1))
                or (len(last.split()) >= 5 and endings[last] > 1 and not _CONDITION.search(last))):
            item.update(proposed=item['original'], proposed_description=item.get('description') or '')
            item.pop('reason')
            item.pop('search_query', None)
    return reviewed


def model_edit(item):
    """Treat a model response only as proposed wording, never as evidence for an offer."""
    from core.service_keyword_scoring import normalize_keyword_token

    name, before = item['original'], item['description']
    proposed, after = item['proposed'], item['proposed_description']
    if not _changed(name, before, proposed, after) or _legacy(name, before, after):
        return None
    original, draft = name + ' ' + before, proposed + ' ' + after

    def facts(text):
        return {normalize_keyword_token(word) for word in _words(text)
                if word not in ('и', 'в', 'на', 'с', 'к', 'по', 'для', 'из', 'от', 'или', 'а', 'у', 'при', 'во',
                                'это', 'что', 'входит', 'входят', 'услугу', 'услуга', 'включает')}

    if facts(draft) - facts(original) or not facts(name) <= facts(proposed):
        return None
    if not facts(before) <= facts(draft):
        return None
    if _key(proposed) != _key(name):
        if facts(proposed) - facts(name):
            return 'Вынесли деталь из описания в название, чтобы различать услуги уже в списке.'
        if item.get('search_query') and _key(proposed) == _key(item['search_query']['text']):
            return 'Привели название к формулировке из поиска, сохранив условия услуги.'
    if len(_words(after)) < len(_words(before)) and facts(before) <= facts(after):
        return 'Сократили повторяющиеся формулировки, чтобы клиент быстрее прочитал условия.'
    if len(_SENTENCE.split(after)) > len(_SENTENCE.split(before)) and len(before) >= 80:
        return 'Разделили длинное описание на части, чтобы условия было проще прочитать с телефона.'
    if facts(name) - facts(before) and facts(name) <= facts(after) and facts(before) - facts(name):
        return 'Уточнили в описании, к какой услуге относятся указанные условия.'
    return None
