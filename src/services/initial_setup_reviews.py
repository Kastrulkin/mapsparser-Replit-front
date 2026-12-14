"""Import reviews for an approved setup source through the existing review store."""
import logging

from services import initial_setup_registry_sources, map_card_initial_audit
from services.yandex_review_delta_sync import apply_yandex_review_delta, normalize_native_review

KIND = 'initial_setup_reviews'
MAX_REVIEWS = 200
logger = logging.getLogger(__name__)


def supports(source):
    return (
        source.get('provider') == 'yandex'
        and source.get('kind') == 'map'
        and not source.get('competitor')
        and source.get('status') == 'ready'
        and bool(map_card_initial_audit.public_url('yandex', source.get('url') or ''))
    )


def queue(cursor, row, actor_id, key, *, retry=False, registration_id=None):
    from services import initial_business_setup as setup
    from services.operator_async_jobs import create_operator_async_job

    sources = row['data'].get('sources', {})
    item = sources.get(key) or {} if isinstance(key, str) else {}
    if not supports(item):
        if retry:
            raise ValueError('Сначала прочитайте карточку компании на Яндекс Картах.')
        return
    tracker = item.setdefault('reviews_job', {})
    if tracker.get('id'):
        cursor.execute('SELECT status FROM operator_async_jobs WHERE id=%s AND business_id=%s',
                       (tracker['id'], row['business_id']))
        old = cursor.fetchone()
        if old and old['status'] in ('queued', 'running'):
            return
    if not retry and (tracker or item.get('review_import')):
        return
    attempt = int(tracker.get('attempt') or 0) + 1
    payload = {'source_key': key}
    if row['data'].get('network_import'):
        payload['network_import'] = True
    if registration_id:
        payload['registration_check_id'] = registration_id
    job = create_operator_async_job(cursor, user_id=actor_id, action_id=None, business_id=row['business_id'],
        kind=KIND, payload=payload,
        idempotency_key=setup.setup_job_key(row, 'initial-setup-reviews', key, attempt),
        stage='Загрузка отзывов и услуг' if registration_id else 'Ожидает загрузки отзывов', max_attempts=1)
    tracker.update(id=job['id'], attempt=attempt)
    return job['id']


def _public_review_rows(rows):
    return [
        {'reviewId': review.get('reviewId') or review.get('external_review_id') or review.get('id'),
         'text': review.get('text') or review.get('reviewText') or review.get('comment'),
         'rating': review.get('rating') or review.get('score'),
         'author': review.get('authorName') or review.get('author') or review.get('author_name'),
         'authorProfileUrl': review.get('authorProfileUrl') or review.get('author_profile_url'),
         'date': review.get('date') or review.get('published_at'),
         'businessComment': review.get('businessComment') or review.get('business_comment') or review.get('response_text'),
         'response_date': review.get('response_date') or review.get('businessCommentDate') or review.get('response_at')}
        for review in rows[:MAX_REVIEWS] if isinstance(review, dict)
    ]


def _cached_reviews(item, prior):
    if not prior:
        return []
    captured = map_card_initial_audit.read_completed_apify_card(item, prior['run_id'])
    raw = map_card_initial_audit.record(captured.get('raw_payload_json'))
    reviews = raw.get('reviews') or captured.get('reviews_json')
    return _public_review_rows(reviews) if isinstance(reviews, list) else []


def _native_reviews(item):
    from worker import _parse_yandex_card_with_playwright_fallback

    url = item['url']
    result = _parse_yandex_card_with_playwright_fallback(
        url, keep_open_on_captcha=False, force_subprocess=True, timeout_sec=65,
        headless=True, parse_mode='reviews_full',
    )
    if not isinstance(result, dict) or result.get('error') or result.get('captcha_required'):
        reason = 'Яндекс временно ограничил загрузку отзывов.' if (
            isinstance(result, dict) and result.get('error') == 'yandex_rate_limited'
        ) else 'Площадка не отдала тексты отзывов.'
        return [], reason
    expected = map_card_initial_audit.entity_key('yandex', url)
    parsed_id = result.get('source_external_id') or result.get('businessId') or result.get('org_id')
    reported_url = map_card_initial_audit.public_url('yandex', result.get('url') or result.get('source_url') or '')
    if (parsed_id and str(parsed_id) != expected or reported_url
            and map_card_initial_audit.entity_key('yandex', reported_url) != expected):
        return [], 'Парсер не подтвердил нужную карточку.'
    items = result.get('reviews')
    return [r for r in items[:MAX_REVIEWS] if isinstance(r, dict)] if isinstance(items, list) else [], ''


def read_reviews(item, prior, registry_rows=()):
    raw_total = str((item.get('metrics') or {}).get('reviews') or '').replace(' ', '')
    total = int(raw_total) if raw_total.isdecimal() and len(raw_total) <= 7 else None
    valid = {}
    for review in _public_review_rows(registry_rows):
        if parsed := normalize_native_review(review):
            valid[parsed['external_review_id']] = review

    def needs_reviews():
        return len(valid) < min(total, MAX_REVIEWS) if total is not None else not valid

    if prior and needs_reviews():
        try:
            cached = _cached_reviews(item, prior)
        except Exception as error:
            logger.info('Saved setup reviews were unavailable (%s)', type(error).__name__)
            cached = []
        for review in cached:
            if parsed := normalize_native_review(review):
                valid[parsed['external_review_id']] = review
    note = ''
    if needs_reviews():
        try:
            reviews, note = _native_reviews(item)
        except Exception as error:
            logger.info('Native setup review reader stopped (%s)', type(error).__name__)
            reviews, note = [], 'Не удалось загрузить отзывы.'
        for review in reviews:
            if parsed := normalize_native_review(review):
                valid[parsed['external_review_id']] = review
    rows = list(valid.values())[:MAX_REVIEWS]
    if rows:
        status = 'partial' if total is not None and len(rows) < total else 'ready'
    elif total == 0 and not note:
        status = 'ready'
    else:
        status = 'unavailable'
    return rows, {'status': status, 'total': total, 'count': len(rows), 'note': note}


def process(job):
    from database_manager import DatabaseManager
    from services import initial_business_setup as setup
    from services.business_permissions import load_actor, require_permission

    business_id, user_id = job['business_id'], job['user_id']
    key = job['payload_json']['source_key']
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not setup.runtime_allowed(cursor, business_id):
            return {'state': 'obsolete'}
        require_permission(cursor, business_id, load_actor(cursor, user_id), 'business.settings.write')
        row = setup.load(cursor, business_id)
        item = row.get('data', {}).get('sources', {}).get(key) or {}
        if not supports(item) or item.get('reviews_job', {}).get('id') != str(job['id']):
            return {'state': 'obsolete'}
        registration_id = job['payload_json'].get('registration_check_id')
        if registration_id:
            from services import registration_details
            card = registration_details.current_card(cursor, row, user_id, key, registration_id)
            if not card:
                return {'state': 'obsolete'}
            db.conn.rollback()
            capture = registration_details.collect(item, card)
        else:
            prior = setup._completed_apify_run(cursor, job, key)
            registry_rows = initial_setup_registry_sources.reviews(cursor, business_id, item)
            db.conn.rollback()
            items, result = read_reviews(item, prior, registry_rows)
        profile = setup.read_business(cursor, business_id, lock=True)
        row = setup.load(cursor, business_id, lock=True)
        current = row.get('data', {}).get('sources', {}).get(key) or {}
        require_permission(cursor, business_id, load_actor(cursor, user_id), 'business.settings.write')
        cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",
                       (job['id'], job['lease_token']))
        if (not cursor.fetchone() or not profile or not supports(current)
                or current.get('reviews_job', {}).get('id') != str(job['id'])
                or current['url'] != item['url'] or not setup.runtime_allowed(cursor, business_id)):
            return {'state': 'obsolete'}
        if registration_id:
            card = registration_details.current_card(cursor, row, user_id, key, registration_id, lock=True)
            if not card:
                return {'state': 'obsolete'}
            outcome = registration_details.store(cursor, profile, row, key, card, capture)
            setup.persist(cursor, row)
            db.conn.commit()
            return outcome
        if items:
            written = apply_yandex_review_delta(cursor, business_id=business_id, reviews=items)
            result['count'] = written['upserted']
        current['reviews_job'].pop('id')
        current['review_import'] = result
        if (row['data'].get('network_import') and result['status'] in ('partial', 'unavailable')
                and result.get('note', '').startswith('Яндекс временно ограничил')
                and int(current['reviews_job'].get('attempt') or 0) < 3):
            from services.initial_setup_network import delay_job
            queue(cursor, row, user_id, key, retry=True)
            delay_job(cursor, current['reviews_job'].get('id'),
                      300 if current['reviews_job']['attempt'] == 2 else 900)
        setup.persist(cursor, row)
        db.conn.commit()
        return {'state': result['status'], 'reviews': result['count']}
    finally:
        db.rollback_and_close()
