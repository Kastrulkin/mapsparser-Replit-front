"""Import reviews for an approved setup source through the existing review store."""
import logging

from services import initial_setup_registry_sources, map_card_initial_audit
from services.yandex_review_delta_sync import apply_yandex_review_delta, normalize_native_review

KIND = 'initial_setup_reviews'
MAX_REVIEWS = 5000
logger = logging.getLogger(__name__)


def supports(source):
    return (
        source.get('provider') in ('yandex', '2gis', 'google')
        and source.get('kind') == 'map'
        and not source.get('competitor')
        and source.get('status') == 'ready'
        and bool(initial_setup_registry_sources.card_id(source['provider'], source.get('url') or ''))
    )


def queue(cursor, row, actor_id, key, *, retry=False):
    from services import initial_business_setup as setup
    from services.operator_async_jobs import create_operator_async_job

    sources = row['data'].get('sources', {})
    item = sources.get(key) or {} if isinstance(key, str) else {}
    if not supports(item):
        if retry:
            raise ValueError('Сначала прочитайте карточку компании на карте.')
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
    job = create_operator_async_job(cursor, user_id=actor_id, action_id=None, business_id=row['business_id'],
        kind=KIND, payload={'source_key': key, **({'network_import': True} if row['data'].get('network_import') else {})},
        idempotency_key=setup.setup_job_key(row, 'initial-setup-reviews', key, attempt),
        stage='Ожидает загрузки отзывов', max_attempts=1)
    tracker.update(id=job['id'], attempt=attempt)


def snapshot_reviews(raw):
    import json
    reviews = raw.get('reviews') or raw.get('reviews_json') or []
    if isinstance(reviews, str):
        try:
            reviews = json.loads(reviews)
        except ValueError:
            return []
    return _public_review_rows(reviews) if isinstance(reviews, list) else []


def save_rows(cursor, business_id, provider, reviews):
    # The incremental upsert already preserves existing owner replies.
    source = {'yandex': 'yandex_maps', '2gis': '2gis', 'google': 'google_maps'}[provider]
    return apply_yandex_review_delta(cursor, business_id=business_id, reviews=reviews, source=source)


def _public_review_rows(rows):
    from core.review_response_utils import extract_review_response_text
    return [
        {'reviewId': review.get('reviewId') or review.get('review_id') or review.get('external_review_id') or review.get('id'),
         'text': review.get('text') or review.get('reviewText') or review.get('comment'),
         'rating': review.get('rating') or review.get('score'),
         'author': review.get('authorName') or review.get('author') or review.get('author_name'),
         'authorProfileUrl': review.get('authorProfileUrl') or review.get('author_profile_url'),
         'date': review.get('date') or review.get('published_at'),
         'businessComment': extract_review_response_text(review) or review.get('responseFromOwnerText'),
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
    reported = (item.get('metrics') or {}).get('reviews')
    raw_total = ''.join(str(reported if reported is not None else '').split())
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
    if needs_reviews() and item.get('provider','yandex') == 'yandex':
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
        prior = setup._completed_apify_run(cursor, job, key) if item['provider'] == 'yandex' else None
        registry_rows = initial_setup_registry_sources.reviews(cursor, business_id, item)
        registry_rows = list(registry_rows) + snapshot_reviews(setup.snapshot(cursor, business_id, item) or {})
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
        if items:
            written = save_rows(cursor, business_id, current['provider'], items)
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
