"""Preview and collect branches for an existing LocalOS network."""

import csv
import io
import uuid
from math import cos, hypot, radians
from pathlib import PurePath
from urllib.parse import urlsplit

from services.company_registry_service import normalize_identity_url, normalize_text, resolve_company_coordinates
from services.initial_setup_registry_sources import MAP_PROVIDERS, card_id
from services.initial_setup_sources import clean, source_url

MAX_POINTS = 150
DISCOVERY_LIMIT = 50
MAX_INPUT_BYTES = 512_000
CARD_INTERVAL_SECONDS = 45
SAME_BRANCH_DISTANCE_M = 20
BRANCH_MAP_PROVIDERS = {'yandex', '2gis'}
DISCOVERY_JOB = 'initial_setup_network_discover'
HEADERS = {
    'название': 'name', 'name': 'name', 'адрес': 'address', 'address': 'address',
    'яндекс': 'link', 'яндекс карты': 'link', '2гис': 'link', '2gis': 'link',
    'google': 'link', 'google maps': 'link', 'ссылка': 'link', 'url': 'link',
}


def point_identity(provider, url):
    identity = card_id(provider, url)
    if identity or provider != 'google':
        return identity
    path = urlsplit(url).path
    # Google also serves stable /maps/place/... URLs whose identifier is part of the path.
    return url if path.startswith('/maps/place/') and '/data=' in path else ''


def network_context(cursor, business_id, actor, *, lock=False):
    # Only the network's canonical parent can expose or change its full list.
    cursor.execute("""SELECT n.id,n.name,n.owner_id,n.entity_group,
        (%s OR n.owner_id=%s) AS can_manage
        FROM networks n JOIN businesses b ON b.id=n.id AND b.network_id=n.id
        WHERE b.id=%s AND b.is_active IS NOT FALSE AND
          (%s OR n.owner_id=%s OR EXISTS (SELECT 1 FROM network_members m
           WHERE m.network_id=n.id AND m.user_id=%s AND m.status='active'))"""
        + (' FOR UPDATE OF n' if lock else ''),
        (bool(actor.get('is_superadmin')), actor['user_id'], business_id,
         bool(actor.get('is_superadmin')), actor['user_id'], actor['user_id']))
    return dict(cursor.fetchone() or {})


def can_enable(cursor, profile, actor, row):
    setup = (row or {}).get('data', {})
    if (not actor.get('is_superadmin') or not profile.get('owner_id') or profile.get('network_id')
            or (profile.get('address') or '').strip() or setup.get('started') or setup.get('saved')):
        return False
    cursor.execute("""SELECT NOT EXISTS (SELECT 1 FROM businessmaplinks WHERE business_id=%s)
        AND NOT EXISTS (SELECT 1 FROM networks WHERE id=%s) AS allowed""", (profile['id'], profile['id']))
    return bool(cursor.fetchone()['allowed'])


def enable(cursor, profile, actor, row):
    if not actor.get('is_superadmin'):
        raise PermissionError('Нужны права суперадмина.')
    business_id = profile['id']
    if profile.get('network_id') == business_id and network_context(cursor, business_id, actor):
        return
    if not can_enable(cursor, profile, actor, row):
        raise ValueError('Этот кабинет уже используется как точка. Откройте или создайте головной кабинет сети.')
    cursor.execute("""INSERT INTO networks (id,name,owner_id,description,entity_group,created_at,updated_at)
        SELECT id,name,owner_id,description,entity_group,NOW(),NOW() FROM businesses WHERE id=%s""", (business_id,))
    cursor.execute('UPDATE businesses SET network_id=id,updated_at=NOW() WHERE id=%s', (business_id,))


def file_text(name, data):
    from services.agent_source_ingestion import extract_text_from_agent_source_bytes

    if PurePath(name).suffix.lower() not in ('.xlsx', '.csv', '.tsv', '.txt'):
        raise ValueError('Загрузите XLSX, CSV, TSV или TXT.')
    if len(data) > MAX_INPUT_BYTES:
        raise ValueError('Размер файла не должен превышать 500 КБ.')
    text, error = extract_text_from_agent_source_bytes(data, name)
    if error:
        raise ValueError(error['message'])
    return text


def parse_rows(text):
    if not isinstance(text, str) or len(text.encode('utf-8')) > MAX_INPUT_BYTES:
        raise ValueError('Список слишком длинный.')
    lines = [line for line in text.lstrip('\ufeff').splitlines() if line.strip() and not line.startswith('sheet: ')]
    if not lines:
        raise ValueError('Вставьте ссылки или загрузите файл.')
    delimiter = '\t' if '\t' in lines[0] else ';' if ';' in lines[0] else ','
    try:
        table = list(csv.reader(lines, delimiter=delimiter))
    except csv.Error:
        raise ValueError('Не удалось прочитать таблицу. Проверьте формат файла.') from None
    headers = [HEADERS.get(cell.strip().casefold()) for cell in table[0]]
    has_header = 'link' in headers and all(header is not None for header in headers)
    body = table[1:] if has_header else table
    if len(body) > MAX_POINTS:
        raise ValueError(f'За один импорт можно добавить до {MAX_POINTS} точек.')
    rows = []
    for cells in body:
        values = dict(zip(headers, cells)) if has_header else {}
        links = [cell.strip() for index, cell in enumerate(cells)
                 if cell.strip() and (not has_header or index < len(headers) and headers[index] == 'link')]
        rows.append({'name': values.get('name', ''), 'address': values.get('address', ''), 'links': links})
    if not rows:
        raise ValueError('В файле нет строк с точками.')
    return rows


def normalized_rows(rows):
    if not isinstance(rows, list) or not 1 <= len(rows) <= MAX_POINTS:
        raise ValueError(f'Добавьте от 1 до {MAX_POINTS} точек.')
    result, seen = [], set()
    for index, raw in enumerate(rows, 1):
        raw = raw if isinstance(raw, dict) else {}
        entry = {'row': index, 'name': clean(raw.get('name'), 200), 'address': clean(raw.get('address'), 300),
                 'links': [], 'status': 'new'}
        values = raw.get('links')
        identities, providers = set(), set()
        if not isinstance(values, list) or not 1 <= len(values) <= 3:
            entry.update(status='invalid', note='Укажите от одной до трёх прямых ссылок на карты.')
            values = []
        for value in values:
            try:
                kind, provider, url = source_url(value)
                identity = point_identity(provider, url) if kind == 'map' else ''
                if not identity or provider in providers:
                    raise ValueError
            except ValueError:
                entry.update(status='invalid', note='Нужна прямая ссылка на точку, по одной на площадку.')
                continue
            providers.add(provider)
            identities.add((provider, identity))
            entry['links'].append({'provider': provider, 'url': url, 'identity': identity})
        if entry['status'] != 'invalid':
            if identities & seen:
                entry.update(status='duplicate', note='Эта карточка уже есть в списке.')
            else:
                seen |= identities
        result.append(entry)
    return result


def _existing_points(cursor, network_id):
    cursor.execute("""SELECT b.id,b.name,b.address,b.city,COALESCE(array_agg(m.url)
        FILTER (WHERE m.url IS NOT NULL),'{}') urls, s.data->'sources' AS sources,
        s.data->'opportunities' AS opportunities,
        s.data->'completion'->>'status' completion_status, s.data->'completion_job'->>'id' completion_id,
        s.data->'draft_job'->>'id' draft_id, s.data->'completion'->'stages' stages
        FROM businesses b LEFT JOIN businessmaplinks m ON m.business_id=b.id
        LEFT JOIN initial_business_setups s ON s.business_id=b.id
        WHERE b.network_id=%s AND b.id<>%s AND b.is_active IS NOT FALSE
        GROUP BY b.id,s.business_id ORDER BY b.name,b.id""", (network_id, network_id))
    return cursor.fetchall()


def _identities(point):
    for source in (point.get('sources') or {}).values():
        if source.get('kind') == 'map' and not source.get('competitor'):
            yield source['provider'], source['url']
    for url in point['urls']:
        try:
            kind, provider, canonical = source_url(url)
        except ValueError:
            continue
        if kind == 'map':
            yield provider, canonical


def _branch_key(name, city, address):
    values = tuple(normalize_text(value).replace('ё', 'е') for value in (name, city, address))
    return values if all(values) and any(character.isdigit() for character in values[2]) else None


def _nearby_coordinates(left, right):
    lat1, lon1 = resolve_company_coordinates(left)
    lat2, lon2 = resolve_company_coordinates(right)
    if None in (lat1, lon1, lat2, lon2):
        return False
    distance = 111_320 * hypot(lat1 - lat2, (lon1 - lon2) * cos(radians((lat1 + lat2) / 2)))
    return distance <= SAME_BRANCH_DISTANCE_M


def _same_registry_branch(left, right):
    if left['id'] == right['id']:
        return True
    key = _branch_key(left['display_name'], left['city'], left['address'])
    return bool(key and key == _branch_key(right['display_name'], right['city'], right['address'])
                and _nearby_coordinates(left, right))


def _registry_matches(cursor, network, link):
    cursor.execute("""SELECT DISTINCT l.id,l.company_id,l.display_name,l.address,l.city,l.latitude,l.longitude,
        EXISTS (SELECT 1 FROM business_company_links bc JOIN businesses other ON other.id=bc.business_id
            WHERE bc.company_location_id=l.id AND other.is_active IS NOT FALSE
              AND other.network_id IS DISTINCT FROM %s AND other.owner_id IS DISTINCT FROM %s) AS outside_owner
        FROM company_external_profiles p JOIN company_locations l ON l.id=p.company_location_id
        WHERE p.provider=ANY(%s) AND p.status='active' AND l.status='active'
          AND (p.external_id=%s OR p.canonical_url=%s)
          AND NOT (
              p.external_id IS NULL AND COALESCE(p.metadata_json->'initial_setup'->>'business_id','')<>''
              AND COALESCE(BTRIM(l.address),'')='' AND l.latitude IS NULL AND l.longitude IS NULL
              AND NOT EXISTS (SELECT 1 FROM business_company_links bc WHERE bc.company_location_id=l.id
                  AND (bc.business_id<>%s OR p.metadata_json->'initial_setup'->>'business_id'<>%s))
          )
        LIMIT 2""",
        (network['id'], network['owner_id'], list(MAP_PROVIDERS[link['provider']]), link['identity'],
         normalize_identity_url(link['url']), network['id'], network['id']))
    return cursor.fetchall()


def _group_import_rows(entries, locations):
    """Combine separate one-card rows only when each has exactly one matching counterpart."""
    def same_point(entry, other):
        return any({provider, other_provider} == BRANCH_MAP_PROVIDERS and _same_registry_branch(location, other_location)
                   for provider, location in locations[entry['row']].items()
                   for other_provider, other_location in locations[other['row']].items())

    singles = [entry for entry in entries if entry['status'] == 'new' and len(entry['links']) == 1
               and locations[entry['row']]]
    candidates = {entry['row']: [other for other in singles if other is not entry and same_point(entry, other)]
                  for entry in singles}
    for entry in singles:
        if entry['status'] != 'new':
            continue
        matches = candidates[entry['row']]
        if not matches:
            continue
        if len(matches) != 1 or len(candidates[matches[0]['row']]) != 1:
            entry.update(status='conflict', note='У филиала несколько подходящих карточек. Проверьте ссылки.')
            continue
        other = matches[0]
        entry['links'] += other['links']
        locations[entry['row']].update(locations[other['row']])
        other.update(status='duplicate', note=f"Карточка добавлена к строке {entry['row']}.")

    remaining = [entry for entry in entries if entry['status'] == 'new' and locations[entry['row']]]
    for index, entry in enumerate(remaining):
        for other in remaining[index + 1:]:
            if same_point(entry, other):
                note = 'У филиала несколько подходящих карточек. Проверьте ссылки.'
                entry.update(status='conflict', note=note)
                other.update(status='conflict', note=note)


def preview(cursor, network, rows):
    result = normalized_rows(rows)
    matches, point_maps = {}, {}
    for point in _existing_points(cursor, network['id']):
        for provider, url in _identities(point):
            if identity := point_identity(provider, url):
                point_id = str(point['id'])
                matches.setdefault((provider, identity), set()).add(point_id)
                point_maps.setdefault(point_id, {}).setdefault(provider, set()).add(identity)
    locations = {}
    for entry in result:
        if entry['status'] != 'new':
            continue
        registry_locations = locations[entry['row']] = {}
        for link in entry['links']:
            hits = _registry_matches(cursor, network, link)
            if len(hits) > 1 or any(hit['outside_owner'] for hit in hits):
                entry.update(status='conflict', note='Карточка связана с несколькими точками или другим кабинетом.')
                break
            if hits:
                registry_locations[link['provider']] = hits[0]

    _group_import_rows(result, locations)

    cursor.execute("""SELECT b.id AS point_id,l.id,l.display_name,l.address,l.city,l.latitude,l.longitude
        FROM businesses b JOIN business_company_links bc ON bc.business_id=b.id
        JOIN company_locations l ON l.id=bc.company_location_id AND l.status='active'
        WHERE b.network_id=%s AND b.id<>%s AND b.is_active IS NOT FALSE""", (network['id'], network['id']))
    existing_locations = cursor.fetchall()
    seen_locations = set()
    for entry in result:
        if entry['status'] != 'new':
            continue
        registry_locations = locations[entry['row']]
        distinct_locations = {location['id'] for location in registry_locations.values()}
        verified_pair = (set(registry_locations) == BRANCH_MAP_PROVIDERS
                         and _same_registry_branch(registry_locations['yandex'], registry_locations['2gis']))
        if len(distinct_locations) > 1 and not verified_pair:
            entry.update(status='conflict', note='Карточки относятся к разным филиалам в реестре.')
            continue
        location = registry_locations.get('yandex') or next(iter(registry_locations.values()), None)
        if location:
            entry['name'] = entry['name'] or location['display_name'] or ''
            entry['address'] = entry['address'] or location['address'] or ''
        exact = [matches.get((link['provider'], link['identity']), set()) for link in entry['links']]
        known_points = set().union(*exact)
        if len(known_points) > 1 and verified_pair and all(len(found) == 1 for found in exact):
            entry.update(status='duplicate', note='Обе карточки уже добавлены в сеть.')
            continue
        if len(known_points) <= 1 and not all(exact):
            for provider, location in registry_locations.items():
                for existing in existing_locations:
                    point_id = str(existing['point_id'])
                    other_providers = point_maps.get(point_id, {}).keys()
                    if existing['id'] == location['id'] or any(
                        {provider, other_provider} == BRANCH_MAP_PROVIDERS and _same_registry_branch(location, existing)
                        for other_provider in other_providers
                    ):
                        known_points.add(point_id)
        if len(known_points) > 1:
            entry.update(status='conflict', note='Карточки связаны с разными существующими кабинетами.')
            continue
        if known_points:
            point_id = next(iter(known_points))
            stored = point_maps.get(point_id, {})
            if any(link['provider'] in stored and link['identity'] not in stored[link['provider']]
                   for link in entry['links']):
                entry.update(status='conflict', note='У точки уже другая карточка на этой площадке.')
                continue
            entry.update(status='existing', point_id=point_id)
        if location:
            if distinct_locations & seen_locations:
                entry.update(status='duplicate', note='Эта точка уже указана в другой строке списка.')
                continue
            seen_locations.update(distinct_locations)
            for link in entry['links']:
                linked = registry_locations.get(link['provider'])
                if linked:
                    link.update(location_id=str(linked['id']), company_id=str(linked['company_id']))
            entry.update(location_id=str(location['id']), company_id=str(location['company_id']))
    return result


def import_companies(cursor, network, actor, companies):
    """Consume an owner-submitted XML feed using the same identity checks and queue."""
    import re
    from services import initial_business_setup

    created, skipped = {}, []
    stats = dict(total=len(companies),with_coordinates=0,with_phone=0,with_email=0,
                 duplicates_skipped=0, skipped=skipped)
    rows, indexes, without_url = [], [], []
    for number, company in enumerate(companies,1):
        identifier = str(company.get('yandex_org_id') or '').strip()
        if company.get('closed'):
            skipped.append({'row':number,'reason':'closed'})
        elif not identifier and company.get('name') and company.get('address'):
            without_url.append(number)
        elif not re.fullmatch('[0-9]{1,24}',identifier):
            skipped.append({'row':number,'reason':'check_identity'})
        else:
            rows.append({'name':company.get('name'), 'address':company.get('address'),
                         'links':['https://yandex.ru/maps/org/'+identifier]})
            indexes.append(number)
    for offset in range(0,len(rows),MAX_POINTS):
        batch = rows[offset:offset+MAX_POINTS]
        new = {}
        apply(cursor,network,actor,batch,list(range(1,len(batch)+1)),created=new)
        for idx in range(1,len(batch)+1):
            number=indexes[offset+idx-1]
            if idx in new:
                created[number]=new[idx]
            else:
                stats['duplicates_skipped']+=1
                skipped.append({'row':number,'reason':'existing_or_conflict'})
    if without_url:
        cursor.execute('SELECT name,address FROM businesses WHERE network_id=%s',(network['id'],))
        existing = {(normalize_text(item['name']),normalize_text(item['address'])) for item in cursor.fetchall()}
        for number in without_url:
            item = companies[number-1]
            identity = normalize_text(item['name']),normalize_text(item['address'])
            if not all(identity) or identity in existing:
                stats['duplicates_skipped']+=1
                skipped.append({'row':number,'reason':'existing_or_conflict'})
                continue
            existing.add(identity)
            bid = str(uuid.uuid4())
            cursor.execute("""INSERT INTO businesses(id,owner_id,network_id,name,address,entity_group,is_active)
                VALUES (%s,%s,%s,%s,%s,%s,TRUE)""", (bid,network['owner_id'],network['id'],item['name'],
                            item['address'],network['entity_group'] or 'client'))
            created[number]=bid
            if initial_business_setup.enabled() and initial_business_setup.installed(cursor):
                row = initial_business_setup.init(cursor,bid,'staff' if actor.get('is_superadmin') else 'owner')
                row['data'].update(started=True,network_import=True)
                initial_business_setup.schedule_preparation(cursor,row,actor['user_id'])
                initial_business_setup.persist(cursor,row)
    for number, bid in created.items():
        item = companies[number-1]
        lat,lon = resolve_company_coordinates(item)
        cursor.execute("""UPDATE businesses SET geo_lat=%s,geo_lon=%s,working_hours=%s,
                       phone=%s,email=%s WHERE id=%s AND network_id=%s AND owner_id=%s""",
                       (lat,lon,item.get('working_hours'),item.get('phone'),item.get('email'),
                        bid,network['id'],network['owner_id']))
        if lat is not None and lon is not None:
            stats['with_coordinates']+=1
        if item.get('phone'):
            stats['with_phone']+=1
        if item.get('email'):
            stats['with_email']+=1
    return [created[number] for number in sorted(created)], stats


def apply(cursor, network, actor, rows, selected, *, created=None):
    from services import initial_business_setup as setup

    if not isinstance(selected, list) or any(type(number) is not int for number in selected):
        raise ValueError('Выберите строки для добавления.')
    if not isinstance(rows, list) or not 1 <= len(rows) <= MAX_POINTS:
        raise ValueError(f'Добавьте от 1 до {MAX_POINTS} точек.')
    accepted = {number for number in selected}
    selected_rows = [row for number, row in enumerate(rows, 1) if number in accepted]
    if not selected_rows:
        return 0
    candidates = preview(cursor, network, selected_rows)
    cursor.execute("""SELECT COALESCE(GREATEST(0,CEIL(EXTRACT(EPOCH FROM MAX(j.next_attempt_at)-NOW()))::int
        + %s),0) AS delay
        FROM operator_async_jobs j JOIN businesses b ON b.id=j.business_id
        WHERE b.network_id=%s AND j.kind='initial_setup_source' AND j.status='queued'""",
        (CARD_INTERVAL_SECONDS, network['id']))
    schedule = cursor.fetchone()['delay'] or 0
    applied = 0
    for point in candidates:
        if point['status'] not in ('new', 'existing'):
            continue
        point_id = point.get('point_id')
        if created is not None and point_id:
            continue
        label_pending = False
        if not point_id:
            label_pending = not point['name']
            point_id = str(uuid.uuid4())
            cursor.execute("""INSERT INTO businesses(id,owner_id,network_id,name,address,entity_group,is_active)
                VALUES (%s,%s,%s,%s,%s,%s,TRUE)""",
                (point_id, network['owner_id'], network['id'], point['name'] or f"{network['name']} · точка",
                 point['address'] or None, network['entity_group'] or 'client'))
            if created is not None:
                created[point['row']] = point_id
        # Existing primary links stay in place. In a new paired cabinet, use the
        # Yandex location as primary and retain the exact 2GIS capture separately.
        for link in sorted(point['links'], key=lambda item: item['provider'] != 'yandex'):
            if not link.get('location_id'):
                continue
            cursor.execute("""INSERT INTO business_company_links
                (business_id,company_id,company_location_id,relation_role,is_primary)
                SELECT %s,%s,%s,'owner',NOT EXISTS
                (SELECT 1 FROM business_company_links WHERE business_id=%s AND is_primary IS TRUE)
                WHERE NOT EXISTS (SELECT 1 FROM business_company_links WHERE business_id=%s AND company_location_id=%s)
                ON CONFLICT DO NOTHING""",
                (point_id, link['company_id'], link['location_id'], point_id, point_id, link['location_id']))
        child = setup.init(cursor, point_id, 'staff' if actor.get('is_superadmin') else 'owner')
        previous = setup.fingerprint(child['data'])
        child['data'].update(started=True, network_import=True)
        if label_pending:
            child['data']['network_label_pending'] = True
        for link in point['links']:
            prior = next((source for source in child['data'].get('sources', {}).values()
                         if not source.get('competitor') and source.get('provider') == link['provider']
                   and point_identity(link['provider'], source['url']) == link['identity']
                         ), None)
            cursor.execute('SELECT url FROM businessmaplinks WHERE business_id=%s', (point_id,))
            stored = cursor.fetchall()
            if not any(point_identity(link['provider'], item['url']) == link['identity'] for item in stored):
                cursor.execute("""INSERT INTO businessmaplinks (id,business_id,user_id,url,map_type)
                    VALUES (%s,%s,%s,%s,%s)""",
                    (str(uuid.uuid4()), point_id, network['owner_id'], link['url'], link['provider']))
            if prior:
                if link.get('location_id'):
                    prior.setdefault('registry_location_id', link['location_id'])
                continue
            child['data']['seo_dirty'] = True
            key = setup.register_source(child, link['url'])
            if link.get('location_id'):
                child['data']['sources'][key]['registry_location_id'] = link['location_id']
            if not setup.enabled():
                continue
            setup.queue_source(cursor, child, actor['user_id'], key)
            delay_job(cursor, child['data']['sources'][key].get('job_id'), schedule)
            schedule += CARD_INTERVAL_SECONDS
        # One durable job per selected point, in the transaction that creates it.
        if child['data'].get('seo_dirty') or not child['data'].get('completion'):
            setup.schedule_preparation(cursor, child, actor['user_id'])
        if previous != setup.fingerprint(child['data']):
            setup.persist(cursor, child)
        applied += 1
    return applied


def finish_card(cursor, row, actor_id, key):
    from services import initial_business_setup as setup

    source = row['data']['sources'][key]
    if source['kind'] != 'map' or source.get('competitor'):
        return
    if source['status'] == 'unavailable' and source.get('note', '').startswith('Яндекс временно ограничил'):
        attempt = int(source.get('attempt', 0))
        if attempt < 3:
            setup.queue_source(cursor, row, actor_id, key, retry=True)
            delay_job(cursor, source['job_id'], 300 if attempt == 1 else 900)
            source['note'] = 'Яндекс временно ограничил чтение. Повторим позже.'
        return
    if source['status'] != 'ready':
        return
    observations = {entry['field']: entry['text'] for entry in source.get('profile', [])}
    name = source.get('name') if row['data'].pop('network_label_pending', False) else None
    cursor.execute("""UPDATE businesses SET name=COALESCE(%s,name),
        address=COALESCE(NULLIF(address,''),%s), city=COALESCE(NULLIF(city,''),%s),
        geo_lat=COALESCE(geo_lat,%s), geo_lon=COALESCE(geo_lon,%s), updated_at=NOW()
        WHERE id=%s""", (name, observations.get('address'),
                          observations.get('city'), source.get('latitude'), source.get('longitude'),
                          row['business_id']))
    # Discover neighbours once, after all cards of this point have settled.
    setup.schedule_preparation(cursor, row, actor_id)


def retry(cursor, network_id, actor, point_id, key, kind):
    from services import initial_business_setup as setup, initial_setup_reviews

    if not isinstance(point_id, str) or not isinstance(key, str):
        raise ValueError('Выберите карточку точки.')
    cursor.execute("""SELECT id FROM businesses WHERE id=%s AND network_id=%s AND id<>%s
        AND is_active IS NOT FALSE FOR UPDATE""", (point_id, network_id, network_id))
    if not cursor.fetchone():
        raise ValueError('Точка недоступна.')
    child = setup.load(cursor, point_id, lock=True)
    source = (child.get('data', {}).get('sources') or {}).get(key, {})
    if not source or source.get('competitor') or source.get('kind') != 'map':
        raise ValueError('Карточка недоступна.')
    if kind == 'reviews':
        initial_setup_reviews.queue(cursor, child, actor['user_id'], key, retry=True)
    elif source.get('status') in ('unavailable', 'queued', 'link_only'):
        if setup._source_is_reading(cursor, point_id, source):
            return
        source['status'] = 'unavailable'
        setup.queue_source(cursor, child, actor['user_id'], key, retry=True)
    else:
        raise ValueError('Повторное чтение этой карточки сейчас недоступно.')
    setup.schedule_preparation(cursor, child, actor['user_id'], retry=True)
    setup.persist(cursor, child)


def _group_point_cards(points, records):
    """Project verified cross-provider pairs as one point without changing the registry."""
    locations = {}
    for point, record in zip(points, records, strict=True):
        signature = _branch_key(point['name'], record['city'], point['address'])
        if signature:
            locations.setdefault(signature, []).append((point, record))

    def read_cards(point, record):
        for card in point['cards']:
            provider = card['provider']
            if (provider in BRANCH_MAP_PROVIDERS and card['status'] == 'ready'
                    and point_identity(provider, card['url'])):
                yield provider, (record['sources'] or {}).get(card.get('key'))

    grouped, covered = {}, set()
    for matches in locations.values():
        if len(matches) != 2:
            continue
        (first, first_record), (second, second_record) = matches
        pair = next((provider for provider, source in read_cards(first, first_record)
                     for other_provider, other_source in read_cards(second, second_record)
                     if provider != other_provider and _nearby_coordinates(source, other_source)), None)
        if pair is None:
            continue
        primary, other = (first, second) if pair == 'yandex' else (second, first)
        partner_states = {primary['partners'], other['partners']}
        partners = next((state for state in ('running', 'queued', 'ready', 'failed')
                         if state in partner_states), 'waiting_for_address')
        grouped[primary['id']] = {**primary, 'cards': primary['cards'] + other['cards'], 'partners': partners}
        covered.add(other['id'])
    return [grouped.get(point['id'], point) for point in points if point['id'] not in covered]


def view(cursor, network):
    points = _existing_points(cursor, network['id'])
    job_ids = set()
    for point in points:
        for item in (point['sources'] or {}).values():
            job_ids.update((item.get('job_id'), (item.get('reviews_job') or {}).get('id')))
        job_ids.add((point['opportunities'] or {}).get('job_id'))
        job_ids.update((point.get('completion_id'),point.get('draft_id')))
    job_ids.discard(None)
    jobs = {}
    if job_ids:
        cursor.execute("""SELECT id,status FROM operator_async_jobs WHERE id=ANY(%s)
            AND business_id=ANY(%s)""", (list(job_ids), [str(point['id']) for point in points]))
        jobs = {str(job['id']): job['status'] for job in cursor.fetchall()}
    result, partners = [], {}
    for point in points:
        point_sources, represented = [], set()
        for key, source in (point['sources'] or {}).items():
            if source['kind'] != 'map' or source.get('competitor'):
                continue
            provider = source['provider']
            represented.add((provider, point_identity(provider, source['url'])))
            status = source['status']
            if status == 'queued':
                job_status = jobs.get(source.get('job_id'))
                status = job_status if job_status in ('queued', 'running') else 'unavailable'
            review = source.get('review_import')
            if review_id := (source.get('reviews_job') or {}).get('id'):
                job_status = jobs.get(review_id)
                review = {'status': job_status if job_status in ('queued', 'running') else 'unavailable',
                          'count': (review or {}).get('count')}
            if not review:
                review = {'status': 'unsupported' if provider != 'yandex' else 'waiting_for_card'}
            point_sources.append({'key': key, 'point_id': str(point['id']),
                                  'url': source['url'], 'provider': provider, 'status': status,
                                  'note': source.get('note'), 'reviews': review,
                                  'checked_at': source.get('checked_at'),
                                  'capture_method': source.get('capture_method')})
        for provider, url in _identities(point):
            identity = point_identity(provider, url)
            if identity and (provider, identity) not in represented:
                represented.add((provider, identity))
                point_sources.append({'point_id': str(point['id']), 'url': url, 'provider': provider, 'status': 'saved'})
        opportunity = point['opportunities'] or {}
        partner_state = opportunity.get('status') or 'waiting_for_address'
        if partner_state in ('queued', 'running'):
            job_status = jobs.get(opportunity.get('job_id'))
            partner_state = job_status if job_status in ('queued', 'running') else 'failed'
        if partner_state == 'ready' and not opportunity.get('has_location'):
            partner_state = 'waiting_for_address'
        for candidate in opportunity.get('partners') or []:
            previous = partners.get(candidate['id'])
            if previous is None or candidate['distance_m'] < previous['distance_m']:
                partners[candidate['id']] = {**candidate, 'point_name': point['name']}
        active = any(jobs.get(point.get(field)) in ('queued','running') for field in ('completion_id','draft_id'))
        status = 'working' if active else point.get('completion_status') or 'pending'
        if not active and status=='working':
            status = 'needs_attention'
        stages = point.get('stages') or {}
        result.append({'id': str(point['id']), 'setup_status':status,
                       'setup_gaps':[key for key,value in stages.items() if value.get('status')!='ready'], 'name': point['name'], 'address': point['address'],
                       'cards': point_sources, 'partners': partner_state})
    cursor.execute("""SELECT id,status,result_json FROM operator_async_jobs
        WHERE business_id=%s AND kind=%s ORDER BY created_at DESC LIMIT 1""", (network['id'], DISCOVERY_JOB))
    job = cursor.fetchone() or {}
    discovery = {'id': str(job['id']), 'status': job['status'], **(job['result_json'] or {})} if job else None
    return {'name': network['name'], 'can_manage': network['can_manage'], 'points': _group_point_cards(result, points),
            'partners': sorted(partners.values(), key=lambda item: item['distance_m']),
            'discovery': discovery,
            'working': job.get('status') in ('queued', 'running') or any(point['setup_status']=='working' or point['partners'] in ('queued', 'running') or any(
                card['status'] in ('queued', 'running') or (card.get('reviews') or {}).get('status') in ('queued', 'running')
                for card in point['cards']) for point in result)}


def delay_job(cursor, job_id, seconds):
    if job_id and seconds > 0:
        cursor.execute("""UPDATE operator_async_jobs
            SET next_attempt_at=NOW()+make_interval(secs => %s)
            WHERE id=%s AND status='queued'""", (seconds, job_id))


def discover(cursor, network):
    """Exact brand matches in the existing public map registry; return suggestions for review."""
    cursor.execute("""SELECT l.id,l.display_name,l.address,array_agg(p.canonical_url ORDER BY p.provider,p.id) urls
        FROM companies c JOIN company_locations l ON l.company_id=c.id AND l.status='active'
        JOIN company_external_profiles p ON p.company_location_id=l.id
          AND p.status='active' AND p.canonical_url IS NOT NULL AND p.provider=ANY(%s)
        WHERE c.merged_into_company_id IS NULL AND c.status IN ('active','observed')
          AND (LOWER(BTRIM(c.canonical_name))=LOWER(BTRIM(%s)) OR EXISTS (
          SELECT 1 FROM business_company_links bc JOIN businesses b ON b.id=bc.business_id
          WHERE b.network_id=%s AND bc.company_id=c.id AND b.is_active IS NOT FALSE))
          AND NOT EXISTS (SELECT 1 FROM business_company_links bc JOIN businesses b ON b.id=bc.business_id
          WHERE bc.company_location_id=l.id AND b.network_id=%s AND b.is_active IS NOT FALSE)
        GROUP BY l.id,l.display_name,l.address ORDER BY l.display_name,l.id LIMIT %s""",
        ([alias for group in MAP_PROVIDERS.values() for alias in group], network['name'],
         network['id'], network['id'], DISCOVERY_LIMIT))
    rows = []
    for location in cursor.fetchall():
        links = {}
        for url in location['urls']:
            try:
                kind, provider, canonical = source_url(url)
            except ValueError:
                continue
            if kind == 'map' and point_identity(provider, canonical):
                links.setdefault(provider, canonical)
        if links:
            rows.append({'name': location['display_name'], 'address': location['address'], 'links': list(links.values())})
    return rows


def start_discovery(cursor, network, actor):
    from services.operator_async_jobs import create_operator_async_job

    cursor.execute("""SELECT id FROM operator_async_jobs WHERE business_id=%s AND kind=%s
        AND (status IN ('queued','running') OR created_at > NOW()-INTERVAL '1 minute') LIMIT 1""",
        (network['id'], DISCOVERY_JOB))
    if not cursor.fetchone():
        create_operator_async_job(cursor, user_id=actor['user_id'], action_id=None, business_id=network['id'],
            kind=DISCOVERY_JOB, payload={}, idempotency_key='network-point-discovery:' + uuid.uuid4().hex,
            stage='Ищем остальные точки', max_attempts=1)


def process_discovery(job):
    from database_manager import DatabaseManager
    from services.business_permissions import load_actor
    from services.initial_setup_opportunities import _observe_search_results
    from services.initial_setup_sources import read_yandex_places
    from urllib3.exceptions import HTTPError

    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        actor = load_actor(cursor, job['user_id'])
        network = network_context(cursor, job['business_id'], actor)
        if not network.get('can_manage'):
            return {'state': 'obsolete'}
        cursor.execute("""SELECT DISTINCT ON (city) city, geo_lat,geo_lon FROM businesses
            WHERE network_id=%s AND is_active IS NOT FALSE AND NULLIF(BTRIM(city),'') IS NOT NULL
              AND geo_lat BETWEEN -90 AND 90 AND geo_lon BETWEEN -180 AND 180
            ORDER BY city,id LIMIT 3""", (network['id'],))
        centers = cursor.fetchall()
        db.conn.rollback()
        found = {}
        checked = 0
        for center in centers:
            try:
                candidates = read_yandex_places(center['city'], network['name'], float(center['geo_lat']),
                                               float(center['geo_lon']), 0.5, 0.5)
            except (HTTPError, OSError, ValueError):
                continue
            checked += 1
            for candidate in candidates:
                if candidate['name'].strip().casefold() == network['name'].strip().casefold():
                    found.setdefault(candidate['source_url'], candidate)
        network = network_context(cursor, job['business_id'], load_actor(cursor, job['user_id']))
        if not network.get('can_manage'):
            return {'state': 'obsolete'}
        cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s
            AND status='running' FOR UPDATE""", (job['id'], job['lease_token']))
        if not cursor.fetchone():
            return {'state': 'obsolete'}
        if found:
            _observe_search_results(db.conn, list(found.values())[:DISCOVERY_LIMIT])
        rows = discover(cursor, network)
        candidates = preview(cursor, network, rows) if rows else []
        db.conn.commit()
        return {'state': 'ready', 'cities_checked': checked, 'cities_available': len(centers),
                'rows': [row for row in candidates if row['status'] != 'existing']}
    finally:
        db.rollback_and_close()
