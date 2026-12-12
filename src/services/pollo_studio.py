"""Durable tenant drafts, discovered recipes, client limits and read-only Pollo estimates.

No paid execution is implemented or reachable in this preparation release.
"""
import json
import math
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation, ROUND_CEILING
from pathlib import Path

from core.auth_helpers import verify_business_access, verify_business_write_access
from services.business_permissions import load_actor
from services.operator_conversations import _row
from services.video_settings import digest
from services.video_generation import event
from services import pollo_platform
from services.pollo_mcp import PolloError

VIDEO_MARKUP = 4
PIPELINE = 'pollo-studio-v1'
# User outcomes, not provider tool names. Every entry saves a real project.
PRESETS = [
 ('prompt','Быстрое видео','Видео по описанию','Опишите, что происходит в кадре.','text2video'),
 ('photo','Быстрое видео','Оживить фотографию','Ваше фото и описание движения.','image2video'),
 ('ad-photo','Маркетинг','Реклама из фотографий','Товар или услуга, преимущества и призыв к действию.','image2video'),
 ('ad-script','Маркетинг','Реклама по сценарию','Свой текст, сцены и точное предложение.','text2video'),
 ('ad-url','Маркетинг','Реклама по ссылке','Сохраните ссылку и подтверждённые факты со страницы.','text2video'),
 ('ugc','Маркетинг','Ролик с ведущим','Презентация и демонстрация в формате UGC.','text2video'),
 ('tutorial','Маркетинг','Как это работает','Покажите услугу или использование товара.','image2video'),
 ('offer','Маркетинг','Акция или новая услуга','Подтверждённые условия, срок и предложение.','text2video'),
 ('showcase','Маркетинг','Обзор товара или бизнеса','Покажите детали, помещение или процесс работы.','image2video'),
 ('ad-variants','Маркетинг','Варианты рекламы','Другие первые секунды, тезисы и финальные фразы.','text2video'),
 ('reference-ad','Маркетинг','По примеру рекламы','Перенесите приём и ритм на свои материалы.','text2video'),
 ('post','Соцсети','Видео для публикации','Превратите сохранённый текст в сцены.','text2video'),
 ('short','Соцсети','Шортс или полезный совет','Одна мысль, короткое объяснение, понятный финал.','text2video'),
 ('story','Истории','История или мультфильм','Свои кадры, персонажи, реплики и эпизоды.','image2video'),
 ('microdrama','Истории','Рекламная мини-история','Небольшой сюжет вокруг услуги или товара.','text2video'),
 ('image','Изображения','Создать изображение','Кадр для ролика, обложка или рекламный визуал.','text2image'),
 ('image-edit','Изображения','Изменить фотографию','Редактирование по описанию и своему оригиналу.','image2image'),
 ('edit','Обработка','Изменить готовое видео','Опишите изменение выбранного фрагмента.','video-edit'),
 ('extend','Обработка','Продолжить видео','Продолжение движения и действия в кадре.','video-extend'),
 ('shorts-cut','Обработка','Нарезать на короткие','Самостоятельные фрагменты длинного материала.','video-edit'),
 ('reframe','Обработка','Другой формат кадра','Вертикальная, квадратная или широкая версия.','video-reframe'),
 ('translate','Обработка','Перевести видео','Новая речь и доступная синхронизация губ.','video-translate'),
 ('upscale','Обработка','Улучшить качество','Повысить разрешение готового видео.','upscale'),
 ('captions','Звук и текст','Добавить субтитры','Распознавание речи и оформление текста.','speech2text'),
 ('voice','Звук и текст','Озвучить текст','Каталоговый голос и точные реплики.','text2speech'),
 ('music','Звук и текст','Создать музыку','Музыкальная дорожка под задачу ролика.','text2music'),
 ('brand','Оформление','Логотип, титры и финал','Фирменные цвета, контакты и призыв к действию.','text2video'),
]
PRESET_MAP = {v[0]:v for v in PRESETS}
FORMATS = {'9:16','16:9','1:1','4:5'}


def authorize(cursor,business,uid,write=False):
    actor = load_actor(cursor,uid)
    allowed,owner = (verify_business_write_access if write else verify_business_access)(cursor,business,actor)
    if not allowed:
        raise PermissionError()
    return actor,owner


def quota(cursor,business,owner):
    cursor.execute('SELECT * FROM video_client_limits WHERE business_id=%s',(business,))
    limit = _row(cursor,cursor.fetchone()) or {'enabled':False,'monthly_credits':0,'parallel_limit':1,'draft_limit':50,'version':0}
    cursor.execute('''SELECT COALESCE(SUM((price_json->>'credits')::integer) FILTER
        (WHERE confirmed_at>=date_trunc('month',NOW()) AND billing_status IN ('reserved','charged')),0) spent,
        COUNT(*) FILTER(WHERE status NOT IN ('draft','ready','failed')) running,
        COUNT(*) FILTER(WHERE status='draft') drafts FROM video_generations
        WHERE business_id=%s AND payload_json->>'pipeline'=%s''',(business,PIPELINE))
    usage = _row(cursor,cursor.fetchone())
    cursor.execute('''SELECT credits_balance-COALESCE((SELECT SUM(reserved_credits-charged_credits-released_credits)
        FROM operatorcreditreservations WHERE user_id=%s AND status='reserved'),0) available
        FROM users WHERE id=%s''',(owner,owner))
    available = _row(cursor,cursor.fetchone()).get('available',0)
    return {**{k:limit[k] for k in ('enabled','monthly_credits','parallel_limit','draft_limit','version')},
            'spent':usage['spent'],'running':usage['running'],'drafts':usage['drafts'],
            'available_credits':max(0,available),'remaining':max(0,limit['monthly_credits']-usage['spent'])}


def project(row):
    return {'id':row['id'],'version':row['settings_version'],'draft':row['payload_json'],
            'quote':row['provider_json'].get('quote'),'status':row['status'],
            'billing_status':row['billing_status'],'file_available':row['status']=='ready',
            'file_version':row['storage_json'].get('content_hash'),'duration_sec':row['storage_json'].get('duration_sec'),
            'execution_mode':row['snapshot_json'].get('execution_mode'),'error_code':row.get('error_code'),
            'created_at':str(row['created_at']),'updated_at':str(row['updated_at'])}


def load(cursor,business,identifier):
    cursor.execute("SELECT * FROM video_generations WHERE id=%s AND business_id=%s AND payload_json->>'pipeline'=%s FOR UPDATE",(identifier,business,PIPELINE))
    result = _row(cursor,cursor.fetchone())
    if not result:
        raise PermissionError()
    return result


def listing(cursor,business,uid):
    actor,owner = authorize(cursor,business,uid)
    state = pollo_platform.row(cursor)
    catalog = state.get('catalog_json') or {}
    fallback = json.loads((Path(__file__).parent/'pollo_studio_data/recipes.json').read_text())
    commands = catalog.get('commands') or fallback['commands']
    models = catalog.get('models',[])
    cursor.execute("SELECT * FROM video_generations WHERE business_id=%s AND payload_json->>'pipeline'=%s ORDER BY updated_at DESC LIMIT 100",(business,PIPELINE))
    projects = [project(_row(cursor,v)) for v in cursor.fetchall()]
    cursor.execute("SELECT id,metadata_json->'upload'->>'original_name' name FROM photo_assets WHERE business_id=%s AND source='upload' ORDER BY id LIMIT 300",(business,))
    photos = [{'id':v['id'],'name':v['name'] or 'Фото бизнеса'} for v in cursor.fetchall()]
    from services import pollo_execution
    return {'projects':projects,'limits':quota(cursor,business,owner),'photos':photos,
            'service_connected':state.get('status')=='connected','catalog_checked_at':catalog.get('checked_at'),
            'models':models,'recipes':commands,'presets':[{'id':v[0],'group':v[1],'title':v[2],'description':v[3],'type':v[4]} for v in PRESETS],
            'can_edit':bool(verify_business_write_access(cursor,business,actor)[0]),
            'is_admin':bool(actor.get('is_superadmin')),'execution_enabled':pollo_execution.mode()!='disabled',
            'execution_mode':pollo_execution.mode(),'markup':VIDEO_MARKUP,
            'voices':catalog.get('voices',[])}


def validate(cursor,business,data):
    if not isinstance(data,dict):
        raise ValueError('Укажите параметры проекта.')
    allowed = {'title','preset','brief','source_url','format','duration','model','scenes','narration','subtitles','music','resolution','recipe','audio_model','voice_id'}
    if set(data)-allowed:
        raise ValueError('Неизвестные параметры проекта.')
    result = {}
    for key,limit in [('title',120),('brief',10000),('source_url',2000),('narration',10000),('music',1000),('recipe',120)]:
        value = data.get(key,'')
        if not isinstance(value,str) or len(value)>limit:
            raise ValueError('Слишком длинный текст проекта.')
        result[key] = value.strip()
    if not result['title'] or data.get('preset') not in PRESET_MAP or data.get('format') not in FORMATS:
        raise ValueError('Укажите название, сценарий и формат.')
    if result['source_url']:
        from urllib.parse import urlsplit
        parsed = urlsplit(result['source_url'])
        if parsed.scheme!='https' or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError('Ссылка должна начинаться с https://. Страница не загружается автоматически.')
    duration = data.get('duration')
    if type(duration) is not int or not 1<=duration<=600:
        raise ValueError('Плановая длительность — от 1 до 600 секунд.')
    model = data.get('model') or {}
    if not isinstance(model,dict) or set(model)-{'brand','model','type'} or any(not isinstance(v,str) or len(v)>120 for v in model.values()):
        raise ValueError('Некорректный выбор модели.')
    if model:
        available = pollo_platform.row(cursor)['catalog_json'].get('models',[])
        if not any(all(m.get(k)==model.get(k) for k in ('brand','model','type')) for m in available):
            raise ValueError('Модель отсутствует в проверенном каталоге. Обновите его.')
        if model.get('type') != PRESET_MAP[data['preset']][4]:
            raise ValueError('Модель не подходит выбранному сценарию.')
    scenes = data.get('scenes',[])
    if not isinstance(scenes,list) or len(scenes)>100:
        raise ValueError('В проекте может быть до 100 сцен.')
    for scene in scenes:
        if not isinstance(scene,dict) or set(scene)!={'text','prompt','photo_asset_id','duration'}:
            raise ValueError('Укажите текст, действие, фото и длительность сцены.')
        if any(not isinstance(scene[k],str) or len(scene[k])>4000 for k in ('text','prompt')):
            raise ValueError('Слишком длинный текст сцены.')
        if type(scene['duration']) is not int or not 1<=scene['duration']<=60:
            raise ValueError('Длительность сцены — от 1 до 60 секунд.')
        photo = scene['photo_asset_id']
        if not isinstance(photo,str) or len(photo)>200:
            raise ValueError('Некорректное фото сцены.')
        if photo:
            cursor.execute("SELECT id FROM photo_assets WHERE id=%s AND business_id=%s AND source='upload'",(photo,business))
            if not cursor.fetchone():
                raise PermissionError()
    if type(data.get('subtitles',True)) is not bool:
        raise ValueError('Укажите настройку субтитров.')
    resolution = data.get('resolution','720p')
    if resolution not in {'480p','540p','720p','1080p','1K','2K','4K'}:
        raise ValueError('Выберите разрешение.')
    recipe = result['recipe']
    recipes = pollo_platform.row(cursor)['catalog_json'].get('commands',[])
    if recipe and recipe not in {v['command'] for v in recipes}:
        raise ValueError('Сценарий отсутствует в живом каталоге.')
    audio=data.get('audio_model') or {}
    if not isinstance(audio,dict) or set(audio)-{'brand','model','type'} or any(not isinstance(v,str) or len(v)>120 for v in audio.values()):
        raise ValueError('Некорректная модель озвучки.')
    voice=data.get('voice_id','')
    if not isinstance(voice,str) or len(voice)>256:raise ValueError('Некорректный голос.')
    return {**result,'pipeline':PIPELINE,'preset':data['preset'],'format':data['format'],'duration':duration,
            'audio_model':audio,'voice_id':voice,
            'model':model,'scenes':scenes,'subtitles':data.get('subtitles',True),'resolution':resolution}


def save(cursor,business,uid,data,identifier=None):
    _,owner = authorize(cursor,business,uid,True)
    cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))',('pollo-drafts:'+business,))
    limits = quota(cursor,business,owner)
    if not limits['enabled']:
        raise ValueError('Администратор ещё не разрешил подготовку видео для этого кабинета.')
    payload = validate(cursor,business,data.get('draft'))
    if identifier:
        old = load(cursor,business,identifier)
        if old['status']!='draft' or data.get('version')!=old['settings_version']:
            raise ValueError('Проект изменился. Откройте сохранённую версию перед правкой.')
        cursor.execute('''UPDATE video_generations SET payload_json=%s::jsonb,payload_hash=%s,
            settings_version=settings_version+1,provider_json='{}',price_json='{"credits":0}',updated_at=NOW()
            WHERE id=%s RETURNING *''',(json.dumps(payload),digest(payload),identifier))
    else:
        if limits['drafts']>=limits['draft_limit']:
            raise ValueError('Достигнут лимит сохранённых проектов этого кабинета.')
        identifier = str(uuid.uuid4())
        cursor.execute('''INSERT INTO video_generations
            (id,business_id,user_id,payer_id,scenario,source_json,snapshot_json,payload_json,payload_hash,price_json,settings_version,expires_at)
            VALUES (%s,%s,%s,%s,'custom','{}','{}',%s::jsonb,%s,'{"credits":0}',1,NOW()+INTERVAL '15 minutes') RETURNING *''',
            (identifier,business,uid,owner,json.dumps(payload),digest(payload)))
    result = _row(cursor,cursor.fetchone())
    event(cursor,identifier,'studio_draft_saved',uid,{'version':result['settings_version']})
    return project(result)


def cost(pricing,provider_credits):
    try:
        unit = Decimal(pricing['provider_credit_rub'])
        local = Decimal(pricing['local_credit_rub'])
        extras = Decimal(pricing.get('extra_rub','0'))
        expires = datetime.fromisoformat(pricing['valid_until'])
        provider = Decimal(str(provider_credits))
    except (KeyError,ValueError,TypeError,InvalidOperation):
        raise ValueError('Администратор ещё не настроил действующий расчёт стоимости.') from None
    if (not all(v.is_finite() for v in (unit,local,extras,provider)) or unit<=0 or local<=0 or extras<0 or provider<0
            or max(unit,local,extras,provider)>1000000 or not expires.tzinfo or expires<=datetime.now(timezone.utc)
            or not isinstance(pricing.get('source'),str) or not pricing['source'].strip()):
        raise ValueError('Расчёт стоимости устарел или некорректен.')
    return int(((provider*unit+extras)*Decimal(VIDEO_MARKUP)/local).to_integral_value(rounding=ROUND_CEILING))


def quote(cursor,business,uid,identifier,data,commit):
    _,owner = authorize(cursor,business,uid,True)
    old = load(cursor,business,identifier)
    if old['status']!='draft' or data.get('version')!=old['settings_version']:
        raise ValueError('Сначала сохраните актуальную версию проекта.')
    payload,version,hash_value = old['payload_json'],old['settings_version'],old['payload_hash']
    model = payload['model']
    # The first real cost slice is explicitly one visual scene. Composite
    # workflows cannot be sold at this partial estimate's price.
    if model.get('type') not in {'text2video','image2video','text2image'}:
        raise ValueError('Этот сценарий сохранён. Его составной расчёт ещё не подключён; платный запуск недоступен.')
    scenes = payload['scenes']
    prompt = scenes[0]['prompt'] if scenes and scenes[0]['prompt'].strip() else payload['brief']
    if not prompt:
        raise ValueError('Опишите действие в первой сцене или задание.')
    duration = scenes[0]['duration'] if scenes else payload['duration']
    pricing_state = pollo_platform.row(cursor)
    pricing_version = pricing_state['pricing_version']
    pricing = pricing_state['pricing_json']
    cost(pricing,0)  # Validate tariff before any provider request.
    commit()  # Do not hold project row while reading external MCP.
    transport,_,connection_version = pollo_platform.client(cursor,commit)
    inputs = {'prompt':prompt,'aspectRatio':payload['format'],'resolution':payload['resolution']}
    if model['type']!='text2image':
        inputs['duration'] = duration
        inputs['generateAudio'] = False
    estimate = transport.read('estimate_generation_cost',{'brand':model['brand'],'model':model['model'],
        'type':'image' if model['type']=='text2image' else 'video','input':inputs,'numOutputs':1})
    # The direct MCP currently returns `credits`; the chat connector schema
    # advertises `costCredits`. Accept both observed contracts, never guess.
    amount = estimate.get('credits',estimate.get('costCredits'))
    if 'credits' in estimate and 'costCredits' in estimate and estimate['credits']!=estimate['costCredits']:
        raise PolloError('invalid_estimate')
    if type(amount) not in {int,float} or not math.isfinite(amount) or amount<0:
        raise PolloError('invalid_estimate')
    credits = cost(pricing,amount)
    current = load(cursor,business,identifier)
    state = pollo_platform.row(cursor)
    if (current['settings_version']!=version or current['payload_hash']!=hash_value
            or state['pricing_version']!=pricing_version or state['version']!=connection_version or state['status']!='connected'):
        raise ValueError('Проект, подключение или тариф изменились. Повторите расчёт.')
    limits = quota(cursor,business,owner)
    result = {'credits':credits,'provider_credits':amount,'markup':VIDEO_MARKUP,'scope':'first_visual_scene',
              'complete':False,'project_version':version,'payload_hash':hash_value,
              'pricing_version':pricing_version,'expires_at':(datetime.now(timezone.utc)+timedelta(minutes=15)).isoformat(),
              'within_limits':bool(limits['enabled'] and credits<=min(limits['available_credits'],limits['remaining'])),
              'service_can_cover':estimate.get('hasEnoughCredits') is not False,
              'pricing_source':pricing['source'],'execution_enabled':False,
              'excludes':['Озвучка','Музыка','Субтитры','Остальные сцены','Монтаж и экспорт']}
    cursor.execute('UPDATE video_generations SET provider_json=%s::jsonb,updated_at=NOW() WHERE id=%s',
                   (json.dumps({'quote':result}),identifier))
    event(cursor,identifier,'studio_visual_estimated',uid,{'credits':credits,'scope':'first_visual_scene','version':version})
    return result


def set_limits(cursor,uid,business,data):
    pollo_platform.admin(cursor,uid)
    # Admin still validates the target business exists.
    cursor.execute('SELECT id FROM businesses WHERE id=%s',(business,))
    if not cursor.fetchone():
        raise ValueError('Кабинет не найден.')
    if type(data.get('enabled')) is not bool or any(type(data.get(k)) is not int or not low<=data[k]<=high
            for k,low,high in [('monthly_credits',0,1000000),('parallel_limit',1,10),('draft_limit',1,500)]):
        raise ValueError('Некорректные лимиты.')
    cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))',('pollo-drafts:'+business,))
    cursor.execute('SELECT version FROM video_client_limits WHERE business_id=%s FOR UPDATE',(business,))
    current = _row(cursor,cursor.fetchone()).get('version',0)
    if data.get('version')!=current:
        raise ValueError('Лимиты уже изменились. Обновите экран.')
    cursor.execute('''INSERT INTO video_client_limits(business_id,enabled,monthly_credits,parallel_limit,draft_limit,updated_by)
        VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT(business_id) DO UPDATE SET enabled=EXCLUDED.enabled,
        monthly_credits=EXCLUDED.monthly_credits,parallel_limit=EXCLUDED.parallel_limit,draft_limit=EXCLUDED.draft_limit,
        updated_by=EXCLUDED.updated_by,version=video_client_limits.version+1,updated_at=NOW()''',
        (business,data['enabled'],data['monthly_credits'],data['parallel_limit'],data['draft_limit'],uid))
    return {'saved':True}
