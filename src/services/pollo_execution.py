"""Frozen complete plans and durable Pollo generation -> local montage -> private MP4."""
import hashlib
import json
import math
import os
import tempfile
import time
import uuid
from datetime import datetime,timedelta,timezone
from decimal import Decimal

from database_manager import DatabaseManager
from services import pollo_studio,pollo_platform,pollo_gateway,pollo_composition
from services.operator_conversations import _row
from services.operator_async_jobs import create_operator_async_job
from services.operator_credit_reservation import reserve_paid_action_credits
from services.video_generation import event,authorize
from services.video_settings import digest
from services.video_composition import caption_chunks
from services.video_jobs import finish_job,finalize
from services.media_file_storage import load_media_file,store_media_path
from services.pollo_mcp import PolloError

# Dependency seams are replaced only by the isolated local harness/tests, never
# selected by an HTTP parameter or client payload.
provider_factory=pollo_gateway.Gateway
fixture_mode=lambda:False


def mode():
    if os.getenv('POLLO_EXECUTION_ENABLED','').lower() not in {'true','1'}:return 'disabled'
    if fixture_mode():return 'fixture'
    return 'live' if pollo_gateway.paid_enabled() else 'disabled'


def read_client(cursor,commit):
    return pollo_platform.client(cursor,commit)[0]


def schema(client,model):
    found=client.read('list_models',{'model':model['model'],'type':model['type']}).get('models',[])
    match=next((v for v in found if all(v.get(k)==model.get(k) for k in ('brand','model','type'))),None)
    if not match or not isinstance(match.get('fields'),list):raise ValueError('Нет подробного контракта выбранной модели.')
    if match.get('constraints'):raise ValueError('Для этой модели ещё не реализована проверка условных параметров. Выберите другую.')
    return match


def arguments(model,spec,values):
    fields={v['name']:v for v in spec['fields']}
    result={k:v for k,v in values.items() if k in fields}
    for name,field in fields.items():
        if field.get('required') and name not in result:raise ValueError('Модель требует дополнительный параметр: '+name)
        if name not in result:continue
        value=result[name];kind=field['type']
        if kind=='enum' and value not in field.get('values',[]):raise ValueError('Модель не поддерживает параметр: '+name)
        if kind=='string' and (not isinstance(value,str) or not field.get('minLength',0)<=len(value)<=field.get('maxLength',10000)):
            raise ValueError('Текст не соответствует ограничениям модели: '+name)
        if kind in {'number','integer'} and (type(value) not in {int,float} or not field.get('min',-1e20)<=value<=field.get('max',1e20)):
            raise ValueError('Число не соответствует ограничениям модели: '+name)
        if kind=='boolean' and type(value) is not bool:raise ValueError('Некорректный параметр: '+name)
        if kind not in {'string','enum','number','integer','boolean'}:raise ValueError('Этот тип параметра модели пока не поддержан: '+name)
    return {'brand':model['brand'],'model':model['model'],'input':result}


def estimate(client,model,inputs,kind):
    values={k:v for k,v in inputs.items() if not (isinstance(v,str) and v.startswith('$photo:'))}
    body=client.read('estimate_generation_cost',{'brand':model['brand'],'model':model['model'],
                     'type':kind,'input':values,'numOutputs':1})
    amount=body.get('credits',body.get('costCredits'))
    if type(amount) not in {int,float} or not math.isfinite(amount) or not 0<=amount<1000000:raise PolloError('invalid_estimate')
    if 'credits' in body and 'costCredits' in body and body['credits']!=body['costCredits']:raise PolloError('invalid_estimate')
    return amount


def photo_snapshot(cursor,business,identifier):
    cursor.execute("SELECT content_hash,storage_key FROM photo_assets WHERE business_id=%s AND id=%s AND source='upload'",(business,identifier))
    row=_row(cursor,cursor.fetchone())
    if not row:raise PermissionError()
    content=load_media_file(row['storage_key'])
    if not content or len(content)>10*1024*1024 or hashlib.sha256(content).hexdigest()!=row['content_hash']:
        raise ValueError('Оригинал фото изменился или недоступен. Загрузите его заново.')
    return {'id':identifier,'sha256':row['content_hash'],'storage_path':row['storage_key']}


def build_plan(cursor,business,uid,identifier,data,commit):
    pollo_studio.authorize(cursor,business,uid,True)
    row=pollo_studio.load(cursor,business,identifier)
    if row['status']!='draft' or data.get('version')!=row['settings_version']:raise ValueError('Сохраните актуальную версию проекта.')
    payload=row['payload_json'];revision=row['settings_version'];payload_hash=row['payload_hash']
    model=payload.get('model',{})
    if model.get('type') not in {'text2video','image2video'}:raise ValueError('Готовый MP4 пока поддержан для видео по описанию и из фото.')
    if payload.get('music') or payload.get('source_url') or payload.get('recipe') or payload.get('narration'):
        raise ValueError('Для запуска подготовьте обычные сцены: музыка, автоматический разбор URL и дополнительные инструкции ещё не исполняются.')
    scenes=payload.get('scenes') or [{'text':'','prompt':payload['brief'],'photo_asset_id':'','duration':payload['duration']}]
    if sum(v['duration'] for v in scenes)>600:raise ValueError('Сумма длительностей сцен должна быть не больше 600 секунд.')
    shared=pollo_platform.row(cursor);pricing=shared['pricing_json'];price_version=shared['pricing_version']
    grant=shared['grant_revision'];pollo_studio.cost(pricing,0)
    photos={}
    for scene in scenes:
        if model['type']=='image2video':
            if not scene['photo_asset_id']:raise ValueError('Выберите собственное фото для каждой сцены.')
            photos[scene['photo_asset_id']]=photo_snapshot(cursor,business,scene['photo_asset_id'])
        elif scene.get('photo_asset_id'):
            raise ValueError('Выбранная модель создаёт видео по тексту и не использует фото. Выберите сценарий оживления фото.')
    if payload['resolution'] not in {'720p','1080p'}:raise ValueError('Для готового MP4 выберите 720p или 1080p.')
    commit()
    client=read_client(cursor,commit);visual_schema=schema(client,model)
    if model['type']=='image2video' and not any(v['name']=='image' for v in visual_schema['fields']):raise ValueError('Эта модель требует другой способ передачи фото. Выберите модель с первым кадром image.')
    audio_model=payload.get('audio_model') or {};voice_id=payload.get('voice_id','')
    # caption_chunks includes empty scenes; build only the spoken ones and retain indexes.
    chunks=[]
    for i,scene in enumerate(scenes):
        if not scene['text'].strip():continue
        if any(len(v)>24 for v in scene['text'].split()) or any(v in scene['text'] for v in '{}\\'):
            raise ValueError('В репликах есть слишком длинное слово или управляющая разметка. Исправьте текст перед расчётом.')
        for chunk in caption_chunks([scene]):chunks.append({**chunk,'scene_index':i})
    if len(chunks)>300:raise ValueError('Слишком много речевых фрагментов. Разделите историю на эпизоды.')
    audio_schema=None
    if chunks:
        if not voice_id or audio_model.get('type')!='text2speech':raise ValueError('Выберите модель озвучки и голос для точных реплик.')
        official=client.read('list_voices',{'source':'official','language':'Russian','pageSize':100,'page':1})
        if voice_id not in {v.get('voiceId') for v in official.get('voices',[])}:raise ValueError('Выберите голос из проверенного русского каталога.')
        audio_schema=schema(client,audio_model)
        if not any(v['name']=='voiceId' for v in audio_schema['fields']):raise ValueError('Выберите модель озвучки с прямым выбором голоса voiceId.')
    operations=[];parts=[]
    for photo in photos.values():operations.append({'kind':'upload','photo':photo})
    for i,scene in enumerate(scenes):
        values={'prompt':scene['prompt'].strip() or payload['brief'],'aspectRatio':payload['format'],
                'duration':scene['duration'],'resolution':payload['resolution'],'generateAudio':False}
        if model['type']=='image2video':values['image']='$photo:'+scene['photo_asset_id']
        args=arguments(model,visual_schema,values)
        amount=estimate(client,model,args['input'],'video');parts.append({'label':f'Видео сцены {i+1}','provider_credits':amount})
        operations.append({'kind':'visual','scene':i,'max_provider_credits':amount,'arguments':{**args,'name':f'LocalOS сцена {i+1}'}})
        for chunk in [v for v in chunks if v['scene_index']==i]:
            audio_args=arguments(audio_model,audio_schema,{'prompt':chunk['text'],'voiceId':voice_id})
            amount=estimate(client,audio_model,audio_args['input'],'text2speech');parts.append({'label':f'Речь сцены {i+1}','provider_credits':amount})
            operations.append({'kind':'speech','scene':i,'text':chunk['text'],'max_provider_credits':amount,
                               'arguments':{**audio_args,'capability':'text2speech','name':f'LocalOS речь {i+1}'}})
    total=sum(Decimal(str(v['provider_credits'])) for v in parts)
    provider_balance=client.account()['available_credits']
    credits=pollo_studio.cost(pricing,total)
    current=pollo_studio.load(cursor,business,identifier);state=pollo_platform.row(cursor)
    if (current['settings_version']!=revision or current['payload_hash']!=payload_hash or state['pricing_version']!=price_version
            or state['grant_revision']!=grant or state['status']!='connected'):
        raise ValueError('Проект, тариф или подключение изменились. Повторите расчёт.')
    for photo in photos.values():
        if photo_snapshot(cursor,business,photo['id'])!=photo:raise ValueError('Фото изменилось. Повторите расчёт.')
    plan={'markup':pollo_studio.VIDEO_MARKUP,'format':payload['format'],'resolution':payload['resolution'],'subtitles':payload['subtitles'],'scenes':scenes,'operations':operations,
          'grant_revision':grant,'pricing_version':price_version,'payload_hash':payload_hash,'project_version':revision,
          'provider_credits':str(total),'provider_available':provider_balance,'credits':credits,'execution_mode':mode()}
    quote={'complete':True,'scope':'complete_video','credits':credits,'markup':pollo_studio.VIDEO_MARKUP,'parts':parts,
           'project_version':revision,'payload_hash':payload_hash,'quote_hash':digest(plan),
           'pricing_source':pricing['source'],'expires_at':(datetime.now(timezone.utc)+timedelta(minutes=15)).isoformat(),
           'excludes':[],'execution_mode':mode(),'service_can_cover':total<=provider_balance,'note':'Речь синтезируется отдельно. При длинной реплике последний кадр удерживается; речь не обрезается. Музыка не включена.'}
    cursor.execute('UPDATE video_generations SET provider_json=%s::jsonb,price_json=%s::jsonb,expires_at=%s,updated_at=NOW() WHERE id=%s',
        (json.dumps({'quote':quote,'execution_plan':plan}),json.dumps({'credits':credits,'provider_units':str(total)}),quote['expires_at'],identifier))
    event(cursor,identifier,'complete_plan_estimated',uid,{'credits':credits,'quote_hash':quote['quote_hash']})
    return quote


def confirm(cursor,business,uid,identifier,data):
    if mode()=='disabled':raise ValueError('Платные действия заблокированы. Заказ не отправлен и кредиты не списаны.')
    authorize(cursor,business,uid,write=True,subscription=True)
    cursor.execute("SELECT pg_advisory_xact_lock(hashtextextended('pollo-execution-admission',0))")
    row=pollo_studio.load(cursor,business,identifier)
    if row['confirmed_at']:
        if row['user_id']!=uid:raise PermissionError()
        return pollo_studio.project(row)
    state=pollo_platform.row(cursor);stored=row['provider_json'];plan=stored.get('execution_plan');quote=stored.get('quote') or {}
    if (not plan or plan.get('markup')!=pollo_studio.VIDEO_MARKUP or not quote.get('complete') or data.get('version')!=row['settings_version']
            or data.get('quote_hash')!=digest(plan) or type(data.get('credits')) is not int or data['credits']!=plan['credits']
            or row['expires_at']<=datetime.now(timezone.utc) or plan['execution_mode']!=mode()
            or plan['payload_hash']!=row['payload_hash'] or plan['pricing_version']!=state['pricing_version']
            or plan['grant_revision']!=state['grant_revision'] or state['status']!='connected'):
        raise ValueError('План или условия изменились. Получите полный расчёт заново.')
    for operation in plan['operations']:
        if operation['kind']=='upload' and photo_snapshot(cursor,business,operation['photo']['id'])!=operation['photo']:
            raise ValueError('Фото изменилось после расчёта.')
    _,owner=pollo_studio.authorize(cursor,business,uid,True)
    if owner!=row['payer_id']:raise ValueError('Владелец кабинета изменился.')
    limits=pollo_studio.quota(cursor,business,owner);global_limits=state['execution_limits_json']
    if (not limits['enabled'] or plan['credits']>min(limits['available_credits'],limits['remaining'])
            or limits['running']>=limits['parallel_limit']):raise ValueError('Недостаточно кредитов или достигнут лимит кабинета.')
    cursor.execute("""SELECT COUNT(*) FILTER(WHERE status NOT IN ('ready','failed')) running,
        COALESCE(SUM((price_json->>'provider_units')::numeric) FILTER(WHERE status NOT IN ('ready','failed')),0) pending,
        COALESCE(SUM((price_json->>'provider_units')::numeric) FILTER(WHERE confirmed_at>=date_trunc('month',NOW())),0) spent
        FROM video_generations WHERE payload_json->>'pipeline'=%s AND confirmed_at IS NOT NULL""",(pollo_studio.PIPELINE,))
    global_usage=_row(cursor,cursor.fetchone())
    if (Decimal(plan['provider_credits'])+global_usage['pending']>Decimal(str(plan['provider_available']))
            or not global_limits.get('enabled') or global_usage['running']>=global_limits.get('parallel_limit',0)
            or global_usage['spent']+Decimal(plan['provider_credits'])>Decimal(str(global_limits.get('monthly_provider_credits',0)))):
        raise ValueError('Достигнут общий лимит видеосервиса. Обратитесь к администратору.')
    reservation=None
    if plan['credits']:
        reserved=reserve_paid_action_credits(cursor,business_id=business,user_id=owner,action_key='video_generation',
            estimated_credits=plan['credits'],idempotency_key='pollo:'+identifier+':'+quote['quote_hash'],metadata={'video_id':identifier})
        if reserved['status']!='reserved':raise ValueError('Не удалось зарезервировать кредиты. Обновите баланс.')
        reservation=reserved['reservation_id']
    job=create_operator_async_job(cursor,user_id=uid,action_id=None,business_id=business,kind='video_generation',
        payload={'video_id':identifier,'pipeline':pollo_studio.PIPELINE},idempotency_key='pollo:'+identifier+':'+quote['quote_hash'],stage='Подготовка сцен')
    for ordinal,operation in enumerate(plan['operations']):
        cursor.execute('INSERT INTO video_pollo_steps(id,video_id,ordinal,kind,input_json) VALUES (%s,%s,%s,%s,%s::jsonb)',
                       (str(uuid.uuid4()),identifier,ordinal,operation['kind'],json.dumps(operation)))
    cursor.execute("""UPDATE video_generations SET status='queued',user_id=%s,confirmed_at=NOW(),job_id=%s,
        reservation_id=%s,billing_status=%s,snapshot_json=jsonb_build_object('execution_mode',%s),updated_at=NOW() WHERE id=%s RETURNING *""",
        (uid,job['id'],reservation,'reserved' if reservation else 'none',mode(),identifier))
    result=_row(cursor,cursor.fetchone());event(cursor,identifier,'execution_confirmed',uid,{'quote_hash':quote['quote_hash']})
    return pollo_studio.project(result)


def process_job(job):
    db=DatabaseManager();c=db.conn.cursor();identifier=job['payload_json']['video_id'];locked=False
    try:
        c.execute('SELECT pg_try_advisory_lock(hashtext(%s)) locked',('video-execute:'+identifier,));locked=bool(c.fetchone()['locked'])
        if not locked:return {'status':'lease_lost'}
        c.execute("SELECT id FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",(job['id'],job['lease_token']))
        if not c.fetchone():return {'status':'lease_lost'}
        row=pollo_studio.load(c,job['business_id'],identifier)
        if row['status'] in {'ready','failed'}:finish_job(c,job,True);db.conn.commit();return {'status':row['status']}
        if row['status']=='reconciling':
            c.execute("UPDATE operator_async_jobs SET status='waiting_for_review',lease_token=NULL,stage='Требуется сверка результата' WHERE id=%s",(job['id'],));db.conn.commit();return {'status':'reconciling'}
        if (row['snapshot_json'].get('execution_mode')=='fixture')!=fixture_mode():
            finish_job(c,job,False,60,'execution_paused');db.conn.commit();return {'status':'queued'}
        _,current_owner,_=authorize(c,row['business_id'],row['user_id'],write=True,subscription=True)
        if current_owner!=row['payer_id']:raise ValueError('payer_changed')
        state=pollo_platform.row(c)
        if state['status']!='connected' or state['grant_revision']!=row['provider_json']['execution_plan']['grant_revision']:
            raise ValueError('shared_connection_changed')
        c.execute("SELECT * FROM video_pollo_steps WHERE video_id=%s AND status<>'ready' ORDER BY ordinal LIMIT 1 FOR UPDATE",(identifier,))
        step=_row(c,c.fetchone())
        if step:
            op=step['input_json']
            if step['status']=='submitting':raise ValueError('provider_result_unknown_no_automatic_retry')
            if step['status'] in {'uncertain','failed'}:raise ValueError('provider_result_requires_review')
            if step['status']=='pending':
                global_limits=state['execution_limits_json']
                limits=pollo_studio.quota(c,row['business_id'],row['payer_id'])
                c.execute("SELECT COALESCE(SUM((price_json->>'provider_units')::numeric),0) spent FROM video_generations WHERE payload_json->>'pipeline'=%s AND confirmed_at>=date_trunc('month',NOW())",(pollo_studio.PIPELINE,))
                total_provider=c.fetchone()['spent']
                if (mode()=='disabled' or not limits['enabled'] or not global_limits.get('enabled')
                        or limits['spent']>limits['monthly_credits']
                        or total_provider>Decimal(str(global_limits.get('monthly_provider_credits',0)))):
                    finish_job(c,job,False,60,'execution_paused');db.conn.commit();return {'status':'queued'}
                content=None
                if step['kind']=='upload':
                    photo=photo_snapshot(c,row['business_id'],op['photo']['id'])
                    if photo!=op['photo']:raise ValueError('scene_photo_changed')
                    content=load_media_file(photo['storage_path'])
                args=json.loads(json.dumps(op.get('arguments',{})))
                image=args.get('input',{}).get('image')
                if image and image.startswith('$photo:'):
                    photo_id=image[len('$photo:'):]
                    c.execute("SELECT receipt_json FROM video_pollo_steps WHERE video_id=%s AND kind='upload' AND status='ready' AND input_json->'photo'->>'id'=%s",(identifier,photo_id))
                    receipt=_row(c,c.fetchone()).get('receipt_json')
                    if not receipt:raise ValueError('photo_upload_receipt_missing')
                    args['input']['image']=receipt['url']
                if step['kind']!='upload':
                    live_reader=read_client(c,db.conn.commit)
                    latest=estimate(live_reader,args,args['input'],'video' if step['kind']=='visual' else 'text2speech')
                    if Decimal(str(latest))!=Decimal(str(op['max_provider_credits'])):raise ValueError('provider_price_changed')
                    if live_reader.account()['available_credits']<latest:raise ValueError('provider_balance_insufficient')
                # Durable intent before an operation without a guaranteed provider
                # idempotency key. A lost receipt never causes an automatic repeat.
                c.execute("UPDATE video_pollo_steps SET status='submitting',started_at=NOW(),updated_at=NOW() WHERE id=%s",(step['id'],))
                c.execute("UPDATE video_generations SET status='processing',submitted_at=COALESCE(submitted_at,NOW()),updated_at=NOW() WHERE id=%s",(identifier,))
                db.conn.commit()
                gateway=provider_factory(c,db.conn.commit)
                receipt=gateway.upload(content,step['id']+'.jpg') if step['kind']=='upload' else gateway.submit(step['kind'],args)
                next_status='ready' if step['kind']=='upload' else 'processing'
                c.execute('UPDATE video_pollo_steps SET status=%s,receipt_json=%s::jsonb,updated_at=NOW() WHERE id=%s',(next_status,json.dumps(receipt),step['id']))
            else:
                gateway=provider_factory(c,db.conn.commit)
                result=gateway.poll(step['receipt_json']['task_id'])
                if result['status']=='failed':
                    c.execute("UPDATE video_pollo_steps SET status='failed' WHERE id=%s",(step['id'],));db.conn.commit()
                    return fail_definitive(c,db,job,row)
                if result['status']=='ready':
                    temporary=tempfile.TemporaryDirectory(prefix='localos-pollo-download-')
                    try:
                        path=os.path.join(temporary.name,'output.bin');gateway.download(result['url'],path)
                        if os.path.getsize(path)>250*1024*1024:raise ValueError('provider_output_too_large')
                        c.execute("SELECT COALESCE(SUM((receipt_json->>'size_bytes')::bigint),0) bytes FROM video_pollo_steps WHERE video_id=%s",(identifier,))
                        if c.fetchone()['bytes']+os.path.getsize(path)>1024*1024*1024:raise ValueError('job_storage_limit')
                        facts=pollo_composition.probe(path)
                        expected='video' if step['kind']=='visual' else 'audio'
                        if not any(v.get('codec_type')==expected for v in facts.get('streams',[])):raise ValueError('wrong_provider_media_type')
                        stored=store_media_path(business_id=row['business_id'],asset_id=step['id'],variant='pollo-source',
                            extension='mp4' if expected=='video' else 'audio',path=path,mime_type='video/mp4' if expected=='video' else 'application/octet-stream')
                        sha=hashlib.sha256(open_bytes(path)).hexdigest()
                        c.execute("UPDATE video_pollo_steps SET status='ready',receipt_json=receipt_json || %s::jsonb,updated_at=NOW() WHERE id=%s",
                                  (json.dumps({'storage_path':stored['storage_path'],'sha256':sha,'size_bytes':os.path.getsize(path)}),step['id']))
                    finally:temporary.cleanup()
            finish_job(c,job,False,0 if fixture_mode() else 5)
            c.execute("SELECT COUNT(*) FILTER(WHERE status='ready') done,COUNT(*) total FROM video_pollo_steps WHERE video_id=%s",(identifier,))
            counts=c.fetchone();progress=round(90*counts['done']/max(1,counts['total']))
            c.execute("UPDATE operator_async_jobs SET progress=%s,stage='Создаём сцены и озвучку' WHERE id=%s",(progress,job['id']))
            db.conn.commit();return {'status':'processing'}
        c.execute("UPDATE video_generations SET status='saving',updated_at=NOW() WHERE id=%s",(identifier,));db.conn.commit()
        c.execute('SELECT * FROM video_pollo_steps WHERE video_id=%s ORDER BY ordinal',(identifier,));steps=[_row(c,v) for v in c.fetchall()]
        temporary=tempfile.TemporaryDirectory(prefix='localos-pollo-export-')
        try:stored=pollo_composition.export(row,steps,temporary.name)
        finally:temporary.cleanup()
        _,current_owner,_=authorize(c,row['business_id'],row['user_id'],write=True,subscription=True)
        if current_owner!=row['payer_id']:raise ValueError('payer_changed')
        # Same wallet lock as all existing LocalOS paid actions.
        c.execute('SELECT pg_advisory_xact_lock(hashtext(%s))',('credit-reservation:'+row['payer_id'],))
        billing=finalize(c,row,True)
        c.execute("UPDATE video_generations SET status='ready',billing_status=%s,storage_json=%s::jsonb,review_status='needs_review',error_code=NULL,updated_at=NOW() WHERE id=%s",(billing,json.dumps(stored),identifier))
        event(c,identifier,'ready',data={'pipeline':pollo_studio.PIPELINE,'execution_mode':mode(),'file_version':stored['content_hash']})
        finish_job(c,job,True);db.conn.commit();return {'status':'ready'}
    except Exception:
        db.conn.rollback()
        # Never retain provider bodies, signed URLs, tokens or arbitrary errors.
        c.execute("UPDATE video_generations SET status='reconciling',error_code='execution_requires_review',updated_at=NOW() WHERE id=%s",(identifier,))
        c.execute("UPDATE video_pollo_steps SET status='uncertain' WHERE video_id=%s AND status='submitting'",(identifier,))
        c.execute("UPDATE operator_async_jobs SET status='waiting_for_review',lease_token=NULL,error_text='Требуется сверка; платный шаг не повторяется',stage='Нужно внимание' WHERE id=%s AND lease_token=%s",(job['id'],job['lease_token']))
        event(c,identifier,'execution_requires_review');db.conn.commit();return {'status':'reconciling'}
    finally:
        db.conn.rollback()
        if locked:c.execute('SELECT pg_advisory_unlock(hashtext(%s))',('video-execute:'+identifier,));db.conn.commit()
        db.close()


def open_bytes(path):
    handle=open(path,'rb')
    try:return handle.read()
    finally:handle.close()


def fail_definitive(c,db,job,row):
    c.execute('SELECT pg_advisory_xact_lock(hashtext(%s))',('credit-reservation:'+row['payer_id'],))
    billing=finalize(c,row,False)
    c.execute("UPDATE video_generations SET status='failed',billing_status=%s,error_code='provider_generation_failed',updated_at=NOW() WHERE id=%s",(billing,row['id']))
    finish_job(c,job,True);event(c,row['id'],'failed');db.conn.commit();return {'status':'failed'}
