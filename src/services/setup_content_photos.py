"""Select photos for editable drafts during initial business setup."""
import re

from psycopg2.extras import Json

from database_manager import DatabaseManager
from services.ai_runtime import PHOTO_ANALYSIS_CREDITS, VISION_CAPABILITY, analyze_photo_runtime, is_capability_enabled
from services.media_intelligence import load_business, rank_photo_assets, record_photo_usage, serialize_photo_asset
from services.media_library_scope import PHOTO_PUBLICATION_SQL

JOB_KIND = 'setup_content_photos'
MAX_NEW_PHOTOS = 3
MAX_CREDITS = MAX_NEW_PHOTOS * PHOTO_ANALYSIS_CREDITS
DRAFT_STATUSES = ('draft_generated', 'edited')
LOCATION_WORDS = {'адрес', 'найти', 'дойти', 'доеха', 'вход', 'вывес', 'интер'}
GENERIC_WORDS = {'покры', 'клиен', 'услуг', 'класс', 'ценам', 'прайс', 'студи', 'салон', 'красо',
                 'резул', 'проце', 'текст', 'работ', 'фотог'}
PRIVATE_NAMES = re.compile(r'паспорт|договор|согласие|анкета|диагноз|выписка|patient|passport|документ', re.I)


def _words(text):
    return {word[:5] for word in re.findall(r'[a-zа-я]{4,}', str(text or '').casefold().replace('ё', 'е'))
            if word[:5] not in GENERIC_WORDS}


def _file_name(photo):
    return str((photo['metadata_json'].get('upload') or {}).get('original_name') or '')


def _match(post, photo):
    topic = _words(post['theme'])
    category = photo['category']
    if topic & LOCATION_WORDS:
        return 2 if category == 'entrance' else 1 if 'интер' in topic and category == 'interior' else 0
    analysis = photo['metadata_json'].get('analysis') or {}
    caption = str(analysis.get('caption') or '')
    content = caption + ' ' + ' '.join(str(tag) for tag in photo['service_tags'])
    recognized = _words(content)
    distinctive = topic & {'педик', 'маник', 'кобид', 'лимфо', 'антиц'}
    if distinctive - recognized:
        return 0
    return len(topic & recognized)


def _choices(posts, photos, used):
    used = set(used)
    pairs = []
    for post in posts:
        eligible = [photo for photo in photos if str(photo['id']) not in used
                    and photo['analysis_status'] == 'analyzed' and photo['quality_score'] >= 55
                    and not PRIVATE_NAMES.search(_file_name(photo)) and _match(post, photo)]
        ranked = rank_photo_assets(eligible, goal=post['goal'] or post['theme'], platforms=[])
        if ranked:
            selected = max(ranked, key=lambda item: (_match(post, item), item['rank_score']))
            used.add(str(selected['id']))
            pairs.append((post, selected))
    return pairs


def _to_analyze(posts, photos):
    if not posts:
        return []
    candidates = [photo for photo in photos if photo['analysis_status'] == 'not_analyzed'
                  and (photo['source'] == 'disk_reference' or photo['storage_key'])
                  and not PRIVATE_NAMES.search(_file_name(photo))]
    # Prefer different topics and avoid same-name copies of an image.
    seen_names = set()
    chosen = []
    for post in posts:
        topic = _words(post['theme'])
        if topic & LOCATION_WORDS:
            topic = LOCATION_WORDS
        best = max((photo for photo in candidates if topic & _words(_file_name(photo))
                    and _name_group(photo) not in seen_names),
                   key=lambda photo: len(topic & _words(_file_name(photo))), default=None)
        if best:
            chosen.append(best)
            seen_names.add(_name_group(best))
            if len(chosen) == MAX_NEW_PHOTOS:
                return chosen
    for photo in candidates:
        group = _name_group(photo)
        if group not in seen_names:
            chosen.append(photo)
            seen_names.add(group)
            if len(chosen) == MAX_NEW_PHOTOS:
                break
    return chosen


def _name_group(photo):
    name = _file_name(photo).rsplit('.', 1)[0]
    name = re.sub(r'\s*\(\d+\)$', '', name.casefold().strip())
    return name or str(photo['id'])


def _posts(cursor, business_id, plan_id, *, lock=False):
    cursor.execute("""
        SELECT i.id, i.theme, i.goal
        FROM contentplanitems i
        WHERE i.business_id=%s AND i.plan_id=%s AND i.status=ANY(%s)
          AND NULLIF(BTRIM(i.draft_text),'') IS NOT NULL
          AND COALESCE(i.metadata_json->>'selected_photo_asset_id','')=''
          AND NOT EXISTS (SELECT 1 FROM photo_asset_usage_events u
              WHERE u.business_id=i.business_id AND u.target_id=i.id AND u.usage_type='publication')
          AND NOT EXISTS (SELECT 1 FROM social_posts p
              WHERE p.business_id=i.business_id AND p.content_plan_item_id=i.id
                AND (p.approval_id IS NOT NULL OR p.status IN ('approved','scheduled','publishing','published')))
        ORDER BY i.scheduled_for, i.id LIMIT 40
        """ + (' FOR UPDATE OF i SKIP LOCKED' if lock else ''), (business_id, plan_id, list(DRAFT_STATUSES)))
    return list(cursor.fetchall())


def _assets(cursor, business_id):
    cursor.execute(f"""SELECT * FROM photo_assets WHERE business_id=%s
        AND analysis_status IN ('not_analyzed','analyzed')
        AND metadata_json->>'disk_import_available' IS DISTINCT FROM 'false'
        AND {PHOTO_PUBLICATION_SQL}
        ORDER BY last_analyzed_at DESC NULLS LAST, created_at DESC, id LIMIT 1200""", (business_id,))
    return [serialize_photo_asset(cursor, dict(row)) for row in cursor.fetchall()]


def _lock_candidate(cursor, business_id, photo, status):
    cursor.execute(f"""SELECT 1 FROM photo_assets WHERE id=%s AND business_id=%s
        AND asset_version=%s AND analysis_status=%s
        AND metadata_json->>'disk_import_available' IS DISTINCT FROM 'false'
        AND {PHOTO_PUBLICATION_SQL}
        FOR UPDATE""", (photo['id'], business_id, photo['asset_version'], status))
    return bool(cursor.fetchone())


def _used(cursor, business_id, plan_id):
    cursor.execute("""SELECT DISTINCT u.photo_asset_id FROM photo_asset_usage_events u
        JOIN contentplanitems i ON i.id=u.target_id AND i.business_id=u.business_id
        WHERE u.usage_type='publication' AND i.business_id=%s AND i.plan_id=%s""", (business_id, plan_id))
    return {str(row['photo_asset_id']) for row in cursor.fetchall()}


def state(cursor, business_id, plan, *, can_prepare):
    if not plan:
        return None
    cursor.execute("""SELECT status,result_json FROM operator_async_jobs
        WHERE business_id=%s AND kind=%s AND payload_json->>'plan_id'=%s
        ORDER BY created_at DESC,id DESC LIMIT 1""", (business_id, JOB_KIND, plan['id']))
    row = cursor.fetchone() or {}
    return {'status': row.get('status'), 'result': row.get('result_json') or {}, 'max_credits': MAX_CREDITS,
            'max_photos': MAX_NEW_PHOTOS, 'can_prepare': not row and can_prepare and not plan['closed']
            and plan['reviewed'] and bool(_posts(cursor, business_id, plan['id']))
            and is_capability_enabled(cursor, business_id, VISION_CAPABILITY)}


def process(job):
    from services.initial_business_setup import read_business
    from services.setup_content_journey import _plan, lock
    from subscription_manager import get_subscription_access

    business_id = str(job['business_id'])
    user_id = str(job['user_id'])
    plan_id = job['payload_json']['plan_id']
    result = {'checked': 0, 'attached': 0, 'charged_credits': 0, 'failed': 0}
    with DatabaseManager() as db:
        conn = db.conn
        cursor = conn.cursor()
        business = read_business(cursor, business_id)
        plan = _plan(cursor, business_id) if business and str(business['owner_id']) == user_id else None
        if (not plan or plan['id'] != plan_id or plan['version'] != job['payload_json']['version']
                or plan['closed'] or not plan['reviewed']
                or 'maps.news' not in (get_subscription_access(business_id).get('capabilities') or [])):
            return {'status': 'cancelled', **result}
        posts = _posts(cursor, business_id, plan_id)
        if not posts:
            return result
        photos = _assets(cursor, business_id)
        existing = {post['id'] for post, _ in _choices(posts, photos, _used(cursor, business_id, plan_id))}
        candidates = _to_analyze([post for post in posts if post['id'] not in existing], photos)
        context = load_business(cursor, business_id)
        conn.commit()
        for photo in candidates:
            if not _lock_candidate(cursor, business_id, photo, 'not_analyzed'):
                conn.commit()
                continue
            analysis = analyze_photo_runtime(cursor, business_id=business_id, user_id=user_id,
                asset_id=str(photo['id']), context={'business_type': context.get('business_type') or context.get('industry') or context.get('name')})
            conn.commit()
            if analysis['success']:
                result['checked'] += 1
                result['charged_credits'] += analysis.get('charged_credits', 0)
            else:
                result['failed'] += 1
                reason = analysis.get('error_code') or analysis['status']
                if reason in ('insufficient_credits', 'vision_disabled', 'deepseek_photo_budget_exceeded',
                              'deepseek_payment_required', 'deepseek_photo_unavailable'):
                    result['reason'] = reason
                    break
        lock(cursor, business_id)
        plan = _plan(cursor, business_id)
        business = read_business(cursor, business_id, lock=True)
        if (not plan or plan['id'] != plan_id or plan['version'] != job['payload_json']['version']
                or plan['closed'] or not business or str(business['owner_id']) != user_id):
            return {'status': 'cancelled', **result}
        posts = _posts(cursor, business_id, plan_id, lock=True)
        for post, photo in _choices(posts, _assets(cursor, business_id), _used(cursor, business_id, plan_id)):
            photo_id = str(photo['id'])
            if not _lock_candidate(cursor, business_id, photo, 'analyzed'):
                continue
            record_photo_usage(cursor, business_id=business_id, photo_asset_id=photo_id,
                usage_type='publication', target_id=str(post['id']), metadata={'source': 'automatic_media_planner'})
            cursor.execute("""UPDATE contentplanitems SET metadata_json=COALESCE(metadata_json,'{}'::jsonb)||%s,
                updated_at=NOW() WHERE id=%s AND business_id=%s""",
                (Json({'selected_photo_asset_id': photo_id}), post['id'], business_id))
            result['attached'] += 1
        conn.commit()
    return result
