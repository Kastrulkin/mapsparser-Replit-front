"""Resumable setup for a single LocalOS business, with approved internal writes."""
import hashlib
import json
import logging
import os
import re
import uuid
from datetime import datetime, timezone
from decimal import Decimal
from time import monotonic

from psycopg2.extras import Json

from core.service_keyword_enrichment import (
    find_service_wordstat_evidence, merge_service_wordstat_keywords, parse_service_keywords,
)
from core.service_safe_wordstat import normalize_query_text
from service_categorizer import categorizer
from wordstat_client import WordstatClient, WordstatTemporaryUnavailable, extract_popular_queries
from wordstat_config import config
from services import initial_setup_photos, initial_setup_registry_sources, map_card_initial_audit
from services import service_demand, service_price_quality, service_seo
from services.contact_intelligence_service import is_medical_service_code
from services.initial_setup_sources import (
    TELEGRAM_CHANNEL_HINT, TelegramChannelLinkRequired, clean, dated, read_map, read_social, read_website, source_url,
)
from services.website_seo_audit import unavailable as audit_unavailable


logger = logging.getLogger(__name__)


JOB_KIND = 'initial_setup_source'
DRAFT_JOB_KIND = 'initial_setup_draft'
CURRENT_FIELDS = ('name', 'address', 'city', 'country', 'business_type', 'website', 'contact_phone', 'contact_email')
MAX_SOURCES = 18
# Inline preview only. Full regional coverage runs in setup_service_job.
MAX_WORDSTAT_LOOKUPS = 8
WORDSTAT_LOOKUP_WINDOW = 8
WORDSTAT_REQUEST_TIMEOUT = 2.5
SETUP_APIFY_CAP = Decimal('0.02')
SOURCE_ADDED_REPLY = 'Ссылки появились в списке источников.'
LEGACY_SOURCE_ADDED_REPLY = f'{SOURCE_ADDED_REPLY} Ход чтения виден рядом с чатом.'


class Conflict(ValueError):
    pass


def enabled():
    return os.getenv('LOCALOS_INITIAL_SETUP_ENABLED', '').lower() in ('1', 'true', 'yes')


def targets(kind):
    return {value.strip() for value in os.getenv(f'LOCALOS_INITIAL_SETUP_{kind}_IDS', '').split(',') if value.strip()}


def allowed(business_id):
    cohort = targets('BUSINESS')
    return enabled() and (not cohort or business_id in cohort)


def owner_setup_available(cursor, business_id, user_id):
    if not user_id:
        return False
    cursor.execute("""SELECT 1 FROM initial_business_setups s JOIN businesses b ON b.id=s.business_id
        WHERE s.business_id=%s AND b.owner_id=%s AND b.is_active IS NOT FALSE
          AND (s.data->>'handoff_owner_id'=%s OR s.origin IN ('registration','staff'))""",
        (business_id, user_id, user_id))
    return bool(cursor.fetchone())


def actor_allowed(cursor, business_id, actor):
    """Allow the pilot, staff, and the confirmed recipient of a prepared cabinet."""
    if not enabled() or not installed(cursor):
        return False
    return allowed(business_id) or bool(actor.get('is_superadmin')) or owner_setup_available(
        cursor, business_id, actor.get('user_id'))


def runtime_allowed(cursor, business_id):
    """A staff-started setup row is the durable worker authorization."""
    if not enabled() or not installed(cursor):
        return False
    if allowed(business_id):
        return True
    cursor.execute('SELECT 1 FROM initial_business_setups WHERE business_id=%s', (business_id,))
    return bool(cursor.fetchone())


def installed(cursor):
    cursor.execute("SELECT to_regclass('public.initial_business_setups') AS present")
    return bool(cursor.fetchone()['present'])


def fingerprint(*fields):
    return hashlib.sha256(json.dumps(fields, ensure_ascii=False, sort_keys=True, default=str).encode()).hexdigest()


def read_business(cursor, business_id, lock=False):
    cursor.execute("""SELECT b.id,b.owner_id,b.network_id,b.name,b.address,b.city,to_jsonb(b)->>'country' AS country,to_jsonb(b)->>'business_type' AS business_type,
        to_jsonb(b)->>'geo_lat' AS geo_lat, to_jsonb(b)->>'geo_lon' AS geo_lon,
        to_jsonb(b)->>'latitude' AS latitude, to_jsonb(b)->>'longitude' AS longitude,
        COALESCE(NULLIF(to_jsonb(b)->>'website',''), NULLIF(to_jsonb(b)->>'site',''),'') AS website,
        COALESCE(NULLIF(p.contact_phone,''), NULLIF(to_jsonb(b)->>'phone',''),'') AS contact_phone,
        COALESCE(NULLIF(p.contact_email,''), NULLIF(to_jsonb(b)->>'email',''),'') AS contact_email
        FROM businesses b LEFT JOIN businessprofiles p ON p.business_id=b.id
        WHERE b.id=%s AND b.is_active IS NOT FALSE""" + (' FOR UPDATE OF b' if lock else ''), (business_id,))
    return dict(cursor.fetchone() or {})


def load(cursor, business_id, lock=False):
    cursor.execute('SELECT * FROM initial_business_setups WHERE business_id=%s' + (' FOR UPDATE' if lock else ''), (business_id,))
    row = dict(cursor.fetchone() or {})
    data = row.get('data') or {}
    if data.get('services') and (data.get('seo_revision') != service_seo.REVISION
                                 or (not data.get('saved') and not data.get('price_quality_checked'))):
        # Refresh old automatic drafts in memory before both preview and approval.
        data['services'] = service_seo.review_catalog(data['services'], prepare=True)
        data['seo_revision'] = service_seo.REVISION
        data['price_quality_checked'] = True
    return row


def init(cursor, business_id, origin, *, lead_id=None, provisional=False):
    cursor.execute("""INSERT INTO initial_business_setups (business_id,origin,lead_id,provisional)
        VALUES (%s,%s,%s,%s) ON CONFLICT (business_id) DO NOTHING""",
        (business_id, origin, lead_id, provisional))
    return load(cursor, business_id, lock=True)


def saved_registration_businesses(cursor, business_id=None):
    if not enabled() or not installed(cursor):
        return set()
    cursor.execute("""SELECT s.business_id
        FROM initial_business_setups s JOIN businesses b ON b.id=s.business_id
        JOIN users u ON u.id=b.owner_id
        WHERE s.origin='registration' AND NOT s.provisional AND s.data->>'saved'='true'
        AND b.is_active IS NOT FALSE AND u.is_verified IS TRUE"""
        + (' AND s.business_id=%s' if business_id else ''), (business_id,) if business_id else ())
    return {str(row['business_id']) for row in cursor.fetchall()}


def verified_registration_business(cursor, user_id):
    if not enabled() or not installed(cursor):
        return None
    cursor.execute("""SELECT b.id FROM initial_business_setups s JOIN businesses b ON b.id=s.business_id
        WHERE b.owner_id=%s AND b.is_active IS NOT FALSE AND s.origin='registration' AND NOT s.provisional
        ORDER BY s.updated_at DESC LIMIT 2""", (user_id,))
    candidates = cursor.fetchall()
    if len(candidates) == 1:
        return str(candidates[0]['id'])
    return None


def begin_new_cabinet(cursor, business_id, origin):
    if enabled() and installed(cursor):
        init(cursor, business_id, origin)
        return True
    return False


def persist(cursor, row):
    cursor.execute('''UPDATE initial_business_setups SET data=%s, revision=revision+1, updated_at=NOW()
        WHERE business_id=%s RETURNING revision''', (Json(row['data']), row['business_id']))
    row['revision'] = cursor.fetchone()['revision']


def setup_job_key(row, kind, *parts):
    data = row['data']
    if not data.get('job_run_id'):
        data['job_run_id'] = uuid.uuid4().hex
    return ':'.join([kind, row['business_id'], data['job_run_id'], *map(str, parts)])


def register_source(row, value, *, competitor=False, found_on=None):
    kind, provider, url = source_url(value)
    if competitor and kind != 'map':
        raise ValueError('Для сравнения нужна ссылка на карточку конкурента на картах.')
    sources = row['data'].setdefault('sources', {})
    key = fingerprint(provider, url)
    if key in sources:
        if bool(sources[key].get('competitor')) != competitor:
            raise ValueError('Эта ссылка уже добавлена в другой роли.')
        return key
    retired = row['data'].get('retired_sources', {})
    if key in retired:
        if bool(retired[key].get('competitor')) != competitor:
            raise ValueError('Эта ссылка уже использовалась в другой роли.')
        if len(sources) >= MAX_SOURCES:
            raise ValueError('Достигнут предел источников для первой настройки.')
        sources[key] = retired.pop(key)
        if not competitor:
            row['data']['saved'] = False
        return key
    if len(sources) + len(retired) >= MAX_SOURCES:
        raise ValueError('Достигнут предел источников для первой настройки.')
    sources[key] = {'url': url, 'kind': kind, 'provider': provider, 'status': 'added', 'competitor': competitor}
    if not competitor:
        row['data']['saved'] = False
    if found_on:
        sources[key]['found_on'] = found_on
    return key


def queue_source(cursor, row, actor_id, key, retry=False, *, audit_only=False):
    from services.operator_async_jobs import create_operator_async_job
    item = row['data']['sources'][key]
    tracker = item
    if audit_only:
        if item['kind'] != 'website' or item['status'] != 'ready':
            raise ValueError('Для SEO-проверки сначала прочитайте сайт.')
        tracker = item.setdefault('website_audit_job', {})
        if tracker.get('job_id'):
            cursor.execute('SELECT status FROM operator_async_jobs WHERE id=%s AND business_id=%s',
                           (tracker['job_id'], row['business_id']))
            prior = cursor.fetchone()
            if prior and prior['status'] in ('queued', 'running'):
                return
    elif item['status'] != 'added' and not (retry and (item['status'] in ('unavailable', 'link_only')
            or (item['status'] == 'ready' and item.get('extraction', {}).get('status') == 'unavailable'))):
        return
    attempt = int(tracker.get('attempt') or 0) + 1
    native_attempts = attempt - int(bool(item.get('apify_job_id')))
    if not audit_only and native_attempts > 3:
        raise ValueError('Три попытки чтения уже выполнены. Проверьте источник отдельно.')
    job_scope = 'website-seo' if audit_only else 'initial-setup'
    job = create_operator_async_job(
        cursor, user_id=actor_id, action_id=None, business_id=row['business_id'], kind=JOB_KIND,
        payload={'source_key': key, 'attempt': attempt, 'audit_only': audit_only,
                 'refresh_snapshot': bool(item.get('refresh_snapshot'))},
        idempotency_key=setup_job_key(row, job_scope, key, attempt, item.get('input_version', 0)),
        stage='Ожидает SEO-проверки' if audit_only else 'Ожидает чтения', max_attempts=1,
    )
    tracker.update(attempt=attempt, job_id=job['id'])
    if not audit_only:
        item.update(status='queued', note='')


def _is_own_yandex_card(source):
    return (source['kind'] == 'map' and source['provider'] == 'yandex' and not source.get('competitor')
            and bool(map_card_initial_audit.public_url('yandex', source['url'])))


def queue_added(cursor, row, actor_id):
    for key in list(row['data'].get('sources', {})):
        queue_source(cursor, row, actor_id, key)


def seed_profile_sources(cursor, row, profile):
    candidates = [profile.get('website')]
    cursor.execute('SELECT url FROM businessmaplinks WHERE business_id=%s ORDER BY created_at DESC LIMIT 8', (row['business_id'],))
    candidates.extend(item['url'] for item in cursor.fetchall())
    for url in initial_setup_registry_sources.source_urls(cursor, row['business_id']):
        _, provider, _ = source_url(url)
        if not any(_link_matches(provider, candidate, url) for candidate in candidates):
            candidates.append(url)
    for value in candidates:
        if value:
            try:
                register_source(row, value)
            except ValueError:
                continue


def _link_matches(provider, left, right):
    if not left or not right:
        return False
    try:
        left_kind, left_provider, left_url = source_url(left)
        right_kind, right_provider, right_url = source_url(right)
    except ValueError:
        return False
    if left_kind != 'map' or right_kind != 'map' or left_provider != provider or right_provider != provider:
        return False
    if left_url == right_url:
        return True
    from services.map_card_initial_audit import entity_key
    left_id, right_id = entity_key(provider, left_url), entity_key(provider, right_url)
    if provider == 'google':
        return left_id != left_url and right_id != right_url and left_id == right_id
    return left_id.isdigit() and left_id == right_id


def _usable_map_snapshot(card):
    title = clean(card.get('name') or card.get('title') or card.get('title_or_name'), 260)
    return bool(title and title.casefold() != 'untitled' and not card.get('error') and not card.get('captcha_required'))


def snapshot(cursor, business_id, source):
    if source.get('competitor'):
        return None
    from services.card_growth_service import _latest_sources
    _, parses = _latest_sources(cursor, business_id)
    card = parses.get(source['provider'])
    if card and _link_matches(source['provider'], card.get('url'), source['url']) and _usable_map_snapshot(card):
        return card
    cursor.execute('SELECT * FROM cards WHERE business_id=%s ORDER BY created_at DESC LIMIT 25', (business_id,))
    for item in cursor.fetchall():
        if _link_matches(source['provider'], item.get('url'), source['url']) and _usable_map_snapshot(item):
            return dict(item)
    return initial_setup_registry_sources.snapshot(cursor, business_id, source)


def mark_branch_workspace(cursor, business_id):
    if not enabled() or not installed(cursor):
        return
    row = load(cursor, business_id, lock=True) or init(cursor, business_id, 'registration')
    if row['provisional']:
        return
    from services import journey_pilot
    flags = {'branch_workspace_pilot': True}
    # The registration worker does not inherit the web process's pilot settings.
    if journey_pilot.matches(business_id) or os.getenv('LOCALOS_FUNNEL_HINTS_BUSINESS_ID', '').strip() == '*':
        flags['registration_details_enabled'] = True
    if any(not row['data'].get(key) for key in flags):
        row['data'].update(flags)
        persist(cursor, row)


def adopt_registration_check(cursor, job, card):
    """Use the already collected public card to prepare the owner's first draft."""
    if not enabled() or not installed(cursor):
        return
    business_id = job['business_id']
    cursor.execute(
        """SELECT 1 FROM users u JOIN businesses b ON b.owner_id=u.id
           WHERE b.id=%s AND u.id=%s AND u.is_verified IS TRUE AND b.is_active IS NOT FALSE""",
        (business_id, job['user_id']),
    )
    if not cursor.fetchone():
        return
    profile = read_business(cursor, business_id)
    if not profile:
        return
    row = load(cursor, business_id, lock=True)
    data = row.get('data', {})
    if not data.get('branch_workspace_pilot') or row['provisional'] or data.get('registration_check_id') or data.get('saved'):
        return
    sources = data.get('sources', {})
    if any(_link_matches('yandex', item['url'], job['url']) and item['status'] != 'added'
           for item in sources.values() if not item.get('competitor')):
        return
    key = next((key for key, item in sources.items() if not item.get('competitor')
                and _link_matches('yandex', item['url'], job['url'])), None)
    if not key:
        key = register_source(row, job['url'])
    source = data['sources'][key]
    result = read_map(source, card)
    if result['status'] != 'ready':
        return
    source.update(result, checked_at=datetime.now(timezone.utc).isoformat())
    data.update(started=True, registration_check_id=str(job['id']))
    if data.get('registration_details_enabled'):
        from services.registration_details import schedule
        schedule(cursor, row, job['user_id'], key)
    if source.get('catalog') and not data.get('seo_prepared') and not data.get('draft_job', {}).get('id'):
        draft_profile = {**profile, **_profile_fill_values(row, profile)}
        prepare_seo(cursor, row, draft_profile, live_wordstat=False)
    persist(cursor, row)


def setup_map_read_budget_used(cursor, business_id):
    cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE business_id=%s
        AND kind=%s AND jsonb_exists(payload_json,'apify_started') LIMIT 1""", (business_id, JOB_KIND))
    return bool(cursor.fetchone())


def _previous_apify_launch(cursor, claimed):
    cursor.execute("""SELECT 1 FROM operator_async_jobs
        WHERE business_id=%s AND kind=%s AND id<>%s
          AND (jsonb_exists(payload_json, 'apify_started') OR starts_with(idempotency_key, 'initial-setup-apify:'))
        LIMIT 1""", (claimed['business_id'], JOB_KIND, claimed['id']))
    return bool(cursor.fetchone())


def _completed_apify_run(cursor, claimed, source_key):
    cursor.execute("""SELECT payload_json->>'apify_run_id' AS run_id,
                             payload_json->'map_snapshot' AS map_snapshot
        FROM operator_async_jobs
        WHERE business_id=%s AND kind=%s AND id<>%s AND status='completed'
          AND payload_json->>'source_key'=%s AND payload_json->>'apify_run_status'='SUCCEEDED'
          AND jsonb_exists(payload_json, 'apify_started')
          AND nullif(payload_json->>'apify_run_id', '') IS NOT NULL
        ORDER BY created_at DESC LIMIT 1""",
                   (claimed['business_id'], JOB_KIND, claimed['id'], source_key))
    return cursor.fetchone()


def _read_with_apify(db, claimed, source, source_key):
    # Reuse the existing single capped Apify launch. Reserve the paid POST under
    # the source job lease before sending it, including when Apify never replies.
    def record_run(value):
        cursor = db.conn.cursor()
        try:
            if value is None:
                cursor.execute('SELECT id FROM businesses WHERE id=%s FOR UPDATE', (claimed['business_id'],))
                if not cursor.fetchone() or _previous_apify_launch(cursor, claimed):
                    raise Conflict('Резервное чтение для этой компании уже запускалось.')
            changes = (
                {'apify_started': True} if value is None else
                {'apify_run_id': value} if isinstance(value, str) else value
            )
            cursor.execute("""UPDATE operator_async_jobs j SET payload_json=j.payload_json || %s
                FROM initial_business_setups s WHERE j.id=%s AND j.lease_token=%s AND j.status='running'
                  AND s.business_id=j.business_id AND s.data->'sources'->%s->>'job_id'=j.id::text
                  AND (%s OR NOT jsonb_exists(j.payload_json, 'apify_started')) RETURNING j.id""",
                (Json(changes), claimed['id'], claimed['lease_token'], source_key, value is not None))
            if not cursor.fetchone():
                raise Conflict('Запуск Apify уже использован или источник изменился.')
        finally:
            cursor.close()
        db.conn.commit()

    raw, url, _ = map_card_initial_audit.read_apify(
        source, record_run, max_charge=SETUP_APIFY_CAP, enrich_yandex=True,
    )
    return _read_apify_card(source, raw, url)


def _read_apify_card(source, raw, url):
    # A matching name is insufficient for a chain with several branches.
    card_id = map_card_initial_audit.entity_key('yandex', url)
    supplied_id = clean(raw.get('source_external_id'))
    supplied_url = raw.get('source_url')
    if supplied_id != card_id and (supplied_id or not _link_matches('yandex', url, supplied_url)):
        raise map_card_initial_audit.AuditReadError('Apify не подтвердил эту карточку. Данные не использованы.')
    gallery = map_card_initial_audit.record(raw.get('raw_payload_json'))
    raw = {**raw, 'photos_json': gallery.get('photos') or gallery.get('imageUrls') or []}
    return read_map(source, raw, capture_method='apify')


def process_source(claimed):
    """Read outside the transaction, then commit the observation only under the same lease."""
    from database_manager import DatabaseManager
    from services.business_permissions import load_actor, require_permission

    business_id, actor_id = claimed['business_id'], claimed['user_id']
    payload = claimed['payload_json']
    key = payload['source_key']
    audit_only = payload.get('audit_only', False)
    approved_apify = payload.get('apify_max_charge_usd') == str(SETUP_APIFY_CAP)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not runtime_allowed(cursor, business_id):
            return {'state': 'setup_disabled'}
        actor = load_actor(cursor, actor_id)
        require_permission(cursor, business_id, actor, 'business.settings.write')
        row = load(cursor, business_id)
        item = row.get('data', {}).get('sources', {}).get(key, {})
        tracker = item.get('website_audit_job', {}) if audit_only else item
        if tracker.get('job_id') != str(claimed['id']) or tracker.get('attempt') != payload['attempt']:
            return {'state': 'obsolete'}
        if approved_apify and (not actor.get('is_superadmin') or not _is_own_yandex_card(item)
                               or item.get('apify_job_id') != str(claimed['id'])):
            return {'state': 'obsolete'}
        stored_snapshot = snapshot(cursor, business_id, item) if item['kind'] == 'map' else None
        item_snapshot = None if payload.get('refresh_snapshot') and not approved_apify else stored_snapshot
        from services.initial_setup_vk import load_binding
        vk_binding = load_binding(cursor, business_id) if item['provider'] == 'vk' and not item.get('manual_text') else None
        db.conn.rollback()
        try:
            if approved_apify and not item_snapshot:
                result = _read_with_apify(db, claimed, item, key)
            elif item.get('manual_text') and not audit_only:
                result = {'status': 'ready', 'note': 'Разобран текст, предоставленный пользователем.',
                          'profile': [], 'catalog': [], 'facts': [],
                          'evidence': [{'url': item['url'], 'text': item['manual_text'], 'origin': 'owner_text'}]}
            elif item.get('extraction', {}).get('status') == 'unavailable' and item.get('evidence') and not audit_only:
                result = {**item, 'status': 'ready'}
            elif item['kind'] == 'website':
                result = read_website(item['url'])
            elif item['kind'] == 'social':
                if item['provider'] == 'vk':
                    from services.initial_setup_vk import read_connected_vk
                    result = read_connected_vk(item['url'], vk_binding)
                else:
                    result = read_social(item['provider'], item['url'])
            else:
                if not item_snapshot and item['provider'] == 'google' and not item.get('competitor'):
                    from services.map_card_initial_audit import read_google
                    from services.map_google_publication import GooglePublicationError, binding
                    try:
                        _, account = binding(cursor, business_id, read_client=False)
                        google, maps_url, _ = read_google(cursor, {'business_id': business_id, 'identity': account['external_id']})
                        if _link_matches('google', item['url'], maps_url):
                            item_snapshot = google
                    except GooglePublicationError:
                        pass
                    finally:
                        db.conn.rollback()
                method = 'registry' if item_snapshot and item_snapshot.get('registry_capture') else None
                result = read_map(item, item_snapshot, capture_method=method) if method else read_map(item, item_snapshot)
                if item_snapshot and result['status'] == 'unavailable' and item['provider'] in ('yandex', '2gis'):
                    item_snapshot = None
                    result = read_map(item, None)
            if not audit_only and not item.get('competitor') and item['kind'] in ('website', 'social'):
                from services.initial_setup_extraction import enrich_source
                result = enrich_source(result, business_id=business_id, user_id=actor_id, job_id=str(claimed['id']))
        except Exception:
            result = {'status': 'unavailable', 'note': 'Не удалось прочитать источник. Попробуйте ещё раз позже.'}
        db.conn.rollback()
        if not item_snapshot and stored_snapshot and result['status'] == 'unavailable':
            try:
                cached = read_map(item, stored_snapshot)
                if cached['status'] == 'ready':
                    result = cached
            except Exception as exc:
                logger.info('Stored setup map snapshot could not be read (%s)', type(exc).__name__)
        if (not row['data'].get('network_import') and not approved_apify and not item_snapshot
                and result['status'] == 'unavailable' and _is_own_yandex_card(item)):
            previous_run = _completed_apify_run(cursor, claimed, key)
            used = _previous_apify_launch(cursor, claimed)
            db.conn.rollback()
            try:
                if previous_run:
                    cached = previous_run['map_snapshot']
                    if isinstance(cached, dict) and cached.get('status') == 'ready':
                        result = dict(cached)
                    else:
                        raw = map_card_initial_audit.read_completed_apify_card(item, previous_run['run_id'])
                        result = _read_apify_card(item, raw, item['url'])
                    if result['status'] == 'ready':
                        result['note'] = 'Использован сохранённый снимок этой карточки.'
                elif not used:
                    result = _read_with_apify(db, claimed, item, key)
            except Exception as exc:
                db.conn.rollback()
                logger.info('Initial setup map fallback stopped for job %s (%s)', claimed['id'], type(exc).__name__)
        cursor.execute('SELECT id FROM businesses WHERE id=%s FOR UPDATE', (business_id,))
        row = load(cursor, business_id, lock=True)
        actor = load_actor(cursor, actor_id)
        require_permission(cursor, business_id, actor, 'business.settings.write')
        current = row.get('data', {}).get('sources', {}).get(key, {})
        tracker = current.get('website_audit_job', {}) if audit_only else current
        cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",
                       (claimed['id'], claimed['lease_token']))
        if not cursor.fetchone() or tracker.get('job_id') != str(claimed['id']) or not runtime_allowed(cursor, business_id):
            return {'state': 'obsolete'}
        if audit_only:
            audit = result.get('website_audit') or audit_unavailable(
                result.get('note') or 'Не удалось завершить SEO-проверку сайта. Можно повторить.')
            current['website_audit'] = audit
            tracker.pop('job_id')
            persist(cursor, row)
            db.conn.commit()
            return {'state': audit['status']}
        current.pop('connection_required', None)
        current.pop('diagnostics', None)
        current.update({k: v for k, v in result.items() if k != 'links'})
        if result.get('capture_method') == 'apify' and result['status'] == 'ready':
            # Keep the verified, bounded result with the charged job through setup resets.
            cursor.execute("""UPDATE operator_async_jobs SET payload_json=payload_json || %s
                WHERE id=%s AND jsonb_exists(payload_json, 'apify_started')""",
                           (Json({'map_snapshot': result}), claimed['id']))
        current['checked_at'] = datetime.now(timezone.utc).isoformat()
        if current['status'] == 'ready':
            current.pop('refresh_snapshot', None)
            from services.initial_setup_reviews import queue as queue_reviews
            queue_reviews(cursor, row, actor_id, key)
        network_map = row['data'].get('network_import') and current['kind'] == 'map'
        if network_map:
            from services.initial_setup_network import finish_card
            # Sites and social profiles linked from a branch card can belong to the
            # whole network. Keep the links as card evidence rather than assigning
            # each of them to the branch and repeating collection there.
            current['links'] = result.get('links', [])
            finish_card(cursor, row, actor_id, key)
        if not current.get('competitor'):
            row['data']['seo_dirty'] = True
        if not network_map:
            for link in result.get('links', []):
                if len(row['data']['sources']) >= MAX_SOURCES:
                    break
                try:
                    found = register_source(row, link['url'], found_on=link.get('found_on'))
                except ValueError:
                    continue
                queue_source(cursor, row, actor_id, found)
        from services.initial_setup_company_registry import sync_setup_company
        sync_setup_company(cursor, row)
        persist(cursor, row)
        db.conn.commit()
        return {'state': current['status'], 'source_note': current.get('note'),
                'diagnostics': current.get('diagnostics', [])}
    finally:
        db.rollback_and_close()


def queue_draft(cursor, row, actor_id, *, retry=False):
    """Prepare the persisted draft after the source jobs reach a terminal state."""
    from services.operator_async_jobs import create_operator_async_job

    data = row['data']
    data['auto_draft'] = True
    tracker = data.setdefault('draft_job', {})
    profile = read_business(cursor, row['business_id'])
    scope = fingerprint(profile.get('name'), profile.get('city'), profile.get('business_type'), data.get('activity_type'), data.get('declared_services'), [
        (key, source.get('attempt')) for key, source in sorted(data.get('sources', {}).items())
    ])
    if tracker.get('scope') == scope and not retry:
        if tracker.get('id') or (data.get('seo_prepared') and not data.get('seo_dirty')):
            return
    attempt = int(tracker.get('attempt') or 0) + 1
    job = create_operator_async_job(
        cursor, user_id=actor_id, action_id=None, business_id=row['business_id'],
        kind=DRAFT_JOB_KIND, payload={'scope': scope},
        idempotency_key=setup_job_key(row, 'initial-setup-draft', attempt),
        stage='Ожидает подготовки черновика', max_attempts=2,
    )
    if retry:
        data['seo_dirty'] = True
    tracker.update(id=job['id'], attempt=attempt, scope=scope)


def _draft_needs_source(data, sources):
    own = [source for source in sources if not source.get('competitor')]
    return bool(data.get('auto_draft') and own
                and all(source['status'] in ('unavailable', 'link_only') for source in own)
                and not any(data.get(key) for key in ('services', 'declared_services', 'activity_type')))


def process_draft(claimed):
    from database_manager import DatabaseManager
    from services.business_permissions import load_actor, require_permission

    business_id = claimed['business_id']
    actor_id = claimed['user_id']
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not runtime_allowed(cursor, business_id):
            return {'state': 'obsolete'}
        require_permission(cursor, business_id, load_actor(cursor, actor_id), 'business.settings.write')
        profile = read_business(cursor, business_id, lock=True)
        row = load(cursor, business_id, lock=True)
        tracker = row.get('data', {}).get('draft_job', {})
        if not profile or tracker.get('id') != str(claimed['id']):
            return {'state': 'obsolete'}
        cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",
                       (claimed['id'], claimed['lease_token']))
        if not cursor.fetchone():
            return {'state': 'obsolete'}
        sources = status(cursor, row, profile, True)['sources']
        for item in sources:
            if item['status'] == 'unavailable':
                row['data']['sources'][item['key']].update(status='unavailable', note=item.get('note', ''))
        # Keep the last approved catalog and knowledge intact. Automatic runs use saved search data.
        if not row['data'].get('seo_prepared') or row['data'].get('seo_dirty'):
            draft_profile = {**profile, **_profile_fill_values(row, profile)}
            prepare_seo(cursor, row, draft_profile, live_wordstat=True)
        blocked = _draft_needs_source(row['data'], sources)
        if not blocked and row['data'].get('photo_report_scope') != _photo_scope(row):
            try:
                _queue_photos(cursor, row, actor_id)
            except Conflict:
                pass  # The existing check can finish under its own lease.
        tracker.pop('id')
        persist(cursor, row)
        db.conn.commit()
        return {'state': 'needs_source' if blocked else 'ready'}
    finally:
        db.rollback_and_close()


def _photo_sources(row):
    return {key: source for key, source in row['data'].get('sources', {}).items()
            if (source['kind'] == 'map' or (source.get('provider') == 'vk' and source.get('status') == 'ready'))
            and not source.get('competitor')}


def _photo_scope(row):
    return fingerprint(row['data'].get('activity_type'), [
        (key, source['status'], source.get('checked_at'), source.get('photo_candidates'))
        for key, source in sorted(_photo_sources(row).items())
    ])


def _queue_photos(cursor, row, actor_id, *, key=None, category=None):
    from services.operator_async_jobs import create_operator_async_job

    data = row['data']
    tracker = data.setdefault('photo_job', {})
    scope = _photo_scope(row)
    if tracker.get('id'):
        cursor.execute('SELECT status FROM operator_async_jobs WHERE id=%s AND business_id=%s',
                       (tracker['id'], row['business_id']))
        job = cursor.fetchone()
        if job and job['status'] in ('queued', 'running'):
            raise Conflict('Дождитесь текущей проверки фотографий.')
    if key is not None:
        report = data.get('photo_report') or {}
        photos = [*report.get('review', []), *report.get('shortlist', [])]
        if (data.get('photo_report_scope') != scope or not isinstance(key, str)
                or key not in {item['key'] for item in photos}):
            raise Conflict('Снимок больше не в текущей подборке. Обновите проверку.')
        if not isinstance(category, str) or category not in initial_setup_photos.LABELS:
            raise ValueError('Выберите, что показано на фото.')
        data.setdefault('photo_picks', {})[key] = category
    attempt = tracker.get('attempt', 0) + 1
    job = create_operator_async_job(
        cursor, user_id=actor_id, action_id=None, business_id=row['business_id'],
        kind=initial_setup_photos.JOB_KIND, payload={'scope': scope, 'correction': key is not None},
        idempotency_key=setup_job_key(row, 'initial-setup-photos', attempt),
        stage='Ожидает распознавания фотографий', max_attempts=1,
    )
    tracker.update(id=job['id'], attempt=attempt)


def process_photos(claimed):
    from database_manager import DatabaseManager
    from services.business_permissions import load_actor, require_permission

    business_id, actor_id = claimed['business_id'], claimed['user_id']
    scope = claimed['payload_json']['scope']
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not runtime_allowed(cursor, business_id):
            return {'state': 'setup_disabled'}
        require_permission(cursor, business_id, load_actor(cursor, actor_id), 'business.settings.write')
        row = load(cursor, business_id)
        if not row or row['data'].get('photo_job', {}).get('id') != str(claimed['id']) or _photo_scope(row) != scope:
            return {'state': 'obsolete'}
        cards = []
        for key, source in _photo_sources(row).items():
            photos = source.get('photo_candidates')
            if not photos:
                photos = initial_setup_photos.candidates(source['provider'], snapshot(cursor, business_id, source) or {})
            cards.append({**source, 'source_key': key, 'photo_candidates': photos})
        picks = row['data'].get('photo_picks', {})
        recognition = dict(row['data'].get('photo_recognition') or {})
        recognize = None if claimed['payload_json'].get('correction') else initial_setup_photos.photo_recognizer(cursor, business_id, actor_id)
        db.conn.rollback()
        # Older company records may have counts but no gallery URLs. Reuse the native readers
        # for the missing gallery, outside the transaction and without any paid fallback.
        refresh = [card for card in cards if not card['photo_candidates'] and card['provider'] in ('yandex', '2gis')
                   and card['status'] == 'ready' and card.get('capture_method') not in ('live', 'apify')][:2]
        for card in refresh:
            try:
                card['photo_candidates'] = read_map(card, None).get('photo_candidates', [])
            except Exception:
                continue
        selection = initial_setup_photos.review_cards(cards, picks, recognize=recognize, recognition=recognition)
        row = load(cursor, business_id, lock=True)
        require_permission(cursor, business_id, load_actor(cursor, actor_id), 'business.settings.write')
        tracker = row.get('data', {}).get('photo_job', {})
        cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",
                       (claimed['id'], claimed['lease_token']))
        if (not cursor.fetchone() or tracker.get('id') != str(claimed['id']) or _photo_scope(row) != scope
                or not runtime_allowed(cursor, business_id)):
            return {'state': 'obsolete'}
        profile = read_business(cursor, business_id)
        if not profile:
            return {'state': 'obsolete'}
        for card in refresh:
            if card['photo_candidates']:
                row['data']['sources'][card['source_key']]['photo_candidates'] = card['photo_candidates']
        row['data']['photo_report'] = initial_setup_photos.build_report(
            cursor, business_id, profile, row['data'].get('activity_type'), selection,
        )
        row['data']['photo_report_scope'] = _photo_scope(row)
        row['data']['photo_recognition'] = dict(list(recognition.items())[-64:])
        tracker.pop('id')
        persist(cursor, row)
        db.conn.commit()
        return {'state': 'ready'}
    finally:
        db.rollback_and_close()


class _SetupWordstatSearch:
    """Bound only the synchronous, unscoped preview. Regional coverage is a separate queued pass."""
    def __init__(self, live=True):
        self.client = WordstatClient.from_config(config) if live and config.is_configured() else None
        if self.client and config.oauth_token:
            self.client.set_access_token(config.oauth_token)
        self.results = {}
        self.deadline = None

    def lookup(self, name):
        if not self.client or not service_demand.safe_title(name) or re.search(r'(?:\d[\s()+-]*){7,}', name, re.I):
            return []
        seed = normalize_query_text(name)
        if not seed:
            return []
        if seed in self.results:
            return self.results[seed]
        if self.deadline is None:
            self.deadline = monotonic() + WORDSTAT_LOOKUP_WINDOW
        remaining = self.deadline - monotonic()
        if len(self.results) >= MAX_WORDSTAT_LOOKUPS or remaining <= 0:
            return []
        self.client.request_timeout = min(WORDSTAT_REQUEST_TIMEOUT, remaining)
        try:
            response = self.client.get_popular_queries([seed], config.default_region)
        except (ValueError, WordstatTemporaryUnavailable):
            response = None
        if not response:
            self.client = None
            return []
        items = extract_popular_queries(response)
        for item in items:
            category, confidence, _ = categorizer.categorize_service(item['keyword'])
            item['category'] = category if confidence >= 0.3 else 'other'
            item['updated_at'] = datetime.now(timezone.utc)
        self.results[seed] = sorted(items, key=lambda item: item['views'], reverse=True)
        return self.results[seed]


def _query_numbers_supported(query, service_name):
    return set(re.findall(r'\b\d+\b', query)).issubset(set(re.findall(r'\b\d+\b', service_name)))


def _wordstat(cursor, business_id, service, city, search):
    name = service['name']
    label = service_seo.search_label(name, service.get('description'))
    matches = find_service_wordstat_evidence(cursor, business_id, label, city)
    if not matches and (found := search.lookup(name)):
        matches = find_service_wordstat_evidence(cursor, business_id, label, city, candidates=found)
    return [{'text': clean(item['keyword'], 220), 'views': item['views'], 'source': 'Wordstat',
             'dated': str(item.get('updated_at') or '')[:10], 'category': item.get('category')}
            for item in matches if _query_numbers_supported(item['keyword'], name)]


def _measured_wordstat(keywords):
    return [item for item in keywords if item.get('source') == 'Wordstat'
            and isinstance(item.get('views'), int) and item['views'] > 0 and item.get('text')]


def _comparison(row):
    entries = list(row['data'].get('sources', {}).values())
    own = {item['provider']: item for item in entries if item['kind'] == 'map' and item['status'] == 'ready' and not item.get('competitor')}
    comparisons = []
    for item in entries:
        if not item.get('competitor') or item['status'] != 'ready':
            continue
        ours = own.get(item['provider'])
        comparisons.append({'url': item['url'], 'name': item.get('name'), 'platform': item['provider'],
                            'checked_at': item.get('observed_at') or item.get('checked_at'),
                            'our_checked_at': (ours or {}).get('observed_at') or (ours or {}).get('checked_at'),
                            'ours': (ours or {}).get('metrics'), 'theirs': item.get('metrics'),
                            'our_services': [service['name'] for service in (ours or {}).get('catalog', [])][:12],
                            'their_services': [service['name'] for service in item.get('catalog', [])][:12]})
    return comparisons


def _local_topics(name, city, source):
    topics = [{'text': name, 'source': source, 'views': None, 'dated': ''}]
    city_words = ' '.join(re.findall(r'\w+', city.casefold()))
    name_words = ' '.join(re.findall(r'\w+', name.casefold()))
    if city_words and f' {city_words} ' not in f' {name_words} ' and len(name) + len(city) < 220:
        topics.append({'text': f'{name} {city}', 'source': 'Тема с городом', 'views': None, 'dated': ''})
    return topics


def prepare_seo(cursor, row, profile, *, live_wordstat=True):
    cursor.execute('''SELECT DISTINCT ON (LOWER(BTRIM(name)))
        id,name,description,category,optimized_name,optimized_description,keywords FROM userservices
        WHERE business_id=%s AND is_active IS NOT FALSE
        ORDER BY LOWER(BTRIM(name)),name,id''', (row['business_id'],))
    services = {}
    for value in cursor.fetchall():
        item = dict(value)
        services.setdefault(clean(item['name']).casefold(), item)
    for item in row['data'].get('declared_services', []):
        services.setdefault(item['name'].casefold(), dict(item))
    for source in row['data'].get('sources', {}).values():
        if source['status'] != 'ready' or source.get('competitor'):
            continue
        for item in source.get('catalog', []):
            services.setdefault(item['name'].casefold(), dict(item))
    variants_by_name = {}
    for source in row['data'].get('sources', {}).values():
        if source['status'] == 'ready' and not source.get('competitor'):
            for entry in source.get('catalog', []):
                variants_by_name.setdefault(clean(entry.get('name')).casefold(), []).append(entry)
    city = clean(profile.get('city'), 120)
    category = row['data'].get('activity_type')
    if not category and profile.get('business_type'):
        cursor.execute('SELECT label FROM businesstypes WHERE type_key=%s LIMIT 1', (profile['business_type'],))
        category = (cursor.fetchone() or {}).get('label')
    search = _SetupWordstatSearch(live=live_wordstat)
    previous_by_key = {item['key']: item for item in row['data'].get('services', [])}
    proposals = []
    for service in services.values():
        name = service['name']
        keywords = _wordstat(cursor, row['business_id'], service, city, search)
        description = service.get('description') or ''
        proposed = service.get('optimized_name') or name
        proposed_desc = service.get('optimized_description') or description
        if not keywords:
            keywords = _local_topics(name, city, 'Тема из каталога')
        key = fingerprint(name.casefold())
        previous = previous_by_key.get(key) or {}
        assigned = parse_service_keywords(service.get('keywords'))
        suggested = [item['text'] for item in _measured_wordstat(keywords)]
        accepted = bool(previous.get('accepted') and previous.get('service_id') == service.get('id')
                        and previous['proposed'] == proposed and previous['proposed_description'] == proposed_desc
                        and merge_service_wordstat_keywords(assigned, suggested) == assigned)
        proposals.append({'key': key, 'service_id': service.get('id'), 'original': name, 'accepted': accepted,
                          'price_text': service.get('price_text'),
                          'source_business_id': service.get('source_business_id') or row['business_id'],
                          'description': description, 'previous_name': service.get('optimized_name'),
                          'previous_description': service.get('optimized_description'),
                          'proposed': proposed, 'proposed_description': proposed_desc,
                          'source_url': service.get('url'), 'source_quote': service.get('quote'), 'source_origin': service.get('origin'),
                          'source_variants': variants_by_name.get(name.casefold(), [])[:6],
                          'price_conflict': len({entry.get('price_text') for entry in variants_by_name.get(name.casefold(), []) if entry.get('price_text')}) > 1, 'category': service.get('category'),
                          'keywords': keywords})
        if previous.get('duration_answer'):
            options = service_price_quality.duration_options(proposals[-1])
            if service_price_quality.resolution(previous, options):
                proposals[-1]['duration_answer'] = previous['duration_answer']
    proposals = service_seo.review_catalog(proposals, prepare=True)
    category_keywords = []
    if category:
        keywords = _wordstat(cursor, row['business_id'], {'name': category}, city, search)
        category_keywords = keywords or _local_topics(category, city, 'Вид деятельности')
    if proposals and not row.get('provisional') and not row['data'].get('saved'):
        row['data']['service_ai'] = {'state': 'pending'}
    row['data'].update(services=proposals, seo_revision=service_seo.REVISION, price_quality_checked=True,
                       category_keywords=category_keywords, seo_dirty=False, seo_prepared=True,
                       seo_profile_scope=fingerprint(profile.get('name'), profile.get('city'), profile.get('business_type')))


def source_findings(row, kind):
    data = row['data']
    items = [
        finding
        for source in data.get('sources', {}).values()
        if source['status'] == 'ready' and not source.get('competitor')
        for finding in source.get(kind, [])
    ]
    if kind == 'profile':
        items.extend(data.get('lead_contacts', []))
    return {
        fingerprint(finding.get('field'), finding['text'], finding['url']): finding
        for finding in items
        if finding.get('field') != 'contact_phone' or not is_medical_service_code(finding['text'])
    }


def _profile_fill_values(row, profile):
    from services.business_settings_registry import normalize_patch

    found = {}
    for item in source_findings(row, 'profile').values():
        field = item.get('field')
        if field not in ('address', 'city', 'contact_phone', 'contact_email') or profile.get(field):
            continue
        text = clean(item['text'])
        if not text:
            continue
        try:
            value = normalize_patch({field: text})[field]
        except ValueError:
            continue
        key = re.sub(r'\D', '', value) if field == 'contact_phone' else value.casefold()
        if field == 'contact_phone' and not 7 <= len(key) <= 15:
            continue
        found.setdefault(field, {}).setdefault(key, value)
    return {field: next(iter(values.values())) for field, values in found.items() if len(values) == 1}


def _cabinet_saved(row, profile):
    data = row['data']
    if not data.get('saved') or any(not item.get('accepted') for item in data.get('services', [])):
        return False
    return (set(source_findings(row, 'facts')).issubset(data.get('accepted_facts', []))
            and not _profile_fill_values(row, profile))


def _service_review_items(cursor, row):
    proposals = row['data'].get('services', [])
    ids = [item['service_id'] for item in proposals if item.get('service_id')]
    original_ids = set()
    if ids:
        cursor.execute('''SELECT id FROM userservices WHERE business_id=%s AND id=ANY(%s)
            AND is_active IS NOT FALSE AND source IS DISTINCT FROM 'initial_setup' ''',
                       (row['business_id'], ids))
        original_ids = {str(item['id']) for item in cursor.fetchall()}
    map_services = {item['name'].casefold()
                    for source in row['data'].get('sources', {}).values()
                    if source['kind'] == 'map' and source['status'] == 'ready' and not source.get('competitor')
                    for item in source.get('catalog', [])}
    return [dict({key: value for key, value in item.items() if key != 'duration_answer'},
                 has_original=item.get('service_id') in original_ids
                 or item['original'].casefold() in map_services) for item in proposals]


def _opportunity_summary(cursor, row, jobs):
    opportunities = row['data'].get('opportunities') or {}
    if not opportunities:
        return None
    partners = len(opportunities.get('partners') or [])
    status = opportunities.get('status')
    if status in ('queued', 'running'):
        job_status = jobs.get(opportunities.get('job_id'))
        status = job_status if job_status in ('queued', 'running') else 'failed'
    blocked_by_budget = opportunities.get('map_search_budget_used', False)
    if (status == 'ready' and opportunities.get('has_location') and not partners
            and not opportunities.get('provider_started') and 'map_search_budget_used' not in opportunities):
        blocked_by_budget = setup_map_read_budget_used(cursor, row['business_id'])
    return {
        'status': status,
        'phase': opportunities.get('phase'),
        'city': opportunities.get('city'),
        'has_location': opportunities.get('has_location'),
        'partner_count': partners,
        'partners': opportunities.get('partners') or [],
        'creator_count': len(opportunities.get('creators') or []),
        'gap_reported': bool(opportunities.get('gap_reported')),
        'map_search_failed': bool(opportunities.get('partner_search_unavailable')),
        'map_search_started': bool(opportunities.get('map_search_attempted') or opportunities.get('provider_started')),
        'map_search_budget_used': blocked_by_budget,
    }


def status(cursor, row, profile, can_edit):
    data = row['data']
    items = data.get('sources', {})
    ids = [item['job_id'] for item in items.values() if item.get('job_id') and item['status'] == 'queued']
    ids.extend(track['job_id'] for item in items.values()
               if (track := item.get('website_audit_job')) and track.get('job_id'))
    draft_job = data.get('draft_job', {}).get('id')
    if draft_job:
        ids.append(draft_job)
    ids += [item['reviews_job']['id'] for item in items.values() if item.get('reviews_job', {}).get('id')]
    photo_job = data.get('photo_job', {}).get('id')
    if photo_job:
        ids.append(photo_job)
    opportunities_job = (data.get('opportunities') or {}).get('job_id')
    if opportunities_job:
        ids.append(opportunities_job)
    jobs = {}
    if ids:
        cursor.execute('SELECT id,status FROM operator_async_jobs WHERE business_id=%s AND id=ANY(%s)',
                       (row['business_id'], ids))
        jobs = {str(item['id']): item['status'] for item in cursor.fetchall()}
    sources = []
    for key, item in items.items():
        visible = {k: v for k, v in item.items() if k not in (
            'profile', 'facts', 'links', 'catalog', 'job_id', 'evidence', 'manual_text', 'photo_candidates', 'website_audit_job',
            'apify_job_id', 'capture_method', 'reviews_job', 'refresh_snapshot',
        )}
        if 'apify' in (visible.get('note') or '').lower():
            visible['note'] = ('Карточка прочитана.' if item['status'] == 'ready'
                               else 'Не удалось прочитать источник. Попробуйте ещё раз позже.')
        if item['status'] == 'queued':
            state = jobs.get(item.get('job_id'))
            if not state or state in ('failed', 'cancelled', 'completed'):
                visible.update(status='unavailable', note='Чтение прервано. Можно повторить.')
            elif state == 'running':
                visible['status'] = 'running'
        audit_job = item.get('website_audit_job', {}).get('job_id')
        if audit_job:
            audit_state = jobs.get(audit_job)
            visible['website_audit'] = ({'status': audit_state} if audit_state in ('queued', 'running') else
                                        audit_unavailable('SEO-проверка была прервана. Можно повторить.'))
        review_job = item.get('reviews_job', {}).get('id')
        if review_job:
            review_state = jobs.get(review_job)
            visible['review_import'] = (
                {'status': review_state} if review_state in ('queued', 'running') else
                {'status': 'unavailable', 'note': 'Загрузка отзывов прервалась. Можно повторить.'}
            )
        visible.update(key=key, service_count=len(item.get('catalog', [])),
                       photo_candidate_count=len(item.get('photo_candidates', [])))
        sources.append(visible)
    photo_report = data.get('photo_report')
    if photo_job:
        job_state = jobs.get(photo_job)
        current_report = photo_report if data.get('photo_report_scope') == _photo_scope(row) else None
        photo_report = {**(current_report or {}), 'status': job_state} if job_state in ('queued', 'running') else {
            'status': 'unavailable', 'note': 'Проверка фото прервалась. Запустите её ещё раз.',
        }
    elif photo_report and ('shortlist' not in photo_report or data.get('photo_report_scope') != _photo_scope(row)):
        photo_report = {'status': 'unavailable', 'note': 'Обновите отчёт по фото, чтобы получить актуальную подборку.'}
    draft_status = jobs.get(draft_job)
    if draft_job and draft_status not in ('queued', 'running'):
        draft_status = 'failed'
    if draft_status in (None, 'failed') and _draft_needs_source(data, sources):
        draft_status = 'needs_source'
    ready = bool(data.get('seo_prepared') and not data.get('seo_dirty') and not draft_status
                 and not any(item['status'] in ('added', 'queued', 'running') for item in sources))
    report_ready = ready and (photo_report or {}).get('status') not in ('queued', 'running')
    from services.initial_setup_progress import preparation_progress
    opportunities = _opportunity_summary(cursor, row, jobs)
    progress = preparation_progress(data, profile, sources, photo_report,
                                    map_search_budget_used=bool(opportunities and opportunities['map_search_budget_used']))

    return {'business_id': row['business_id'], 'revision': row['revision'], 'origin': row['origin'], 'can_edit': can_edit,
            'provisional': row['provisional'], 'profile': {k: profile.get(k) for k in CURRENT_FIELDS},
            'service_ai': {k: v for k, v in (data.get('service_ai') or {}).items()
                           if k not in ('job_id', 'decisions', 'rejection_reasons', 'missing_reasons', 'untracked')},
            'sources': sources, 'services': _service_review_items(cursor, row), 'seo_dirty': bool(data.get('seo_dirty')),
            'seo_prepared': bool(data.get('seo_prepared')), 'saved': _cabinet_saved(row, profile),
            'started': bool(data.get('started')), 'activity_type': data.get('activity_type'),
            'category_keywords': data.get('category_keywords', []),
            'photo_report': photo_report, 'draft_status': draft_status, 'draft_ready': ready, 'report_ready': report_ready,
            'preparation_progress': progress,
            'opportunities': opportunities,
            'facts': [{'key': key, **value, 'accepted': key in data.get('accepted_facts', [])}
                      for key, value in source_findings(row, 'facts').items()],
            'profile_choices': [{'key': key, **value} for key, value in source_findings(row, 'profile').items()],
            'comparisons': _comparison(row),
            'activity': [
                {**item, 'reply': SOURCE_ADDED_REPLY} if item.get('reply') == LEGACY_SOURCE_ADDED_REPLY else item
                for item in data.get('activity', [])
            ]}


def log(row, message, reply):
    history = row['data'].setdefault('activity', [])
    history.append({'message': message, 'reply': reply, 'at': datetime.now(timezone.utc).isoformat()})
    del history[:-12]


def _update_profile(cursor, row, actor_id, patch, *, invalidate_seo=True):
    from services.business_chat_changes import save_values
    save_values(cursor, row['business_id'], actor_id, patch, 'initial-setup:' + str(uuid.uuid4()))
    if invalidate_seo and set(patch).intersection(('name', 'city', 'address', 'business_type')):
        row['data']['seo_dirty'] = True


def _apply_service(cursor, row, actor_id, profile, payload):
    key = payload.get('key')
    selected = next((item for item in row['data'].get('services', []) if item['key'] == key), None)
    if not selected or row['data'].get('seo_dirty'):
        raise Conflict('Сначала обновите разбор услуг.')
    if selected.get('price_conflict') and not selected.get('accepted') and not isinstance(payload.get('description'), str):
        raise Conflict('В источниках разные цены. Откройте услугу и подтвердите описание и цену перед сохранением.')
    override_name = clean(payload.get('name', selected['proposed']), 240)
    override_desc = clean(payload.get('description', selected['proposed_description']), 1200)
    if not override_name:
        raise ValueError('Укажите название услуги.')
    if selected.get('accepted'):
        return 'Изменение уже сохранено в «Услугах».'
    business_id = row['business_id']
    candidates = [{'keyword': item['text'], 'views': item['views'], 'category': item.get('category')}
                  for item in _measured_wordstat(selected.get('keywords', []))]
    matches = find_service_wordstat_evidence(
        cursor, business_id, service_seo.search_label(selected['original'], selected.get('description')),
        clean(profile.get('city'), 120), candidates=candidates,
    ) if candidates else []
    phrases = [item['keyword'] for item in matches]
    if selected.get('service_id'):
        cursor.execute('''SELECT * FROM userservices WHERE business_id=%s AND id=%s AND is_active IS NOT FALSE FOR UPDATE''',
                       (business_id, selected['service_id']))
        current = cursor.fetchone()
        if not current or any((current[field] or '') != (selected[original] or '') for field, original in (
            ('name', 'original'), ('description', 'description'), ('optimized_name', 'previous_name'),
            ('optimized_description', 'previous_description')
        )):
            raise Conflict('Услугу изменили. Обновите разбор перед сохранением.')
        keywords = current['keywords']
        if phrases:
            assigned = parse_service_keywords(keywords)
            if current.get('source') == 'initial_setup':
                assigned = [phrase for phrase in assigned if _query_numbers_supported(phrase, selected['original'])]
            merged = merge_service_wordstat_keywords(assigned, phrases)
            keywords = json.dumps(merged, ensure_ascii=False)
        # Saving the whole cabinet must not replace a filtered-out manual draft.
        if (not selected.get('reason') and 'name' not in payload and 'description' not in payload
                and (current['optimized_name'] or current['optimized_description'])):
            if keywords != current['keywords']:
                cursor.execute('''UPDATE userservices SET keywords=%s,updated_at=NOW()
                    WHERE business_id=%s AND id=%s''', (keywords, business_id, current['id']))
        else:
            cursor.execute('''UPDATE userservices SET optimized_name=%s,optimized_description=%s,keywords=%s,updated_at=NOW()
                WHERE business_id=%s AND id=%s''', (override_name, override_desc, keywords, business_id, current['id']))
    else:
        cursor.execute('SELECT id FROM userservices WHERE business_id=%s AND LOWER(BTRIM(name))=LOWER(%s) AND is_active IS NOT FALSE LIMIT 1',
                       (business_id, selected['original']))
        if cursor.fetchone():
            raise Conflict('Услуга уже появилась в каталоге. Обновите разбор.')
        service_id = str(uuid.uuid4())
        cursor.execute('''INSERT INTO userservices (id,user_id,business_id,name,description,category,
            optimized_name,optimized_description,keywords,source,is_active,created_at,updated_at)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,'initial_setup',TRUE,NOW(),NOW())''',
            (service_id, actor_id, business_id, selected['original'], selected['description'],
             selected.get('category') or '', override_name, override_desc, json.dumps(phrases, ensure_ascii=False)))
        selected['service_id'] = service_id
    if override_name != selected['proposed'] or override_desc != selected['proposed_description']:
        selected.pop('reason', None)
        selected.pop('search_query', None)
    selected.update(accepted=True, proposed=override_name, proposed_description=override_desc)
    return 'Вариант сохранён в разделе «Услуги».'


def _save_fact(cursor, row, actor, payload):
    from services import business_knowledge

    key = payload.get('key')
    fact = source_findings(row, 'facts').get(key)
    if not fact:
        raise Conflict('Источник изменился. Проверьте факты ещё раз.')
    approved = row['data'].setdefault('accepted_facts', [])
    if key in approved:
        return 'Факт уже сохранён.'
    fact_text = clean(payload.get('text', fact['text']), 700)
    if not fact_text:
        raise ValueError('Укажите текст подтверждаемого факта.')
    cursor.execute("""SELECT 1 FROM business_knowledge_records
        WHERE scope_type='business' AND scope_id=%s AND kind='rule' AND archived=FALSE
          AND LOWER(BTRIM(payload_json->>'text'))=LOWER(%s) LIMIT 1""", (row['business_id'], fact_text))
    if cursor.fetchone():
        approved.append(key)
        return 'Факт уже сохранён.'
    business_knowledge.mutate(cursor, 'business', row['business_id'], actor, {
        'operation': 'rule',
        'request_id': 'initial-setup-fact:' + key,
        'payload': {'label': 'Факт из первичной настройки', 'text': fact_text, 'source': fact['url'],
                    'observed_at': fact['observed_at']},
    })
    approved.append(key)
    return 'Факт сохранён в «Знаниях о бизнесе». Его можно использовать в черновиках материалов.'


def _save_cabinet(cursor, row, actor, profile):
    for service in row['data'].get('services', []):
        if not service.get('accepted'):
            _apply_service(cursor, row, actor['user_id'], profile, {'key': service['key']})

    for key in source_findings(row, 'facts'):
        if key not in row['data'].get('accepted_facts', []):
            _save_fact(cursor, row, actor, {'key': key})

    business_id = row['business_id']
    website = []
    cursor.execute('SELECT url FROM businessmaplinks WHERE business_id=%s', (business_id,))
    map_urls = [item['url'] for item in cursor.fetchall()]
    for item in row['data'].get('sources', {}).values():
        if item.get('competitor'):
            continue
        if item['kind'] == 'website' and item['status'] == 'ready':
            website.append(item['url'])
        if item['kind'] == 'map' and item['status'] == 'ready':
            if not any(_link_matches(item['provider'], url, item['url']) for url in map_urls):
                cursor.execute('''INSERT INTO businessmaplinks(id,user_id,business_id,url,map_type) VALUES(%s,%s,%s,%s,%s)''',
                               (str(uuid.uuid4()), actor['user_id'], business_id, item['url'], item['provider']))
                map_urls.append(item['url'])
    patch = _profile_fill_values(row, profile)
    if not profile.get('website') and len(website) == 1:
        patch['website'] = website[0]
    if city := patch.pop('city', None):
        # For a new profile the confirmed source fills an empty city. Existing
        # profile edits still go through the normal settings and timezone flow.
        cursor.execute("UPDATE businesses SET city=%s,updated_at=NOW() WHERE id=%s AND COALESCE(BTRIM(city),'')=''",
                       (city,business_id))
    if patch:
        _update_profile(cursor, row, actor['user_id'], patch, invalidate_seo=False)
    from services.initial_setup_company_registry import sync_setup_company
    sync_setup_company(cursor, row, confirmed=True)
    row['data']['saved'] = True
    from services.initial_setup_opportunities import queue
    queue(cursor,row,read_business(cursor,business_id),actor['user_id'])
    return 'Данные сохранены. Кабинет и подготовленные разделы доступны через меню.'


FIELD_MESSAGE = re.compile(r'(?i)^(название|телефон|почта|email|адрес|город)\s*:\s*(.+)$')
DECLARATION = re.compile(r'(?i)^(вид деятельности|услуга)\s*:\s*(.+)$')
COORDINATES_MESSAGE = re.compile(r'(?i)^координаты\s*:\s*(.*)$')
COORDINATE_PAIR = re.compile(r'([+-]?\d+(?:\.\d+)?)\s*[,;]\s*([+-]?\d+(?:\.\d+)?)')


def _save_location_point(cursor, row, actor_id, profile, value):
    from services.company_registry_service import resolve_company_coordinates
    from services.initial_setup_company_registry import sync_setup_company
    from services.initial_setup_opportunities import queue

    coordinates = COORDINATE_PAIR.fullmatch(value)
    if not coordinates:
        raise ValueError('Укажите широту и долготу в формате «Координаты: 55.7558, 37.6176».')
    latitude, longitude = resolve_company_coordinates({'geo_lat': coordinates[1], 'geo_lon': coordinates[2]})
    if latitude is None or longitude is None:
        raise ValueError('Широта должна быть от −90 до 90, долгота от −180 до 180.')
    if not profile.get('city') or not profile.get('address'):
        raise ValueError('Сначала укажите город и адрес компании.')
    if resolve_company_coordinates(profile) == (latitude, longitude):
        return 'Эта точка уже сохранена. Поиск можно повторить в разделе «Партнёры и блогеры».'
    current_search = row['data'].get('opportunities') or {}
    if current_search.get('status') and _source_is_reading(cursor, row['business_id'], current_search):
        raise Conflict('Дождитесь текущего поиска партнёров, затем уточните точку.')
    cursor.execute('UPDATE businesses SET geo_lat=%s,geo_lon=%s,updated_at=NOW() WHERE id=%s',
                   (latitude, longitude, row['business_id']))
    sync_setup_company(cursor, row, confirmed=True)
    queue(cursor, row, read_business(cursor, row['business_id']), actor_id)
    return 'Точка сохранена. Ищем партнёров в радиусе 2 км.'


def message(cursor, row, actor, profile, payload):
    text = clean(payload.get('message'), 1500)
    if not text:
        raise ValueError('Напишите сообщение или вставьте ссылку.')
    links = [url.rstrip('.,);') for url in re.findall(r'https?://[^\s<>]+', text)]
    if len(links) > 5:
        raise ValueError('За один раз можно добавить до пяти ссылок.')
    display = 'Уточнение по настройке'
    if links:
        competitor = payload.get('competitor') is True or bool(re.match(r'(?i)конкурент\s*[: ]', text))
        added, skipped_telegram = 0, False
        for value in links:
            try:
                key = register_source(row, value, competitor=competitor)
            except TelegramChannelLinkRequired:
                skipped_telegram = True
                continue
            queue_source(cursor, row, actor['user_id'], key)
            added += 1
        if not added:
            raise TelegramChannelLinkRequired(TELEGRAM_CHANNEL_HINT)
        if skipped_telegram:
            reply = 'Остальные ссылки приняты. ' + TELEGRAM_CHANNEL_HINT
        else:
            display = 'Добавлены ссылки к настройке'
            reply = SOURCE_ADDED_REPLY
    elif coordinates := COORDINATES_MESSAGE.fullmatch(text):
        display = text
        reply = _save_location_point(cursor, row, actor['user_id'], profile, coordinates[1])
    elif declaration := DECLARATION.match(text):
        display = text
        if declaration[1].lower() == 'вид деятельности':
            row['data']['activity_type'] = clean(declaration[2], 160)
            reply = 'Вид деятельности учтён при подборе поисковых запросов.'
        else:
            name, _, description = declaration[2].partition('|')
            name = clean(name, 240)
            services = row['data'].setdefault('declared_services', [])
            existing = next((item for item in services if item['name'].casefold() == name.casefold()), None)
            if not name or (not existing and len(services) >= 30):
                raise ValueError('Укажите название услуги. Можно добавить до 30 услуг.')
            if existing:
                existing['description'] = clean(description, 900)
            else:
                services.append({'name': name, 'description': clean(description, 900)})
            reply = 'Услуга добавлена для разбора. После проверки её можно сохранить в каталог.'
        row['data']['seo_dirty'] = True
    else:
        match = FIELD_MESSAGE.match(text)
        fields = {'название': 'name', 'телефон': 'contact_phone', 'почта': 'contact_email', 'email': 'contact_email', 'адрес': 'address', 'город': 'city'}
        if match:
            display = text
            field = fields[match[1].lower()]
            _update_profile(cursor, row, actor['user_id'], {field: match[2]})
            reply = 'Поле обновлено в профиле LocalOS.'
            if field in ('city', 'address') and row['data'].get('saved'):
                from services.initial_setup_opportunities import queue
                updated_profile = read_business(cursor, row['business_id'])
                if updated_profile.get('address') and updated_profile.get('city'):
                    queue(cursor, row, updated_profile, actor['user_id'])
        else:
            reply = 'Пришлите ссылку или напишите, например, «Название: Новое название» или «Телефон: …».'
    # Message history belongs to the intake record. Keep link contents bounded and canonical.
    log(row, display, reply)
    return reply


def intake_message(cursor, row, actor, profile, payload):
    reply = message(cursor, row, actor, profile, payload)
    if payload.get('auto') is True and re.search(r'https?://', payload.get('message', '')):
        queue_added(cursor, row, actor['user_id'])
        queue_draft(cursor, row, actor['user_id'])
    elif row['data'].get('auto_draft') and row['data'].get('seo_dirty'):
        queue_draft(cursor, row, actor['user_id'], retry=not row['data'].get('draft_job', {}).get('id'))
    return reply


def _source_is_reading(cursor, business_id, item):
    if item['status'] not in ('queued', 'running'):
        return False
    cursor.execute('SELECT status FROM operator_async_jobs WHERE id=%s AND business_id=%s',
                   (item.get('job_id'), business_id))
    job = cursor.fetchone()
    return bool(job and job['status'] in ('queued', 'running'))


def restart_setup(cursor, row, actor_id, profile, confirmed):
    if confirmed is not True:
        raise ValueError('Подтвердите повторный запуск первичной настройки.')
    data = row['data']
    if not _cabinet_saved(row, profile):
        raise Conflict('Сначала завершите текущую настройку.')
    cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE business_id=%s
        AND starts_with(kind, 'initial_setup_') AND status IN ('queued','running') LIMIT 1""", (row['business_id'],))
    if cursor.fetchone():
        raise Conflict('Дождитесь завершения текущих проверок.')
    for field in ('draft_job', 'photo_job', 'photo_report', 'photo_report_scope', 'opportunities',
                  'services', 'category_keywords', 'seo_profile_scope'):
        data.pop(field, None)
    data.update(job_run_id=uuid.uuid4().hex, started=True, saved=False, seo_dirty=True, seo_prepared=False)
    for key, item in list(data.get('sources', {}).items()):
        data['sources'][key] = {field: item[field] for field in (
            'url', 'provider', 'kind', 'competitor', 'found_on', 'manual_text',
        ) if field in item}
        data['sources'][key].update(status='added', refresh_snapshot=True)
    if not data.get('sources'):
        seed_profile_sources(cursor, row, profile)
    queue_added(cursor, row, actor_id)
    queue_draft(cursor, row, actor_id)
    return 'Начали повторную настройку. Перепроверяем сохранённые источники.'


def operate(cursor, row, actor, profile, payload):
    action = payload.get('action')
    actor_id = actor['user_id']
    if action in ('service_duration', 'price_decision') and row['data'].get('registration_check_id'):
        cursor.execute("""SELECT 1 FROM journey_actions WHERE business_id=%s AND entity_type='today_map_work'
            AND action_type='update_yandex_services' AND status IN ('ready','in_progress','waiting','blocked','completed')
            AND payload_json->'offer'->>'registration_id'=%s
            AND payload_json->'offer'->'price_plan' IS NOT NULL LIMIT 1""",
            (row['business_id'], row['data']['registration_check_id']))
        if cursor.fetchone():
            raise Conflict('Этот прайс уже согласован. Откройте поручение, чтобы проверить его статус.')
    if action == 'price_decision':
        data = row['data']
        state = (data.get('service_ai') or {}).get('state')
        if (row.get('provisional') or data.get('saved') or data.get('seo_dirty')
                or state in ('pending', 'queued') or not (data.get('seo_prepared') or state == 'ready')
                or not service_price_quality.save_decision(data, row['business_id'], payload, actor_id)):
            raise Conflict('Прайс обновился. Проверьте актуальные данные.')
        return 'Сохранили решение в черновике. На картах ничего не меняли.'
    if action == 'service_duration':
        data = row['data']
        services = data.get('services') or []
        matching = [item for item in services if item.get('key') == payload.get('key')]
        if (len(matching) != 1 or data.get('seo_dirty') or data.get('saved') or row.get('provisional')
                or (not data.get('seo_prepared') and (data.get('service_ai') or {}).get('state') != 'ready')
                or (data.get('service_ai') or {}).get('state') in ('pending', 'queued')
                or (matching[0].get('source_business_id') or row['business_id']) != row['business_id']):
            raise Conflict('Прайс обновился. Откройте свежий разбор.')
        selected = matching[0]
        options = service_price_quality.duration_options(selected)
        if not options or options['source'] != payload.get('source'):
            raise Conflict('Условия услуги изменились. Обновите разбор.')
        value = payload.get('choice')
        if value != 'later' and (type(value) is not int or value not in options['minutes']):
            raise ValueError('Выберите одну из указанных длительностей.')
        proposal = dict(selected, duration_answer=dict(source=options['source'], choice=value, actor_id=actor_id))
        updated = service_seo.review_catalog([proposal if item is selected else item for item in services], prepare=True)
        if value != 'later' and not next(item for item in updated if item['key'] == selected['key']).get('reason'):
            raise Conflict('Такой вариант уже есть в прайсе. Проверьте услуги.')
        data['services'] = updated
        return 'Вопрос отложен.' if value == 'later' else 'Уточнили длительность в черновике. На карте ничего не меняли.'
    if action == 'message':
        return intake_message(cursor, row, actor, profile, payload)
    if action == 'restart':
        return restart_setup(cursor, row, actor_id, profile, payload.get('confirmed'))
    if action == 'reviews_retry':
        from services.initial_setup_reviews import queue as queue_reviews
        queue_reviews(cursor, row, actor_id, payload.get('key'), retry=True)
        return 'Загрузка отзывов запущена.'
    if action == 'draft_retry':
        queue_added(cursor, row, actor_id)
        queue_draft(cursor, row, actor_id, retry=True)
        return 'Подготовка черновика запущена.'
    if action == 'read':
        queue_added(cursor, row, actor_id)
        if row['data'].get('auto_draft'):
            queue_draft(cursor, row, actor_id)
        return 'Чтение добавленных источников запущено.'
    if action == 'photo_check':
        _queue_photos(cursor, row, actor_id)
        return 'Проверка фото запущена.'
    if action == 'photo_pick':
        key = payload.get('key')
        if not isinstance(key, str) or not key:
            raise ValueError('Выберите фотографию.')
        _queue_photos(cursor, row, actor_id, key=key, category=payload.get('category'))
        return 'Проверяем кадр. Если он подходит, добавим ссылку в подборку.'
    if action == 'website_audit':
        key = payload.get('key')
        if not isinstance(key, str) or key not in row['data'].get('sources', {}):
            raise ValueError('Источник недоступен.')
        queue_source(cursor, row, actor_id, key, audit_only=True)
        return 'SEO-проверка сайта запущена.'
    if action == 'source_refresh':
        item = row['data'].get('sources', {}).get(payload.get('key'))
        if not item or item.get('competitor') or item['kind'] == 'map':
            raise ValueError('Выберите собственный сайт или социальный источник.')
        if _source_is_reading(cursor, row['business_id'], item):
            raise Conflict('Дождитесь текущего чтения источника.')
        for field in ('manual_text', 'evidence', 'extraction'):
            item.pop(field, None)
        item.update(status='added', attempt=0, input_version=int(item.get('input_version') or 0) + 1)
        row['data']['saved'] = False
        queue_source(cursor, row, actor_id, payload['key'])
        if row['data'].get('auto_draft'):
            queue_draft(cursor, row, actor_id)
        return 'Запущено новое чтение источника. Сохранённые услуги и профиль остаются до проверки новых данных.'
    if action == 'source_text':
        item = row['data'].get('sources', {}).get(payload.get('key'))
        text = payload.get('text')
        if not item or item.get('competitor') or item['kind'] == 'map':
            raise ValueError('Выберите собственный сайт или социальный источник.')
        if _source_is_reading(cursor, row['business_id'], item):
            raise Conflict('Дождитесь текущего чтения источника.')
        if not isinstance(text, str) or not 15 <= len(text.strip()) <= 12000:
            raise ValueError('Вставьте от 15 до 12 000 символов из описания компании или каталога.')
        item.update(manual_text=text.strip(), input_version=int(item.get('input_version') or 0) + 1,
                    status='added', attempt=0)
        row['data']['saved'] = False
        queue_source(cursor, row, actor_id, payload['key'])
        if row['data'].get('auto_draft'):
            queue_draft(cursor, row, actor_id)
        return 'Текст принят. После разбора проверьте предложенные данные и услуги.'
    if action == 'retry':
        key = payload.get('key')
        item = row['data'].get('sources', {}).get(key)
        if not item:
            raise ValueError('Источник недоступен.')
        if item['status'] == 'queued':
            cursor.execute('SELECT status FROM operator_async_jobs WHERE id=%s', (item['job_id'],))
            job = cursor.fetchone()
            if not job or job['status'] not in ('queued', 'running'):
                item['status'] = 'unavailable'
        queue_source(cursor, row, actor_id, key, retry=True)
        if row['data'].get('auto_draft'):
            queue_draft(cursor, row, actor_id)
        return 'Проверьте статус чтения в списке источников.'
    if action == 'remove':
        key = payload.get('key')
        item = row['data'].get('sources', {}).pop(key, None)
        if item:
            row['data'].setdefault('retired_sources', {})[key] = item
            if not item.get('competitor'):
                row['data']['seo_dirty'] = True
                row['data']['saved'] = False
        if row['data'].get('auto_draft'):
            queue_draft(cursor, row, actor_id)
        return 'Источник исключён из подготовки.'
    if action == 'prepare':
        if row['data'].get('auto_draft'):
            queue_draft(cursor, row, actor_id, retry=True)
            return 'Подготовка черновика запущена.'
        sources = status(cursor, row, profile, True)['sources']
        if any(source['status'] in ('added', 'queued', 'running') for source in sources):
            raise Conflict('Дождитесь чтения источников перед разбором услуг.')
        if (any(source.get('photo_candidates') for source in _photo_sources(row).values())
                and not row['data'].get('photo_job', {}).get('id')
                and row['data'].get('photo_report_scope') != _photo_scope(row)):
            _queue_photos(cursor, row, actor_id)
        prepare_seo(cursor, row, profile)
        return 'Разбор каталога готов. Проверьте услуги и поисковые запросы.'
    if action == 'profile':
        choice = source_findings(row, 'profile').get(payload.get('key'))
        if not choice:
            raise Conflict('Источник изменился. Проверьте значения ещё раз.')
        _update_profile(cursor, row, actor_id, {choice['field']: choice['text']})
        if row['data'].get('auto_draft') and row['data'].get('seo_dirty'):
            queue_draft(cursor, row, actor_id)
        return 'Выбранное значение сохранено в профиле.'
    if action == 'service':
        return _apply_service(cursor, row, actor_id, profile, payload)
    if action == 'fact':
        return _save_fact(cursor, row, actor, payload)
    if action == 'save':
        if not status(cursor, row, profile, True)['draft_ready']:
            raise Conflict('Сначала завершите разбор услуг.')
        return _save_cabinet(cursor, row, actor, profile)
    raise ValueError('Выберите действие настройки.')


def start_from_operator(cursor, business_id, user_id, source_message, actor_context=None):
    """Start the selected business setup from one explicit Operator command."""
    from services.business_permissions import load_actor, require_permission

    context = actor_context if isinstance(actor_context, dict) else {}
    actor = load_actor(cursor, user_id)
    if context.get('is_superadmin'):
        actor['is_superadmin'] = True
    if not actor_allowed(cursor, business_id, actor):
        return {
            'status': 'blocked',
            'chat_response': 'Первичная настройка пока недоступна для этой компании.',
            'blocked_reasons': ['initial_setup_unavailable'],
            'external_writes_performed': False,
        }
    require_permission(cursor, business_id, actor, 'business.settings.write')
    profile = read_business(cursor, business_id, lock=True)
    if not profile:
        return {
            'status': 'blocked',
            'chat_response': 'Выбранная компания недоступна.',
            'blocked_reasons': ['business_not_found'],
            'external_writes_performed': False,
        }
    row = load(cursor, business_id, lock=True)
    if not row:
        row = init(cursor, business_id, 'staff' if actor.get('is_superadmin') else 'owner')
    seed_profile_sources(cursor, row, profile)
    row['data']['started'] = True
    reply = intake_message(cursor, row, actor, profile, {'message': source_message, 'auto': True})
    persist(cursor, row)
    queued = any(item.get('status') == 'queued' for item in row['data'].get('sources', {}).values())
    return {
        'status': 'queued' if queued else 'completed',
        'chat_response': 'Первичная настройка начата. ' + reply,
        'result_ref': {
            'href': '/dashboard/operator?setup=1&business_id=' + business_id,
            'label': 'Открыть первичную настройку',
        },
        'external_writes_performed': False,
        'internal_writes_performed': True,
        'credit_charged': False,
        'paid_actions_performed': False,
    }


def lead_allowed(lead_id):
    cohort = targets('LEAD')
    return enabled() and (lead_id in cohort if cohort else not targets('BUSINESS'))


def start_lead(db, cursor, lead, actor_id):
    from services.company_registry_service import ensure_company_for_lead

    lead_id = str(lead['id'])
    identity = ensure_company_for_lead(db.conn, lead_id, lead, source='initial_setup_lead')
    city = clean(lead.get('city'), 120)
    name = clean(lead['name'], 250)
    identity_lock = identity['company_location_id'] or f'{name.casefold()}|{city.casefold()}'
    cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))', ('initial-setup-lead:' + identity_lock,))
    cursor.execute("""SELECT DISTINCT b.id FROM businesses b
        LEFT JOIN business_company_links relation ON relation.business_id=b.id
        WHERE b.is_active IS NOT FALSE AND b.entity_group IN ('client','internal')
          AND (b.id=%s OR (relation.company_location_id=%s::uuid)
               OR (LOWER(BTRIM(b.name))=LOWER(%s) AND LOWER(COALESCE(b.city,''))=LOWER(%s)))
        LIMIT 3""", (lead.get('business_id'), identity['company_location_id'] or None, name, city))
    match = cursor.fetchall()
    business_id = None
    if match:
        if len(match) != 1 or not identity['company_location_id']:
            raise Conflict('Возможно, компания уже есть. Откройте нужную компанию в админке и начните настройку оттуда.')
        candidate_id = str(match[0]['id'])
        cursor.execute('''SELECT 1 FROM business_company_links WHERE business_id=%s AND company_location_id=%s::uuid''',
                       (candidate_id, identity['company_location_id']))
        if not cursor.fetchone():
            raise Conflict('Проверьте компанию с похожим названием в админке.')
        business_id = candidate_id
    provisional = business_id is None
    if provisional:
        if os.getenv('LOCALOS_INITIAL_SETUP_BUSINESS_IDS', '').strip():
            raise Conflict('В пилоте сначала подготовьте существующий кабинет в админке.')
        business_id = db.create_business(name=name, address=clean(lead.get('address'), 1000) or None, city=city or None,
                                         owner_id=actor_id, entity_group='internal', moderation_status='pending',
                                         country=clean(lead.get('country_code') or lead.get('country'), 2) or None)
        cursor.execute('''INSERT INTO business_company_links(business_id,company_id,company_location_id,relation_role,is_primary)
            VALUES (%s,%s,%s::uuid,'operator',TRUE) ON CONFLICT DO NOTHING''',
            (business_id, identity['company_id'], identity['company_location_id'] or None))
    if not allowed(business_id):
        raise Conflict('Этот бизнес пока не входит в пилот настройки.')
    profile = read_business(cursor, business_id, lock=True)
    row = init(cursor, business_id, 'staff', lead_id=lead_id, provisional=provisional)
    if row['lead_id'] not in (None, lead_id):
        raise Conflict('У этого кабинета уже есть связанный лид.')
    if not row['lead_id']:
        cursor.execute('UPDATE initial_business_setups SET lead_id=%s WHERE business_id=%s', (lead_id, business_id))
    seed_profile_sources(cursor, row, profile)
    if not row['data'].get('activity_type') and clean(lead.get('category'), 160):
        row['data']['activity_type'] = clean(lead.get('category'), 160)
    for column in ('website', 'source_url', 'telegram_url', 'whatsapp_url'):
        value = lead.get(column)
        if isinstance(value, str) and value.startswith(('http://', 'https://')):
            try:
                register_source(row, value)
            except ValueError:
                continue
    # Keep lead contact data as observations to review, separate from ownership.
    try:
        _, _, observed_url = source_url(lead.get('source_url'))
    except ValueError:
        observed_url = ''
    row['data']['lead_contacts'] = [
        {'field': field, **dated(clean(lead.get(column), 240), observed_url)}
        for field, column in [('contact_phone', 'phone'), ('contact_email', 'email')]
        if clean(lead.get(column), 240)
    ]
    persist(cursor, row)
    return business_id


def prepare_owner(cursor, business_id, actor_id, email, revision):
    from core.email_delivery import build_password_setup_link
    import secrets

    profile = read_business(cursor, business_id, lock=True)
    row = load(cursor, business_id, lock=True)
    if (not profile or not row or row['revision'] != revision
            or not _cabinet_saved(row, profile) or row['data'].get('seo_dirty') or row['data'].get('draft_job', {}).get('id')
            or any(source['status'] in ('added', 'queued') for source in row['data'].get('sources', {}).values())):
        raise Conflict('Сначала проверьте и сохраните данные кабинета.')
    cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))', ('initial-setup-owner:' + email,))
    cursor.execute('SELECT id,is_active,password_hash,LOWER(email) AS email FROM users WHERE LOWER(email)=%s FOR UPDATE', (email,))
    owner = cursor.fetchone()
    if owner and owner['is_active'] is False:
        raise Conflict('Аккаунт владельца отключён. Проверьте email.')
    if not row['provisional'] and (not owner or owner['id'] != profile['owner_id']):
        raise Conflict('У компании уже есть владелец. Проверьте его email в админке.')
    if row['provisional'] and profile['owner_id'] != actor_id:
        raise Conflict('Передать черновик может создавший его сотрудник.')
    cabinet_path = '/dashboard/operator?business_id=' + business_id + '&setup=1'
    already_signed_in = bool(owner and str(owner['id']) == str(actor_id))
    owner_access = {'email': email, 'already_signed_in': already_signed_in, 'login_path': cabinet_path}
    password_set = bool(owner and owner['password_hash'])
    if already_signed_in and not row['provisional']:
        return {**owner_access, 'existing_account': password_set}
    if not owner:
        owner_id = str(uuid.uuid4())
        cursor.execute('INSERT INTO users(id,email,is_active,is_verified,created_at) VALUES (%s,%s,TRUE,FALSE,NOW())',
                       (owner_id, email))
    else:
        owner_id = owner['id']
    if row['provisional']:
        cursor.execute("UPDATE businesses SET owner_id=%s,entity_group='client',updated_at=NOW() WHERE id=%s",
                       (owner_id, business_id))
        cursor.execute('UPDATE userservices SET user_id=%s WHERE business_id=%s AND user_id=%s AND source=%s',
                       (owner_id, business_id, actor_id, 'initial_setup'))
        cursor.execute("UPDATE business_company_links SET relation_role='owner' WHERE business_id=%s AND relation_role='operator'", (business_id,))
        cursor.execute('UPDATE initial_business_setups SET provisional=FALSE,revision=revision+1 WHERE business_id=%s',
                       (business_id,))
    row['data']['handoff_owner_id'] = str(owner_id)
    persist(cursor, row)
    if already_signed_in or password_set:
        return {**owner_access, 'existing_account': password_set}
    from services.prepared_cabinet import TOKEN_PREFIX, _digest
    token = TOKEN_PREFIX + secrets.token_urlsafe(32)
    cursor.execute("""INSERT INTO prepared_cabinets (business_id,owner_id,materials,invite_hash,invite_expires_at)
        VALUES (%s,%s,'{}'::jsonb,%s,NOW()+INTERVAL '7 days')
        ON CONFLICT(business_id) DO UPDATE SET invite_hash=EXCLUDED.invite_hash,invite_expires_at=EXCLUDED.invite_expires_at
        WHERE prepared_cabinets.owner_id=EXCLUDED.owner_id RETURNING business_id""", (business_id, owner_id, _digest(token)))
    if not cursor.fetchone():
        raise Conflict('Владелец кабинета изменился. Проверьте его доступ.')
    return {'email': email, 'existing_account': False,
            'invite_url': build_password_setup_link(email, token, private_fragment=True)}
