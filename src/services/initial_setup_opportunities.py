"""First local opportunities, using the company and creator catalogs."""
import math
import re
import time
import uuid
from urllib.parse import urlsplit

from psycopg2.extras import Json
from urllib3.exceptions import HTTPError

from services import initial_business_setup as setup
from services.business_permissions import load_actor, require_permission
from services.company_registry_service import normalize_identity_url, observe_company_candidate, resolve_company_coordinates
from services.initial_setup_sources import read_yandex_places
from services.lead_journey_service import CREATOR_GAP_PREFIX
from services.operator_async_jobs import create_operator_async_job

KIND = 'initial_setup_opportunities'
RADIUS_KM = 2
RESULT_LIMIT = 5
SEARCH_LIMIT = 8
SEARCH_PROVIDER = 'apify_yandex'
PARTNER_APIFY_CAP_CENTS = 4
DEFAULT_CATEGORIES = ('коворкинг', 'бизнес-центр', 'организация мероприятий')
PARTNER_CATEGORIES = {
    'children': ('детский центр', 'детский клуб', 'школа танцев', 'детская одежда', 'парк развлечений'),
    'automotive': ('автомойка', 'шиномонтаж', 'автозапчасти', 'прокат автомобилей', 'автоподбор'),
    'healthcare': ('медицинская лаборатория', 'фитнес-клуб', 'аптека'),
    'beauty': ('студия йоги', 'фитнес', 'магазин косметики', 'фотостудия', 'ювелирный'),
    'food': ('коворкинг', 'фитнес', 'школа', 'магазин продуктов', 'организация мероприятий'),
    'lodging': ('экскурсии', 'прокат', 'кафе', 'туристическое агентство', 'трансфер'),
    'production': ('рекламное агентство', 'типография', 'коворкинг', 'организация мероприятий'),
}


def categories(activity):
    name = activity.casefold()
    if 'детск' in name and any(term in name for term in ('парикмахер', 'стриж', 'салон')):
        return PARTNER_CATEGORIES['children']
    for kind, stems in (
        ('automotive', ('auto_service', 'автосервис', 'кузов', 'авторемонт')),
        ('healthcare', ('healthcare', 'клиник', 'медицин', 'эндокрин', 'стоматолог')),
        ('beauty', ('beauty','salon','парикмахер','красот','космет','лазер','массаж')),
        ('food', ('food','cafe','коф','морожен','кондитер','ресторан','ice cream')),
        ('lodging', ('hotel','апартамент','аренд','гостиниц','гостев')),
        ('production', ('manufactur','пошив','мерч','производ','экспертиз','резка')),
    ):
        if any(stem in name for stem in stems):
            return PARTNER_CATEGORIES[kind]
    return DEFAULT_CATEGORIES



def address_scope(profile):
    return (profile.get('city'), profile.get('address'), profile.get('country'))


def opportunity_scope(profile, activity):
    return setup.fingerprint(address_scope(profile), activity, resolve_company_coordinates(profile))


def queue(cursor, row, profile, actor_id, *, refresh=False, native_only=False):
    data = row['data']
    previous = data.get('opportunities') or {}
    city = str(profile.get('city') or '').strip()
    activity = data.get('activity_type') or str(profile.get('business_type') or '')
    scope = opportunity_scope(profile, activity)
    if previous and not refresh and previous.get('scope') == scope and previous.get('status') != 'needs_city':
        return
    if previous.get('scope') == scope and previous.get('job_id') and previous.get('status') == 'queued':
        cursor.execute("SELECT status FROM operator_async_jobs WHERE id=%s AND business_id=%s",
                       (previous['job_id'],row['business_id']))
        if (cursor.fetchone() or {}).get('status') in ('queued','running'):
            return
    city = str(profile.get('city') or '').strip()
    if not city and not (data.get('network_import') and map_center(profile, data.get('sources', {}).values())[0] is not None):
        data['opportunities'] = {**previous, 'status': 'needs_city'}
        return
    job = create_operator_async_job(cursor, user_id=actor_id, action_id=None, business_id=row['business_id'],
        kind=KIND, idempotency_key=setup.setup_job_key(row, 'initial-opportunities', row['revision']),
        stage='Ищем партнёров и блогеров', payload={'native_only': native_only}, max_attempts=1)
    if previous.get('scope') != scope:
        previous = {}
    data['opportunities'] = {**previous, 'status': 'queued', 'job_id': job['id'], 'scope': scope, 'phase': 'database'}


def map_center(profile, sources):
    coordinates = resolve_company_coordinates(profile)
    if coordinates != (None, None):
        return coordinates
    for source in sources:
        if source.get('kind') == 'map' and source.get('status') == 'ready' and not source.get('competitor'):
            coordinates = resolve_company_coordinates(source)
            if coordinates != (None, None):
                return coordinates
    return None, None


def _partner_name(name):
    words = re.sub(r'[^а-яёa-z0-9]+', ' ', name.casefold()).split()
    if words and words[0] in ('клиника', 'автосервис', 'салон', 'ооо', 'ип'):
        words = words[1:]
    return ' '.join(words)


def nearby(cursor, business_id, lat, lon, suitable, *, own_name='', network_id=None):
    dy = RADIUS_KM / 110
    dx = dy / max(0.01, math.cos(math.radians(lat)))
    cursor.execute("""SELECT c.id,c.canonical_name name,c.primary_category category,l.address,l.latitude,l.longitude,
        l.id location_id, (SELECT canonical_url FROM company_external_profiles p
        WHERE p.company_location_id=l.id AND p.status='active' AND p.canonical_url IS NOT NULL ORDER BY p.last_collected_at DESC NULLS LAST, p.id LIMIT 1) url
        FROM company_locations l JOIN companies c ON c.id=l.company_id
        WHERE l.status='active' AND c.status IN ('active','observed')
          AND l.latitude BETWEEN %s AND %s AND l.longitude BETWEEN %s AND %s
          AND NOT EXISTS (SELECT 1 FROM business_company_links b
            WHERE b.business_id=%s AND b.company_id=c.id)
          AND NOT EXISTS (SELECT 1 FROM business_company_links b
            JOIN businesses sibling ON sibling.id=b.business_id
            WHERE sibling.network_id=%s AND sibling.is_active IS NOT FALSE AND b.company_id=c.id)
          AND c.primary_category ILIKE ANY(%s)
        ORDER BY ABS(l.latitude-%s) + ABS(l.longitude-%s),c.id LIMIT 60""",
        (lat-dy, lat+dy, lon-dx, lon+dx, business_id, network_id, ['%'+category+'%' for category in suitable], lat, lon))
    from api.prospecting.search_routes import _geo_distance_km
    selected = {}
    own_name = _partner_name(own_name)
    for row in cursor.fetchall():
        if own_name and _partner_name(row['name']) == own_name:
            continue
        distance = _geo_distance_km(lat, lon, float(row['latitude']), float(row['longitude']))
        if distance <= RADIUS_KM:
            company_id = str(row['id'])
            item = {**dict(row), 'id':company_id, 'location_id':str(row['location_id']), 'distance_m':round(distance*1000)}
            item.pop('latitude')
            item.pop('longitude')
            if company_id not in selected or item['distance_m'] < selected[company_id]['distance_m']:
                selected[company_id] = item
    primary, secondary, names = {}, [], set()
    for item in sorted(selected.values(), key=lambda candidate: candidate['distance_m']):
        name = _partner_name(item['name'])
        if name in names:
            continue
        names.add(name)
        category = next((value for value in suitable if value in (item['category'] or '').casefold()), '')
        if category and category not in primary:
            primary[category] = item
        else:
            secondary.append(item)
    return [*primary.values(), *secondary][:RESULT_LIMIT]


def creator_shortlist(cursor, business_id, actor_id, city, topics):
    from services.creator_city_service import city_matches
    from services.creator_promotion_service import _search_catalog_candidates, score_creator_candidate
    requested_topics = ['автомобили', 'авторемонт'] if any('auto_service' in topic or 'авто' in topic.casefold() or 'кузов' in topic.casefold() for topic in topics) else topics
    brief = {'city': city, 'topics': requested_topics, 'result_limit': 10}
    candidates = _search_catalog_candidates(cursor, anchors=[city, *requested_topics], brief=brief, limit=160)
    results = [{**item, **score_creator_candidate(item, brief)} for item in candidates]
    results.sort(key=lambda item: item.get('score', 0), reverse=True)
    good = {'best_fit','strong_local','precise_small_audience'}
    automotive = any('auto_service' in topic or 'авто' in topic.casefold() or 'кузов' in topic.casefold() for topic in topics)
    def relevant(item):
        if not automotive:
            return True
        # A local city match alone does not make an industry-specific channel suitable.
        observed_topics = [item.get('primary_topic') or '', *(item.get('topics') or []), *(item.get('secondary_topics') or [])]
        text = ' '.join(value for value in observed_topics if isinstance(value, str)).casefold()
        return any(stem in text for stem in ('авто', 'транспорт', 'automotive', 'cars', 'motor', 'vehicles', 'transport'))
    matches = [item for item in results if item.get('result_group') in good
               and city_matches(item.get('home_city') or item.get('primary_city'), city) and relevant(item)]
    return None, [{'name':item['display_name'],'url':item['canonical_url'],
                               'platform':item['platform']} for item in matches[:brief['result_limit']]]


def _catalog_gap_key(city):
    return CREATOR_GAP_PREFIX + city.casefold()


def catalog_gap_task_for_viewer(cursor, city, viewer_id):
    cursor.execute("""SELECT j.id, j.business_id, j.status FROM journey_actions j
        JOIN businesses b ON b.id=j.business_id AND b.is_active IS NOT FALSE
        JOIN users u ON u.id=j.user_id AND u.is_superadmin IS TRUE AND u.is_active IS NOT FALSE
        WHERE j.dedupe_key=%s AND j.user_id=%s AND j.entity_type='owner_task'
        ORDER BY (j.status IN ('ready','in_progress','waiting','blocked')) DESC, j.created_at DESC LIMIT 1""",
                   (_catalog_gap_key(city), viewer_id))
    task = cursor.fetchone()
    if not task:
        return None
    from services.creator_promotion_service import creator_feature_state
    business_id = str(task['business_id'])
    return {
        'id': str(task['id']),
        'business_id': business_id,
        'status': task['status'],
        'search_available': creator_feature_state(business_id)['discovery'],
    }


def notify_catalog_gap(cursor, business_id, city):
    from subscription_manager import SUPERADMIN_EMAIL
    key = _catalog_gap_key(city)
    cursor.execute("""INSERT INTO journey_actions(id,business_id,user_id,flow_type,entity_type,entity_id,
        action_type,status,title,description,cta_label,cta_target_json,payload_json,dedupe_key,due_at,priority)
        SELECT %s,%s,u.id,'work_journal','owner_task',%s,'owner_action','ready',%s,%s,'Открыть задачу',
               %s,%s,%s,NOW(),100
        FROM users u WHERE LOWER(u.email)=%s AND u.is_superadmin IS TRUE AND u.is_active IS NOT FALSE
        ON CONFLICT (dedupe_key) WHERE status IN ('ready','in_progress','waiting','blocked') DO UPDATE
        SET payload_json=journey_actions.payload_json || EXCLUDED.payload_json,
            priority=GREATEST(journey_actions.priority, EXCLUDED.priority),
            cta_label=EXCLUDED.cta_label
        WHERE journey_actions.user_id=EXCLUDED.user_id AND journey_actions.entity_type='owner_task'
        RETURNING id""",
        (str(uuid.uuid4()),business_id,city,'Найти блогеров в городе '+city,
         'Нужно подобрать авторов для компании, которая проходит первичную настройку.',
         Json({'href':'/dashboard/influencers','business_id':business_id}),
         Json({'kind':'task','delivery':'telegram','city':city}),key,SUPERADMIN_EMAIL))
    return bool(cursor.fetchone())


def _map_span(latitude):
    return 2 * RADIUS_KM / 110, 2 * RADIUS_KM / (110 * max(0.01, math.cos(math.radians(latitude))))


def _native_map_search(city, suitable, latitude, longitude):
    lat_span, lon_span = _map_span(latitude)
    candidates = []
    successful_reads = 0
    for category in suitable:
        try:
            candidates.extend(read_yandex_places(city, category, latitude, longitude, lat_span, lon_span))
            successful_reads += 1
        except (HTTPError, OSError, ValueError):
            continue
    return candidates, successful_reads > 0


def _map_search(city, suitable, latitude, longitude, *, record):
    from services.outreach_continuation import _start_search, _poll_search
    config = {'search_source': 'apify', 'billing_mode': 'shared_balance_actual',
              'search_call_cap_cents': PARTNER_APIFY_CAP_CENTS,
              'max_candidates': SEARCH_LIMIT, 'batch_size': SEARCH_LIMIT,
              'queries': [{'query': suitable[0], 'city': city}]}
    lat_span, lon_span = _map_span(latitude)
    run = _start_search(config, 0, apify_source=SEARCH_PROVIDER, map_input={
        'query': list(suitable), 'coordinates': f'{longitude},{latitude}',
        'viewportSpan': f'{lon_span:.6f},{lat_span:.6f}', 'includeReviews': False,
    })
    record(run)
    deadline = time.monotonic() + 90
    try:
        while time.monotonic() < deadline:
            results = _poll_search(run, SEARCH_LIMIT, apify_source=SEARCH_PROVIDER)
            if results is not None:
                run['provider_status'] = 'SUCCEEDED'
                return results
            time.sleep(3)
    finally:
        record(run)
    raise TimeoutError('Поиск рядом ещё не завершился.')


def _observe_search_results(conn, candidates):
    observations = {}
    for candidate in candidates:
        url = normalize_identity_url(candidate.get('source_url'))
        if urlsplit(url).scheme in ('http', 'https') and urlsplit(url).hostname and candidate.get('name'):
            observations.setdefault(url, candidate)
    cursor = conn.cursor()
    try:
        # Match the lock used by setup source collection. Different cabinets can
        # discover a common business at the same time.
        for url, candidate in sorted(observations.items()):
            cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))', ('setup-company-source:' + url,))
            observe_company_candidate(conn, candidate, source='initial_setup_nearby')
    finally:
        cursor.close()


def _reserve_partner_apify(cursor, claimed):
    business_id = claimed['business_id']
    # The setup row is locked before checking this receipt. Resets and refreshes
    # retain job history, including a reservation whose POST outcome is unknown.
    cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE business_id=%s AND kind=%s
        AND jsonb_exists(payload_json,'partner_apify_reserved') LIMIT 1""", (business_id, KIND))
    if cursor.fetchone():
        return False
    cursor.execute("""UPDATE operator_async_jobs SET payload_json=payload_json || %s
        WHERE id=%s AND business_id=%s AND status='running' AND lease_token=%s RETURNING id""",
        (Json({'partner_apify_reserved': True, 'partner_apify_cap_cents': PARTNER_APIFY_CAP_CENTS}),
         claimed['id'], business_id, claimed['lease_token']))
    return bool(cursor.fetchone())


def _record_partner_apify(cursor, claimed, run):
    receipt = {'partner_apify_run_id': run['id']}
    if 'usage_total_usd' in run:
        receipt['partner_apify_usage_usd'] = run['usage_total_usd']
    if run.get('provider_status'):
        receipt['partner_apify_status'] = run['provider_status']
    cursor.execute("""UPDATE operator_async_jobs SET payload_json=payload_json || %s
        WHERE id=%s AND business_id=%s AND jsonb_exists(payload_json,'partner_apify_reserved')""",
        (Json(receipt), claimed['id'], claimed['business_id']))
    cursor.connection.commit()


def _save_neighbors(cursor, profile, partners):
    from services.company_registry_service import ensure_company_for_business
    identity = ensure_company_for_business(cursor.connection, profile, source='initial_setup_nearby')
    for item in partners:
        cursor.execute("""INSERT INTO company_relationships(subject_company_id,object_company_id,context_business_id,
            relationship_type,status,source_url,confidence)
            VALUES (%s,%s,%s,'partner','observed',%s,0.8)
            ON CONFLICT DO NOTHING""", (identity['company_id'], item['id'], profile['id'], item.get('url')))


def process(claimed):
    from database_manager import DatabaseManager

    db = DatabaseManager()
    business_id, actor_id = claimed['business_id'], claimed['user_id']
    try:
        cursor = db.conn.cursor()
        require_permission(cursor,business_id,load_actor(cursor,actor_id),'business.settings.write')
        row = setup.load(cursor,business_id,lock=True)
        profile = setup.read_business(cursor,business_id)
        current = row.get('data', {}).get('opportunities') or {}
        if (current.get('job_id') != str(claimed['id']) or not profile
                or not setup.runtime_allowed(cursor,business_id)):
            return {'status':'obsolete'}
        city = str(profile.get('city') or '').strip()
        activity = row['data'].get('activity_type') or str(profile.get('business_type') or '')
        sources = list(row['data'].get('sources', {}).values())
        suitable = categories(activity)
        if suitable == DEFAULT_CATEGORIES:
            source_names = ' '.join((source.get('activity') or '') + ' ' + (source.get('name') or '') for source in sources
                                    if source.get('status') == 'ready' and not source.get('competitor'))
            suitable = categories(source_names + ' ' + str(profile.get('name') or ''))
        lat, lon = map_center(profile, sources)
        if lat is None and profile.get('address'):
            from services.initial_setup_geocoding import resolve_address
            from services.initial_setup_company_registry import sync_setup_company

            requested_address = address_scope(profile)
            db.conn.commit()
            point = resolve_address(cursor, profile, sources)
            db.conn.commit()
            profile = setup.read_business(cursor, business_id, lock=True)
            row = setup.load(cursor, business_id, lock=True)
            current = (row or {}).get('data', {}).get('opportunities') or {}
            if not profile or address_scope(profile) != requested_address or current.get('job_id') != str(claimed['id']):
                return {'status': 'obsolete'}
            lat, lon = map_center(profile, row['data'].get('sources', {}).values())
            if lat is None and point:
                lat, lon, origin = point
                cursor.execute('UPDATE businesses SET geo_lat=%s,geo_lon=%s,updated_at=NOW() WHERE id=%s',
                               (lat, lon, business_id))
                identity = sync_setup_company(cursor, row, confirmed=True)
                cursor.execute("""UPDATE company_locations SET metadata_json=metadata_json || %s
                    WHERE id=%s""",
                    (Json({'initial_setup_address_point': {'source': origin}}), identity['company_location_id']))
                profile.update(geo_lat=lat, geo_lon=lon)
                current.update(scope=opportunity_scope(profile, activity), location_source=origin)
                setup.persist(cursor, row)
        if lat is not None:
            profile.update(latitude=lat, longitude=lon)
        network_point = bool(row['data'].get('network_import') or
                             (profile.get('network_id') and str(profile['network_id']) != str(business_id)))
        native_only = network_point or bool((claimed.get('payload_json') or {}).get('native_only'))
        network_context = {'network_id': profile.get('network_id')} if network_point else {}
        partners = nearby(cursor,business_id,lat,lon,suitable,own_name=profile['name'],
                          **network_context) if lat is not None else []
        partners = [item for item in partners if item.get('url')]
        should_search = (lat is not None and city and not partners
                         and (not native_only or suitable != DEFAULT_CATEGORIES))
        if should_search:
            current.update(map_search_attempted=True, phase='map')
            setup.persist(cursor, row)
        db.conn.commit()
        provider_error = False
        partner_budget_used = False
        if should_search:
            candidates, native_available = _native_map_search(city, suitable, lat, lon)
            row = setup.load(cursor, business_id, lock=True)
            current = row.get('data', {}).get('opportunities') or {}
            if current.get('job_id') != str(claimed['id']):
                return {'status': 'obsolete'}
            _observe_search_results(db.conn, candidates)
            partners = [p for p in nearby(cursor, business_id, lat, lon, suitable,
                                            own_name=profile['name'], **network_context) if p.get('url')]
            provider_error = not native_available and not partners
            if not partners and not native_only:
                reserve = not current.get('provider_started') and _reserve_partner_apify(cursor, claimed)
                partner_budget_used = not reserve
                if reserve:
                    current['provider_started'] = SEARCH_PROVIDER
                    setup.persist(cursor, row)
                db.conn.commit()
                if reserve:
                    try:
                        candidates = _map_search(
                            city, suitable, lat, lon,
                            record=lambda run: _record_partner_apify(cursor, claimed, run),
                        )
                    except Exception:
                        db.conn.rollback()
                        provider_error = True
                    else:
                        row = setup.load(cursor, business_id, lock=True)
                        if (row.get('data', {}).get('opportunities') or {}).get('job_id') != str(claimed['id']):
                            return {'status': 'obsolete'}
                        _observe_search_results(db.conn, candidates)
                        partners = nearby(cursor, business_id, lat, lon, suitable, own_name=profile['name'])
                        provider_error = False
        row = setup.load(cursor,business_id,lock=True)
        current = row.get('data', {}).get('opportunities') or {}
        if current.get('job_id') != str(claimed['id']):
            return {'status':'obsolete'}
        current['phase'] = 'creators'
        setup.persist(cursor, row)
        db.conn.commit()
        # Catalog qualification can be slow; do not hold the setup row while it runs.
        creator_job, creators = (None, []) if network_point else creator_shortlist(
            cursor,business_id,actor_id,city,[activity] if activity else [])
        db.conn.commit()
        row = setup.load(cursor,business_id,lock=True)
        if (row.get('data', {}).get('opportunities') or {}).get('job_id') != str(claimed['id']):
            return {'status':'obsolete'}
        gap_reported = not native_only and not creators and notify_catalog_gap(cursor,business_id,city)
        if not setup.runtime_allowed(cursor,business_id):
            return {'status':'obsolete'}
        require_permission(cursor,business_id,load_actor(cursor,actor_id),'business.settings.write')
        if partners:
            _save_neighbors(cursor,profile,partners)
        row['data']['opportunities'] = {**current, 'status':'ready','city':city,'partner_search_unavailable':provider_error,
                                        'map_search_budget_used': partner_budget_used,
                                        'partners':partners,'creators':creators,'creator_search_id':creator_job,
                                        'gap_reported':gap_reported,
                                        'has_location':lat is not None,'suggested_categories':list(suitable)}
        setup.persist(cursor,row)
        db.conn.commit()
        return {'status':'ready','partners':len(partners),'creators':len(creators)}
    finally:
        db.rollback_and_close()
