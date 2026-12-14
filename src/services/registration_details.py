"""Continue an owner-confirmed registration check in the existing setup queue."""
import logging

from psycopg2.extras import Json

from services import initial_setup_reviews, initial_setup_sources, registration_map_onboarding
from services.registration_business_lookup import _map_identity
from services.yandex_review_delta_sync import apply_yandex_review_delta, normalize_native_review

logger = logging.getLogger(__name__)
MAX_PASSES = 3


def current_card(cursor, row, user_id, key, registration_id, *, lock=False):
    data = row.get('data', {})
    source = data.get('sources', {}).get(key, {})
    if (not registration_id or row.get('provisional') or not data.get('branch_workspace_pilot')
            or not data.get('registration_details_enabled') or data.get('registration_check_id') != registration_id
            or not initial_setup_reviews.supports(source)):
        return None
    check = registration_map_onboarding._job(cursor, row['business_id'], user_id)
    if (not check or str(check['id']) != registration_id or check['status'] not in ('completed', 'done')
            or _map_identity(source['url']) != _map_identity(check['url'])):
        return None
    cursor.execute('SELECT 1 FROM users WHERE id=%s AND is_verified IS TRUE', (user_id,))
    if not cursor.fetchone():
        return None
    return registration_map_onboarding.registration_card(cursor, check, lock=lock)


def _save(cursor, row, card, details, products=None):
    metadata = {**card['metadata'], 'registration_details': details}
    cursor.execute("""UPDATE cards SET overview=%s, products=COALESCE(%s,products)
                      WHERE id=%s AND business_id=%s""",
                   (Json(metadata), Json(products) if products else None, card['id'], row['business_id']))


def schedule(cursor, row, user_id, key):
    """Idempotent for both freshly adopted cards and existing overview-only checks."""
    registration_id = row['data'].get('registration_check_id')
    card = current_card(cursor, row, user_id, key, registration_id, lock=True)
    if not card or card['metadata'].get('registration_details'):
        return
    job_id = initial_setup_reviews.queue(cursor, row, user_id, key, registration_id=registration_id)
    if job_id:
        _save(cursor, row, card, {'status': 'running', 'job_id': job_id, 'review_texts': 0})
    return job_id


def _read(url, mode):
    import worker

    profile = worker._build_human_browser_profile()
    options = {key: profile[key] for key in ('user_agent', 'viewport', 'launch_args', 'init_scripts')}
    result = worker._parse_yandex_card_with_playwright_fallback(
        url, parse_mode=mode, keep_open_on_captcha=False, force_subprocess=True, timeout_sec=210,
        cookies=worker.get_yandex_cookies(), headless=True, locale='ru-RU', timezone_id='Europe/Moscow',
        block_service_workers=True, **options,
    )
    if not isinstance(result, dict) or result.get('error') or result.get('captcha_required'):
        return {}
    # The native reader filters review responses by businessId. Reject conflicting
    # identifiers or a redirect to another listing even if the title looks right.
    expected = _map_identity(url)
    for field in ('source_external_id', 'businessId', 'org_id'):
        if result.get(field) and str(result[field]) != expected[0]:
            return {}
    for field in ('url', 'source_url'):
        if result.get(field) and _map_identity(result[field]) != expected:
            return {}
    return result


def _total(card):
    if card['metadata'].get('reviews_count_verified') or card['reviews_count']:
        return card['reviews_count']
    return None


def collect(item, card):
    # Use separate native modes. The mixed overview reader can stop on page one.
    # Save the first result before the slower second read. No open DB transaction.
    tracker = item['reviews_job']
    reviews_done = _total(card) == 0 or (item.get('review_import') or {}).get('status') == 'ready'
    need_catalog = not item.get('catalog')
    need_reviews = not reviews_done and len(tracker.get('review_ids', [])) < initial_setup_reviews.MAX_REVIEWS
    if need_catalog and (not need_reviews or tracker.get('review_passes', 0) > tracker.get('catalog_passes', 0)):
        mode = 'registration_catalog'
    elif need_reviews:
        mode = 'registration_reviews'
    else:
        return '', {}
    try:
        return mode, _read(_map_identity(item['url'])[1], mode)
    except Exception:
        logger.exception('Unable to read registration listing in %s mode', mode)
        return mode, {}


def _catalog(cursor, profile, row, item, products):
    from services import initial_business_setup
    rows = initial_setup_sources.catalog_rows({'products': products}, item['url'], limit=500)
    if not rows:
        return
    for entry in rows:
        entry['listing_name'] = item.get('name')
    item['catalog'] = rows
    data = row['data']
    if (not data.get('saved') and not data.get('services') and not data.get('seo_dirty')
            and not data.get('draft_job', {}).get('id')):
        draft_profile = {**profile, **initial_business_setup._profile_fill_values(row, profile)}
        initial_business_setup.prepare_seo(cursor, row, draft_profile, live_wordstat=False)
    return products


def store(cursor, profile, row, key, card, capture):
    from services.initial_setup_network import delay_job

    data = row['data']
    item = data['sources'][key]
    tracker = item['reviews_job']
    tracker.pop('id')
    mode, raw = capture
    products = None
    if mode == 'registration_reviews':
        tracker['review_passes'] = tracker.get('review_passes', 0) + 1
        seen = set(tracker.get('review_ids', []))
        fresh = {}
        for review in raw.get('reviews') or []:
            if len(seen) >= initial_setup_reviews.MAX_REVIEWS:
                break
            parsed = normalize_native_review(review) if isinstance(review, dict) else None
            if parsed and parsed['external_review_id'] not in seen:
                seen.add(parsed['external_review_id'])
                fresh[parsed['external_review_id']] = review
        if fresh:
            apply_yandex_review_delta(cursor, business_id=row['business_id'], reviews=list(fresh.values()))
        tracker['review_ids'] = sorted(seen)
    if mode == 'registration_catalog':
        if str(raw.get('org_id')) != _map_identity(item['url'])[0]:
            raw = {}
        tracker['catalog_passes'] = tracker.get('catalog_passes', 0) + 1
        products = _catalog(cursor, profile, row, item, registration_map_onboarding.service_items(raw.get('products')))

    count = len(tracker.get('review_ids', []))
    total = _total(card)
    complete = count >= total if total is not None else bool(count)
    item['review_import'] = {
        'status': 'ready' if complete else 'partial' if count else 'unavailable',
        'total': total, 'count': count, 'note': '',
    }
    details = {'status': 'ready' if complete and item.get('catalog') else 'partial', 'review_texts': count}
    reviews_left = (not complete and count < initial_setup_reviews.MAX_REVIEWS
                    and tracker.get('review_passes', 0) < MAX_PASSES)
    catalog_left = not item.get('catalog') and tracker.get('catalog_passes', 0) < MAX_PASSES
    if reviews_left or catalog_left:
        job_id = initial_setup_reviews.queue(cursor, row, profile['owner_id'], key,
            registration_id=data['registration_check_id'], retry=True)
        if job_id:
            details.update(status='running', job_id=job_id)
            if not (catalog_left and not tracker.get('catalog_passes')):
                delay_job(cursor, job_id, 60 * max(tracker.get('review_passes', 0), tracker.get('catalog_passes', 0)))
    _save(cursor, row, card, details, products)
    return {'state': details['status'], 'reviews': count, 'services': len(item.get('catalog', []))}
