"""Follow-up in setup chat, using the content calendar and the existing automation queue."""
import uuid
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from psycopg2.extras import Json

from services import business_knowledge, setup_content_photos
from services import initial_business_setup as setup
from services.agent_version_store import insert_version
from services.business_input_settings import resolve
from services.operator_async_jobs import create_operator_async_job
from subscription_manager import get_subscription_access


EXECUTOR = 'monthly_content_drafts_v1'
LABEL = 'Следующий контент-план'
MAP_CHANNELS = {'yandex': 'yandex_maps', 'google': 'google_business', '2gis': 'two_gis'}
SOCIAL_CHANNELS = {
    'telegram': 'telegram', 'telegram_bot': 'telegram', 'vk': 'vk', 'vk_group': 'vk',
    'vk_business': 'vk', 'max_bot': 'max', 'instagram': 'instagram', 'facebook': 'facebook',
}
APPROVED_POSTS = ('approved', 'scheduled', 'publishing', 'published')


def lock(cursor, business_id):
    cursor.execute('SELECT pg_advisory_xact_lock(hashtext(%s))', ('setup-content:' + business_id,))


def _monthly(cursor, business_id):
    cursor.execute("""SELECT id,status,metadata_json FROM agent_blueprints
        WHERE business_id=%s AND metadata_json->>'native_executor'=%s AND status<>'archived'
        ORDER BY created_at,id LIMIT 1""", (business_id, EXECUTOR))
    return cursor.fetchone() or {}


def _plan(cursor, business_id, *, lock_items=False):
    cursor.execute("""SELECT id, title, COALESCE(period_end,period_start) period_end, generated_plan_json->'meta' meta
        FROM contentplans WHERE business_id=%s AND plan_status<>'archived'
          AND COALESCE(scope_type,'single_business')<>'network_parent'
        ORDER BY period_start DESC,created_at DESC,id LIMIT 1""", (business_id,))
    plan = cursor.fetchone()
    if not plan:
        return None
    cursor.execute("""SELECT i.id,i.theme,i.goal,i.scheduled_for,i.draft_text,i.updated_at::text version,i.status,
        COALESCE(i.metadata_json->>'selected_photo_asset_id','') selected_photo_asset_id,
        i.metadata_json->'selected_channels' selected_channels,
        COALESCE(NULLIF(BTRIM(i.draft_text),''),'')<>'' OR i.status IN ('approved','published') OR EXISTS (
            SELECT 1 FROM social_posts p WHERE p.business_id=i.business_id AND p.content_plan_item_id=i.id
              AND COALESCE(NULLIF(BTRIM(p.platform_text),''),NULLIF(BTRIM(p.base_text),'')) IS NOT NULL
        ) has_text,
        (i.status='published' OR (
            EXISTS (SELECT 1 FROM social_posts p WHERE p.business_id=i.business_id AND p.content_plan_item_id=i.id
                AND p.status='published')
            AND NOT EXISTS (SELECT 1 FROM social_posts p WHERE p.business_id=i.business_id AND p.content_plan_item_id=i.id
                AND p.status NOT IN ('published','cancelled','skipped','archived'))
        )) finished,
        (i.status IN ('approved','published') OR EXISTS (SELECT 1 FROM social_posts p WHERE p.business_id=i.business_id AND p.content_plan_item_id=i.id
              AND p.status=ANY(%s)))
          AND NOT EXISTS (SELECT 1 FROM social_posts p WHERE p.business_id=i.business_id AND p.content_plan_item_id=i.id
              AND p.status<>ALL(%s) AND p.status NOT IN ('cancelled','skipped','archived')) approved
        FROM contentplanitems i WHERE i.plan_id=%s AND i.business_id=%s AND i.status<>'skipped'
        ORDER BY i.scheduled_for,i.id""" + (' FOR UPDATE OF i' if lock_items else ''),
        (list(APPROVED_POSTS), list(APPROVED_POSTS), plan['id'], business_id))
    items = cursor.fetchall()
    version = setup.fingerprint([(str(item['id']), item['theme'], item['goal'], str(item['scheduled_for'])) for item in items])
    review = (plan['meta'] or {}).get('initial_setup_review') or {}
    return {'id': str(plan['id']), 'title': plan['title'], 'period_end': plan['period_end'].isoformat(),
            'version': version, 'topics': [item['theme'] for item in items],
            'channels': sorted({channel for item in items for channel in (item.get('selected_channels') or [])}),
            'reviewed': review.get('approved_version') == version and bool(items),
            'closed': bool(review.get('closed_at')),
            'finished': bool(review.get('closed_at')) or (bool(items) and all(item['finished'] for item in items)),
            'items': [{**dict(item), 'id': str(item['id']), 'scheduled_for': str(item['scheduled_for'])} for item in items],
            'needs_text': sum(not item['has_text'] for item in items),
            'needs_post_review': sum(not item['approved'] for item in items)}


def _recorded_channels(cursor, business_id):
    cursor.execute("""SELECT DISTINCT source FROM externalbusinessaccounts
        WHERE business_id=%s AND is_active IS TRUE AND NULLIF(BTRIM(external_id),'') IS NOT NULL
          AND COALESCE(last_error,'')=''""", (business_id,))
    sources = {item['source'] for item in cursor.fetchall()}
    cursor.execute("SELECT to_jsonb(b)->>'telegram_chat_id' AS telegram_chat FROM businesses b WHERE id=%s",
                   (business_id,))
    if (cursor.fetchone() or {}).get('telegram_chat'):
        sources.add('telegram')
    return sources


def _job(cursor, business_id):
    cursor.execute("""SELECT id,status FROM operator_async_jobs
        WHERE business_id=%s AND kind='content_plan_generate' AND payload_json->>'setup_content'='true'
        ORDER BY created_at DESC,id DESC LIMIT 1""", (business_id,))
    row = cursor.fetchone()
    return {'id': str(row['id']), 'status': row['status']} if row else None


def state(cursor, row, profile, actor, can_edit):
    business_id = str(row['business_id'])
    plan = _plan(cursor, business_id)
    prefs = row['data'].get('content_journey') or {}
    record = _monthly(cursor, business_id)
    config = (record.get('metadata_json') or {}).get('monthly_content') or {}
    sources = _recorded_channels(cursor, business_id)
    socials = sorted({SOCIAL_CHANNELS[source] for source in sources if source in SOCIAL_CHANNELS})
    saved_maps = {source.get('provider') for source in row['data'].get('sources', {}).values()
                  if source.get('kind') == 'map' and not source.get('competitor') and source.get('status') == 'ready'}
    map_channels = {MAP_CHANNELS[key] for key in saved_maps if key in MAP_CHANNELS}
    if 'google_business' in sources:
        saved_maps.discard('google')
        map_channels.add('google_business')
    cursor.execute("""SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE analysis_status='analyzed') AS analyzed
        FROM photo_assets WHERE business_id=%s AND metadata_json->>'disk_import_available' IS DISTINCT FROM 'false'""",
                   (business_id,))
    photos = cursor.fetchone()
    job = _job(cursor, business_id)
    facts = business_knowledge.planning_facts(cursor, business_id, actor['user_id'])
    can_edit_facts = (can_edit and business_knowledge.installed(cursor)
                      and business_knowledge.access(cursor, 'business', business_id, actor)['can_edit'])
    facts_version = setup.fingerprint([(fact['id'], fact['version']) for fact in facts])
    opportunities = dict(row['data'].get('opportunities') or {})
    if opportunities.get('job_id') and opportunities.get('status') == 'queued':
        cursor.execute("SELECT status FROM operator_async_jobs WHERE id=%s AND business_id=%s",
                       (opportunities['job_id'],business_id))
        job_state = (cursor.fetchone() or {}).get('status')
        if job_state in ('failed','cancelled','completed') or not job_state:
            opportunities['status'] = 'failed'
    cursor.execute("""SELECT DISTINCT ON (payload_json->>'item_id') id,status,payload_json->>'item_id' item_id,
          result_json->'generation'->>'status' AS outcome,
          result_json->'generation'->'brief'->'questions' AS questions
        FROM operator_async_jobs WHERE business_id=%s AND kind='content_draft_generate'
          AND payload_json->>'setup_content'='true'
        ORDER BY payload_json->>'item_id',created_at DESC,id DESC""", (business_id,))
    drafts = {item['item_id']: {
        'id': str(item['id']),
        'status': item['outcome'] if item['status'] == 'completed' and item['outcome'] else item['status'],
        'questions': [setup.clean(question, 240) for question in (item['questions'] or [])[:3]],
    } for item in cursor.fetchall()}
    if plan:
        for item in plan['items']:
            item['draft_job'] = drafts.get(item['id'])
    zone = resolve(cursor, business_id).get('timezone')
    owner = str(profile['owner_id']) == str(actor['user_id']) and not row['provisional']
    capabilities = get_subscription_access(business_id).get('capabilities') or []
    can_plan = 'maps.news' in capabilities
    active = record.get('status') == 'active' and config.get('owner_id') == str(profile['owner_id'])
    if opportunities.get('status') in ('queued','running'):
        step = 'opportunities'
    elif saved_maps and not prefs.get('maps_done') and not plan:
        step = 'maps'
    elif job and job['status'] in ('queued', 'running'):
        step = 'generating'
    elif not plan and prefs.get('confirmed_facts') != facts_version:
        step = 'facts'
    elif not plan:
        step = 'plan'
    elif not plan['reviewed'] and not photos['analyzed'] and not prefs.get('photos_skipped') and not config:
        step = 'photos'
    elif not plan['reviewed']:
        step = 'review'
    elif not plan['closed'] and plan['needs_post_review'] and prefs.get('texts_deferred') != plan['id']:
        step = 'texts'
    elif not active and not socials and not prefs.get('socials_deferred'):
        step = 'socials'
    else:
        step = 'monthly'
    draft_photos = setup_content_photos.state(cursor, business_id, plan, can_prepare=(
        owner and can_edit and can_plan and photos['total'] > 0
        and not any(draft['status'] in ('queued', 'running') for draft in drafts.values())
    ))
    return {'step': step, 'plan': plan, 'photos': photos, 'draft_photos': draft_photos,
            'fact_count': len(facts), 'can_edit_facts': can_edit_facts, 'job': job,
            'facts': facts, 'facts_version': facts_version,
            'opportunities': {key:value for key,value in opportunities.items() if key not in {'job_id','provider_started'}},
            'working': any(draft['status'] in ('queued','running') for draft in drafts.values()),
            'socials': socials, 'map_channels': sorted(map_channels), 'viewer_is_owner': owner,
            'can_edit': can_edit, 'can_plan': can_plan, 'timezone': zone,
            'monthly': {'active': active, 'id': str(record.get('id') or ''),
                        'can_enable': owner and 'automation' in capabilities, 'can_pause': owner and active}}


def preparation_channels(row, current):
    channels = current['map_channels'] + current['socials']
    if not channels:
        channels = [SOCIAL_CHANNELS[source['provider']] for source in row['data'].get('sources', {}).values()
                    if source.get('provider') in ('vk', 'telegram') and source.get('status') == 'ready'
                    and not source.get('competitor')]
    return sorted(set(channels)) or ['yandex_maps']


def _enqueue(cursor, business_id, owner_id, channels, *, blueprint_id=None, predecessor_id=None, start=None):
    key = f'setup-content:{business_id}:{predecessor_id or "first"}'
    return create_operator_async_job(cursor, user_id=owner_id, action_id=None, business_id=business_id,
        kind='content_plan_generate', idempotency_key=key, stage='Подбираем темы для контент-плана',
        payload={'setup_content': True, 'period_days': 30, 'scope_type': 'single_business',
                 'density': 'standard', 'content_mix': {'channels': channels}, 'blueprint_id': blueprint_id,
                 'period_start': start.isoformat() if start else None})


def _enqueue_draft(cursor,business_id,owner_id,plan_id,item):
    key = 'setup-draft:' + item['id'] + ':' + setup.fingerprint(item['version'])
    job = create_operator_async_job(cursor, user_id=owner_id, action_id=None, business_id=business_id,
        kind='content_draft_generate', idempotency_key=key, stage='Готовим черновик поста',
        payload={'setup_content':True,'plan_id':plan_id,'item_id':item['id'],'version':item['version'],'language':'ru'})
    cursor.execute("""UPDATE operator_async_jobs SET status='queued',attempt_count=0,error_text=NULL,
        next_attempt_at=NOW(),updated_at=NOW() WHERE id=%s AND business_id=%s AND status IN ('failed','cancelled')""",
        (job['id'], business_id))


def _edit_planning_fact(cursor, business_id, actor, current, data):
    if not current['can_edit_facts']:
        raise PermissionError('Редактирование фактов доступно владельцу и назначенным редакторам.')
    if current['step'] != 'facts' or not current['can_plan'] or data.get('version') != current['facts_version']:
        raise setup.Conflict('Список фактов изменился. Откройте актуальную версию.')
    fact = next((item for item in current['facts'] if item['id'] == data.get('fact_id')), None)
    if not fact:
        raise setup.Conflict('Факт больше не входит в список для контент-плана.')
    value = data.get('text')
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > 700:
        raise ValueError('Укажите текст факта до 700 символов.')
    text = setup.clean(value, 700)
    if not text:
        raise ValueError('Укажите текст факта.')
    try:
        record = business_knowledge.record(cursor, fact['id'])
        if record['version'] != fact['version'] or record['archived'] or record['audience'] != 'team':
            raise setup.Conflict('Факт изменился. Откройте актуальную версию.')
        payload = {**record['payload_json'], 'text': text}
        request = {
            'operation': 'rule',
            'request_id': 'setup-edit-fact:' + setup.fingerprint([fact['id'], current['facts_version'], text]),
            'payload': payload,
        }
        if record['scope_type'] == 'business' and record['scope_id'] == business_id:
            request.update(id=fact['id'], version=fact['version'])
        else:
            payload['origin_id'] = fact['id']
        business_knowledge.mutate(cursor, 'business', business_id, actor, request)
    except (business_knowledge.Conflict, LookupError):
        raise setup.Conflict('Факт изменился. Откройте актуальную версию.') from None


def update(cursor, row, profile, actor, can_edit, data):
    if not can_edit:
        raise PermissionError('У вас нет права менять настройки кабинета.')
    business_id = str(row['business_id'])
    owner_id = str(profile['owner_id'])
    current = state(cursor, row, profile, actor, can_edit)
    action = data.get('action')
    plan = current['plan']
    if action in {'maps_done', 'photos_skipped', 'socials_deferred', 'texts_deferred'}:
        if action == 'texts_deferred' and not plan:
            raise setup.Conflict('Сначала подготовьте план.')
        row['data'].setdefault('content_journey', {})[action] = plan['id'] if action == 'texts_deferred' else True
        setup.persist(cursor, row)
    elif action == 'prepare_draft_photos':
        if not current['viewer_is_owner']:
            raise PermissionError('Подбор фото запускает владелец компании.')
        if not plan or data.get('plan_id') != plan['id'] or data.get('version') != plan['version']:
            raise setup.Conflict('План изменился. Откройте его заново.')
        if not (current['draft_photos'] or {}).get('can_prepare'):
            raise setup.Conflict('Подбор фото уже запущен или сейчас недоступен.')
        create_operator_async_job(cursor, user_id=owner_id, action_id=None, business_id=business_id,
            kind=setup_content_photos.JOB_KIND, payload={'plan_id': plan['id'], 'version': plan['version']},
            idempotency_key=f"setup-post-photos:{business_id}:{plan['id']}",
            stage='Подбираем фото к черновикам', max_attempts=1)
    elif action == 'refresh_opportunities':
        from services.initial_setup_opportunities import queue
        queue(cursor, row, profile, actor['user_id'], refresh=True)
        setup.persist(cursor, row)
    elif action == 'edit_fact':
        _edit_planning_fact(cursor, business_id, actor, current, data)
    elif action == 'add_fact':
        if data.get('version') and (current['step'] != 'facts' or data['version'] != current['facts_version']):
            raise setup.Conflict('Список фактов изменился. Откройте актуальную версию.')
        text = setup.clean(data.get('text'), 700)
        if not text:
            raise ValueError('Добавьте факт о компании.')
        business_knowledge.mutate(cursor, 'business', business_id, actor, {
            'operation': 'rule', 'request_id': 'setup-chat-fact:' + setup.fingerprint(text),
            'payload': {'label': 'Факт из чата настройки', 'text': text, 'source': 'Подтверждено пользователем в чате'},
        })
    elif action == 'use_source_channels':
        if not current['can_plan'] or not plan or plan['reviewed'] or plan['closed'] or data.get('version') != plan['version']:
            raise setup.Conflict('Откройте актуальный неутверждённый план.')
        if (current.get('job') or {}).get('status') in ('queued', 'running') or any(item['has_text'] or item['approved'] for item in plan['items']):
            raise setup.Conflict('Площадки можно выбрать до подготовки текстов и утверждения плана.')
        channels = preparation_channels(row, current)
        for item in plan['items']:
            cursor.execute("""UPDATE contentplanitems SET metadata_json=COALESCE(metadata_json,'{}'::jsonb)||%s::jsonb,
                updated_at=NOW() WHERE id=%s AND business_id=%s AND updated_at::text=%s""",
                (Json({'selected_channels': channels}), item['id'], business_id, item['version']))
            if cursor.rowcount != 1:
                raise setup.Conflict('Материалы изменились. Откройте актуальный план.')
        cursor.execute("""UPDATE contentplans SET generated_plan_json=jsonb_set(COALESCE(generated_plan_json,'{}'::jsonb),
            '{meta}',COALESCE(generated_plan_json->'meta','{}'::jsonb)||%s::jsonb,TRUE)
            WHERE id=%s AND business_id=%s""", (Json({'selected_channels': channels}), plan['id'], business_id))
    elif action == 'refine_topics':
        if not current['can_plan'] or not plan or plan['reviewed'] or plan['closed']:
            raise setup.Conflict('Пересобрать можно только неутверждённый план.')
        if data.get('version') != plan['version']:
            raise setup.Conflict('План изменился. Откройте свежие темы.')
        if (current.get('job') or {}).get('status') in ('queued', 'running'):
            raise setup.Conflict('Дождитесь подготовки тем.')
        create_operator_async_job(cursor, user_id=owner_id, action_id=None, business_id=business_id,
            kind='content_plan_generate', idempotency_key='setup-refine:' + plan['id'] + ':' + plan['version'],
            stage='Готовим темы по подтверждённым услугам', max_attempts=1,
            payload={'setup_content': True, 'refine_plan_id': plan['id'], 'expected_plan_version': plan['version']})
    elif action == 'confirm_facts':
        if data.get('version') != current['facts_version']:
            raise setup.Conflict('Факты изменились. Проверьте актуальные сведения.')
        row['data'].setdefault('content_journey', {})['confirmed_facts'] = current['facts_version']
        setup.persist(cursor, row)
    elif action == 'draft_posts':
        if not current['can_plan'] or not plan or plan['closed'] or not plan['reviewed'] or data.get('version') != plan['version']:
            raise setup.Conflict('Сначала утвердите темы актуального контент-плана.')
        for item in plan['items']:
            if not item['has_text'] and not item['approved'] and not item['finished']:
                _enqueue_draft(cursor,business_id,owner_id,plan['id'],item)
    elif action in ('draft_post', 'approve_post', 'edit_post', 'post_published', 'answer_post'):
        from services.content_plan_service import update_content_plan_item, ContentPlanItemConflict

        item = next((item for item in (plan or {}).get('items', []) if item['id'] == data.get('item_id')), None)
        if not current['can_plan'] or not plan or plan['closed'] or not plan['reviewed'] or not item:
            raise setup.Conflict('Сначала утвердите темы актуального контент-плана.')
        if data.get('version') != item['version'] or item['finished']:
            raise setup.Conflict('Публикация изменилась. Обновите результаты.')
        if action == 'answer_post':
            details = setup.clean(data.get('text'), 1000)
            if not details or item['approved']:
                raise ValueError('Укажите проверенные детали для поста.')
            try:
                update_content_plan_item(actor['user_id'], item['id'], {
                    'brief_answers': {'details': details, 'story_facts': details},
                    'expected_version': item['version'],
                })
            except ContentPlanItemConflict:
                raise setup.Conflict('Текст изменился. Обновите результаты.') from None
            revised = next(post for post in _plan(cursor, business_id)['items'] if post['id'] == item['id'])
            _enqueue_draft(cursor, business_id, owner_id, plan['id'], revised)
        elif action == 'draft_post':
            if item['approved']:
                raise setup.Conflict('Текст уже утверждён.')
            _enqueue_draft(cursor,business_id,owner_id,plan['id'],item)
        else:
            if not current['viewer_is_owner'] and action in ('approve_post','post_published'):
                raise PermissionError('Текст утверждает владелец компании.')
            text = str(data.get('text') or '').strip()
            if action == 'approve_post' and not str(item.get('draft_text') or '').strip():
                raise ValueError('Сначала подготовьте текст.')
            if action == 'edit_post' and (not text or len(text)>12000):
                raise ValueError('Укажите текст поста до 12 000 символов.')
            if action == 'post_published' and not item['approved']:
                raise setup.Conflict('Сначала утвердите текст.')
            changes = {'status': 'published' if action == 'post_published' else 'approved'} if action != 'edit_post' else {'draft_text':text}
            try:
                update_content_plan_item(actor['user_id'], item['id'], {**changes, 'expected_version':item['version']})
            except ContentPlanItemConflict:
                raise setup.Conflict('Текст изменился. Обновите результаты.') from None
            if action == 'post_published' and current['monthly']['active']:
                scheduled_dispatch(cursor, {'business_id':business_id, 'id':current['monthly']['id']}, datetime.now(timezone.utc))
    elif action == 'generate':
        if not current['can_plan']:
            raise PermissionError('Для подготовки контент-плана нужен доступ к разделу «Контент».')
        if row['data'].get('content_journey', {}).get('confirmed_facts') != current['facts_version']:
            raise setup.Conflict('Проверьте факты перед подготовкой плана.')
        if plan:
            raise setup.Conflict('Контент-план уже есть. Откройте его на проверку.')
        _enqueue(cursor, business_id, owner_id, preparation_channels(row, current))
    elif action == 'retry':
        if not current['can_plan'] or (current['job'] or {}).get('status') not in ('failed', 'cancelled'):
            raise setup.Conflict('Сейчас нет подготовки, которую можно повторить.')
        cursor.execute("""UPDATE operator_async_jobs SET status='queued',attempt_count=0,error_text=NULL,
            next_attempt_at=NOW(),updated_at=NOW() WHERE id=%s AND business_id=%s AND status IN ('failed','cancelled')""",
            (current['job']['id'], business_id))
    elif action == 'approve':
        if (current.get('job') or {}).get('status') in ('queued', 'running'):
            raise setup.Conflict('Дождитесь подготовки тем перед утверждением.')
        if not current['viewer_is_owner']:
            raise PermissionError('Темы утверждает владелец компании.')
        plan = _plan(cursor, business_id, lock_items=True)
        if not plan or plan['closed'] or not plan['topics'] or data.get('plan_id') != plan['id'] or data.get('version') != plan['version']:
            raise setup.Conflict('План изменился. Откройте свежие темы и проверьте их.')
        if plan['reviewed']:
            return current
        review = {'required': True, 'approved_version': plan['version'], 'approved_by': actor['user_id'],
                  'approved_at': datetime.now(timezone.utc).isoformat()}
        cursor.execute("""UPDATE contentplans SET generated_plan_json=jsonb_set(
            COALESCE(generated_plan_json,'{}'::jsonb),'{meta}',
            COALESCE(generated_plan_json->'meta','{}'::jsonb)||%s::jsonb,TRUE)
            WHERE id=%s AND business_id=%s""", (Json({'initial_setup_review': review}), plan['id'], business_id))
        cursor.execute("""UPDATE operator_async_jobs SET status='completed',completed_at=NOW(),updated_at=NOW(),
            stage='Темы контент-плана утверждены' WHERE business_id=%s AND status='waiting_for_review'
            AND payload_json->>'setup_content'='true' AND result_json->>'plan_id'=%s""", (business_id, plan['id']))
        if current['can_plan']:
            for item in plan['items']:
                if not item['has_text']:
                    _enqueue_draft(cursor, business_id, owner_id, plan['id'], item)
    elif action == 'close_plan':
        if not current['viewer_is_owner']:
            raise PermissionError('План завершает владелец компании.')
        if (not plan or not plan['reviewed'] or data.get('plan_id') != plan['id']
                or data.get('version') != plan['version']):
            raise setup.Conflict('Откройте актуальный план.')
        if current['working']:
            raise setup.Conflict('Подождите, пока подготовятся тексты.')
        cursor.execute("""UPDATE contentplans SET generated_plan_json=jsonb_set(
            generated_plan_json, '{meta,initial_setup_review,closed_at}', to_jsonb(NOW()), TRUE)
            WHERE id=%s AND business_id=%s
            AND generated_plan_json#>>'{meta,initial_setup_review,closed_at}' IS NULL""", (plan['id'], business_id))
        if current['monthly']['active']:
            scheduled_dispatch(cursor, {'business_id':business_id, 'id':current['monthly']['id']}, datetime.now(timezone.utc))
    elif action in ('enable_monthly', 'pause_monthly'):
        if str(actor['user_id']) != owner_id or row['provisional']:
            raise PermissionError('Расписание подтверждает владелец компании.')
        if action == 'pause_monthly':
            if current['monthly']['can_pause']:
                cursor.execute("UPDATE agent_blueprints SET status='paused',updated_at=NOW() WHERE id=%s AND business_id=%s",
                               (current['monthly']['id'], business_id))
        else:
            if not current['monthly']['can_enable'] or not plan or not plan['reviewed'] or not current['timezone']:
                raise setup.Conflict('Для расписания утвердите темы и укажите часовой пояс компании.')
            if not current['monthly']['active']:
                zone = current['timezone']
                config = {'owner_id': owner_id, 'timezone': zone}
                record = _monthly(cursor, business_id)
                blueprint_id = str(record['id']) if record else str(uuid.uuid4())
                metadata = {**(record.get('metadata_json') or {}), 'native_executor': EXECUTOR,
                            'execution_mode': 'scheduled', 'monthly_content': config}
                if not record:
                    cursor.execute("""INSERT INTO agent_blueprints
                        (id,business_id,name,category,description,status,created_by_user_id,metadata_json)
                        VALUES (%s,%s,%s,'content','Темы на утверждение владельцу','draft',%s,%s)""",
                        (blueprint_id, business_id, LABEL, owner_id, Json(metadata)))
                version = insert_version(cursor, blueprint_id, {
                    'goal': 'Подготовить черновик контент-плана на утверждение',
                    'execution_mode': 'scheduled', 'trigger': 'schedule.daily',
                    'schedule': {'time': '09:00', 'timezone': zone, 'cadence': 'after_plan_completion'},
                    'output_schema': {'native_executor': EXECUTOR},
                    'approval_policy': {'content_plan_review': 'owner'},
                }, actor)
                metadata['active_version_id'] = version['id']
                cursor.execute("UPDATE agent_blueprints SET status='active',metadata_json=%s,updated_at=NOW() WHERE id=%s",
                               (Json(metadata), blueprint_id))
                scheduled_dispatch(cursor, {'business_id':business_id, 'id':blueprint_id}, datetime.now(timezone.utc))
    else:
        raise ValueError('Выберите действие для контент-плана.')
    return state(cursor, row, profile, actor, can_edit)


def scheduled_dispatch(cursor, blueprint, now):
    business_id = str(blueprint['business_id'])
    lock(cursor, business_id)
    fresh = _monthly(cursor, business_id)
    settings = (fresh.get('metadata_json') or {}).get('monthly_content') or {}
    owner_id = settings.get('owner_id')
    if not owner_id or fresh.get('status') != 'active' or str(fresh.get('id')) != str(blueprint['id']):
        return None
    profile = setup.read_business(cursor, business_id)
    if not profile or str(profile['owner_id']) != owner_id:
        return None
    local_now = now.astimezone(ZoneInfo(settings['timezone']))
    today = local_now.date()
    plan = _plan(cursor, business_id)
    if not plan or not plan['reviewed'] or not plan['finished']:
        return None
    job = _job(cursor, business_id)
    if (job or {}).get('status') in ('queued', 'running'):
        return None
    cursor.execute('SELECT 1 FROM operator_async_jobs WHERE user_id=%s AND idempotency_key=%s',
                   (owner_id, f"setup-content:{business_id}:{plan['id']}"))
    if cursor.fetchone():
        return None
    start = max(today, date.fromisoformat(plan['period_end']) + timedelta(days=1))
    if 'automation' not in (get_subscription_access(business_id).get('capabilities') or []):
        return None
    sources = _recorded_channels(cursor, business_id)
    channels = {SOCIAL_CHANNELS[source] for source in sources if source in SOCIAL_CHANNELS}
    cursor.execute('SELECT map_type FROM businessmaplinks WHERE business_id=%s', (business_id,))
    channels.update(MAP_CHANNELS[row['map_type']] for row in cursor.fetchall() if row['map_type'] in MAP_CHANNELS)
    return _enqueue(cursor, business_id, owner_id, sorted(channels) or ['yandex_maps'],
                    blueprint_id=str(fresh['id']), predecessor_id=plan['id'], start=start)


def generate_for_review(job):
    from database_manager import DatabaseManager
    from services.content_plan_service import create_generated_content_plan

    business_id = str(job['business_id'])
    user_id = str(job['user_id'])
    payload = job['payload_json']
    if payload.get('refine_plan_id'):
        return refine_for_review(job)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        lock(cursor, business_id)
        profile = setup.read_business(cursor, business_id)
        cursor.execute('SELECT is_active FROM users WHERE id=%s', (user_id,))
        account = cursor.fetchone()
        if not profile or str(profile['owner_id']) != user_id or not account or account['is_active'] is False:
            return {'status': 'cancelled'}
        if payload.get('blueprint_id'):
            record = _monthly(cursor, business_id)
            config = (record.get('metadata_json') or {}).get('monthly_content') or {}
            if (record.get('status') != 'active' or str(record.get('id')) != payload['blueprint_id']
                    or config.get('owner_id') != user_id
                    or 'automation' not in (get_subscription_access(business_id).get('capabilities') or [])):
                return {'status': 'cancelled'}
        start = payload.get('period_start')
        plan = create_generated_content_plan(user_id, business_id, scope_type='single_business',
            scope_target_id=business_id, period_days=30, density='standard', content_mix=payload['content_mix'],
            operator_request_id=str(job['id']), period_start=date.fromisoformat(start) if start else None,
            needs_setup_review=True, editorial_brief=INITIAL_EDITORIAL_BRIEF)
        return {'plan_id': str(plan.get('id') or '')}
    finally:
        db.rollback_and_close()


INITIAL_EDITORIAL_BRIEF = (
    'Подготовь первоначальный контент-план для клиентов этой компании по подтверждённым услугам. '
    'Нужны разные полезные темы для читателя: выбор услуги, подготовка к обращению, вопросы мастеру, '
    'разбор процесса и полезные советы без утверждения неизвестных особенностей компании. '
    'Не используй обрывки описания, фразы «подробности по телефону», внутренние команды «подсветить услугу», '
    '«сезонная подборка» или «новая причина зайти» как готовые темы. '
    'Не повторяй темы. Не выдумывай цены, скидки, сроки, гарантии, оборудование, квалификацию или кейсы. '
    'Не добавляй услуги, которых нет в контексте. Все темы остаются черновиком на проверку владельцу.'
)


def refine_for_review(job):
    """Revise only an unapproved plan through the existing editorial generator."""
    from database_manager import DatabaseManager
    from services.content_plan_direction import apply_direction

    business_id, owner_id = str(job['business_id']), str(job['user_id'])
    payload = job['payload_json']
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        profile = setup.read_business(cursor, business_id)
        plan = _plan(cursor, business_id)
        if (not profile or str(profile['owner_id']) != owner_id or not plan
                or plan['id'] != payload['refine_plan_id'] or plan['version'] != payload['expected_plan_version']
                or plan['reviewed'] or plan['closed']):
            return {'status': 'cancelled'}
        if 'maps.news' not in (get_subscription_access(business_id).get('capabilities') or []):
            raise PermissionError('Для контент-плана нужен доступ к разделу «Контент».')
        cursor.execute('SELECT id,name,description FROM userservices WHERE business_id=%s AND is_active IS NOT FALSE ORDER BY name,id LIMIT 40', (business_id,))
        services = [dict(item) for item in cursor.fetchall()]
        skeleton = {'items': [{'scheduled_for': item['scheduled_for'][:10]} for item in plan['items']]}
        db.conn.rollback()
        directed = apply_direction(skeleton, {'business': profile, 'services': services}, INITIAL_EDITORIAL_BRIEF, business_id, owner_id)
        lock(cursor, business_id)
        latest_profile = setup.read_business(cursor, business_id, lock=True)
        if not latest_profile or str(latest_profile['owner_id']) != owner_id:
            return {'status': 'cancelled'}
        latest = _plan(cursor, business_id, lock_items=True)
        if (not latest or latest['id'] != plan['id'] or latest['version'] != plan['version']
                or latest['reviewed'] or latest['closed']):
            return {'status': 'cancelled'}
        for item, proposal in zip(latest['items'], directed['items']):
            cursor.execute("""UPDATE contentplanitems SET theme=%s,goal=%s,source_kind='editorial_brief',
                source_ref=%s,service_id=NULL,updated_at=NOW() WHERE id=%s AND business_id=%s""",
                (proposal['theme'], proposal['goal'], 'Первичная настройка: подтверждённые услуги', item['id'], business_id))
        cursor.execute("""UPDATE contentplans SET generated_plan_json=jsonb_set(
            COALESCE(generated_plan_json,'{}'::jsonb)||%s::jsonb,'{meta}',
            COALESCE(generated_plan_json->'meta','{}'::jsonb)||%s::jsonb,TRUE)
            WHERE id=%s AND business_id=%s""",
            (Json({'items': directed['items'], 'weekly_groups': directed.get('weekly_groups', {})}),
             Json({**directed.get('meta', {}), 'initial_setup_review': {'required': True}, 'setup_editorial_prepared': True}), plan['id'], business_id))
        db.conn.commit()
        return {'plan_id': plan['id']}
    finally:
        db.rollback_and_close()
