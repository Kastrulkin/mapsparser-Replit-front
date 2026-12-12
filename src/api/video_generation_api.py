"""Private video preparation API. No endpoint publishes content."""
import json
import os
from urllib.parse import urlparse

from flask import Blueprint, Response, jsonify, request, send_file, stream_with_context
from itsdangerous import URLSafeTimedSerializer, BadSignature

from core.auth_helpers import require_auth_from_request, session_allows_business, verify_business_write_access
from database_manager import DatabaseManager
from services import video_generation, video_settings
from services.operator_conversations import _row
from services.video_provider import paid_requests_enabled, verify_webhook
from services.video_composition import VIDEO_CAPABILITIES

video_generation_bp = Blueprint('video_generation', __name__, url_prefix='/api/videos')


def file_signer():
    secret = os.getenv('EXTERNAL_AUTH_SECRET_KEY','').strip()
    if not secret:
        raise ValueError('Защищённая выдача файлов ещё не настроена.')
    return URLSafeTimedSerializer(secret,salt='localos-video-file-v1')


def run(handler, *, admin=False, write=False, ticket=False):
    user = require_auth_from_request()
    grant = None
    if ticket and not user and request.args.get('ticket'):
        try:
            grant = file_signer().loads(request.args['ticket'],max_age=300)
            user = {'user_id':grant['user_id']}
        except (BadSignature,ValueError,KeyError,TypeError):
            return jsonify({'error':'Ссылка истекла. Откройте видео заново.'}),401
    if not user:
        return jsonify({'error':'Требуется авторизация.'}),401
    if user.get('session_kind') == 'demo':
        return jsonify({'error':'Видео недоступно в демо-сессии.'}),403
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        uid = user.get('user_id') or user.get('id')
        data = request.get_json(silent=True) or {}
        if not isinstance(data,dict):
            raise ValueError('Ожидается объект параметров.')
        business = request.args.get('business_id') or data.get('business_id')
        if grant and (grant['business_id'] != business or grant['id'] != request.view_args.get('identifier')):
            raise PermissionError()
        if not video_generation.installed(cursor):
            return jsonify({'enabled':False,'orders':[],'reason':'Подготовка видео ещё не установлена.'}),503
        if admin:
            video_settings.authorize(cursor,uid)
        else:
            if not business or not session_allows_business(user,business):
                raise PermissionError()
            video_generation.authorize(cursor,business,uid,write=write)
        result = handler(cursor,business,uid,data)
        db.conn.commit()
        response = result if isinstance(result,Response) else jsonify(result)
        response.headers['Cache-Control'] = 'private, no-store'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        return response
    except PermissionError:
        db.conn.rollback()
        return jsonify({'error':'Нет доступа к видео или бизнесу.'}),403
    except ValueError:
        error = str(__import__('sys').exception())
        db.conn.rollback()
        return jsonify({'error':error}),400
    except Exception:
        db.conn.rollback()
        return jsonify({'error':'Не удалось выполнить действие с видео. Повторите позже.'}),503
    finally:
        db.close()


@video_generation_bp.get('')
def listing():
    def handler(cursor,business,uid,data):
        config = video_settings.settings(cursor)
        cursor.execute("SELECT * FROM video_generations WHERE business_id=%s AND COALESCE(payload_json->>'pipeline','')<>'pollo-studio-v1' ORDER BY created_at DESC LIMIT 100",(business,))
        orders = [video_generation.public(_row(cursor,v)) for v in cursor.fetchall()]
        cursor.execute('''SELECT i.id,i.draft_text,i.updated_at FROM contentplanitems i JOIN contentplans p ON p.id=i.plan_id
            WHERE p.business_id=%s AND COALESCE(i.draft_text,'')<>'' ORDER BY i.updated_at DESC LIMIT 100''',(business,))
        posts = [{'id':v['id'],'text':v['draft_text'],'version':str(v['updated_at'])} for v in cursor.fetchall()]
        cursor.execute('''SELECT id,name,description,price FROM userservices WHERE business_id=%s AND COALESCE(is_active,TRUE)=TRUE ORDER BY name LIMIT 300''',(business,))
        services = [dict(v) for v in cursor.fetchall()]
        cursor.execute("SELECT id,metadata_json->'upload'->>'original_name' name FROM photo_assets WHERE business_id=%s AND source='upload' ORDER BY id LIMIT 300",(business,))
        photos = [{'id':v['id'],'name':v['name'] or 'Фото бизнеса'} for v in cursor.fetchall()]
        cursor.execute('''SELECT u.item_id,u.video_id FROM content_generated_video_usage u WHERE u.business_id=%s AND u.active''',(business,))
        selected = [dict(v) for v in cursor.fetchall()]
        actor,owner,business_row = video_generation.authorize(cursor,business,uid)
        from subscription_manager import build_subscription_capabilities
        access = build_subscription_capabilities(tier=business_row.get('subscription_tier') or '',
            status=business_row.get('subscription_status') or '',subscription_ends_at=business_row.get('subscription_ends_at'))
        can_generate = bool(verify_business_write_access(cursor,business,actor)[0] and access['active'])
        cursor.execute('''SELECT credits_balance-COALESCE((SELECT SUM(reserved_credits-charged_credits-released_credits)
            FROM operatorcreditreservations WHERE user_id=%s AND status='reserved'),0) available FROM users WHERE id=%s''',(owner,owner))
        balance = _row(cursor,cursor.fetchone()).get('available',0)
        return {'enabled':video_generation.admission(config,business),'paid_requests_enabled':paid_requests_enabled(),
                'orders':orders,'posts':posts,'services':services,'photos':photos,'selected':selected,'available_credits':balance,
                'capabilities':VIDEO_CAPABILITIES,'scenarios':video_generation.SCENARIOS,
                'can_configure':bool(actor.get('is_superadmin')),'can_generate':can_generate}
    return run(handler)


@video_generation_bp.post('/quotes')
def quote():
    return run(video_generation.quote,write=True)


@video_generation_bp.get('/<identifier>')
def detail(identifier):
    def handler(cursor,business,uid,data):
        row = video_generation.load(cursor,business,identifier)
        result = video_generation.public(row,True)
        result['source_changed'] = video_generation.review_context(cursor,row) != video_settings.digest(
            {'source':row['source_json'],'context':row['snapshot_json']['context']})
        return result
    return run(handler)


@video_generation_bp.post('/<identifier>/confirm')
def confirm(identifier):
    return run(lambda c,b,u,d:video_generation.confirm(c,b,u,identifier,d),write=True)


@video_generation_bp.post('/<identifier>/review')
def review(identifier):
    def handler(cursor,business,uid,data):
        row = video_generation.load(cursor,business,identifier,True)
        if row['status'] != 'ready' or data.get('file_version') != row['storage_json'].get('content_hash'):
            raise ValueError('Версия видео изменилась или ещё не готова.')
        if data.get('decision') not in {'approved','rejected'}:
            raise ValueError('Укажите решение после просмотра.')
        context_hash = video_generation.review_context(cursor,row)
        cursor.execute('''UPDATE video_generations SET review_status=%s,reviewed_by=%s,reviewed_at=NOW(),
            review_context_hash=%s,updated_at=NOW() WHERE id=%s RETURNING *''',(data['decision'],uid,context_hash,identifier))
        updated = _row(cursor,cursor.fetchone())
        video_generation.event(cursor,identifier,'reviewed',uid,{'decision':data['decision'],'file_version':row['storage_json']['content_hash'],'context_hash':context_hash})
        return video_generation.public(updated,True)
    return run(handler,write=True)


@video_generation_bp.post('/<identifier>/attach')
def attach(identifier):
    return run(lambda c,b,u,d:video_generation.attach(c,b,u,identifier,d),write=True)


def file_response(info):
    from services.media_file_storage import media_upload_root, _s3_client
    path = info['storage_path']
    if not path.startswith('s3://'):
        root = os.path.realpath(media_upload_root())
        if os.path.commonpath([root,os.path.realpath(path)]) != root:
            raise PermissionError()
        extension = {'video/mp4':'mp4','image/jpeg':'jpg','application/x-subrip':'srt','audio/wav':'wav'}.get(info['mime_type'],'bin')
        return send_file(path,mimetype=info['mime_type'],conditional=True,
                         as_attachment=request.args.get('download') == '1',download_name='localos-video.'+extension)
    parsed = urlparse(path)
    arguments = {'Bucket':parsed.netloc,'Key':parsed.path.lstrip('/')}
    requested = request.headers.get('Range')
    if requested:
        import re
        if not re.fullmatch(r'bytes=\d*-\d*',requested) or requested == 'bytes=-':
            return Response(status=416)
        arguments['Range'] = requested
    result = _s3_client().get_object(**arguments)
    body = result['Body']
    def chunks():
        try:
            for chunk in body.iter_chunks(1024*1024):
                yield chunk
        finally:
            body.close()
    response = Response(stream_with_context(chunks()),status=206 if requested else 200,mimetype=info['mime_type'])
    response.headers['Accept-Ranges'] = 'bytes'
    response.headers['Content-Length'] = str(result['ContentLength'])
    if result.get('ContentRange'):
        response.headers['Content-Range'] = result['ContentRange']
    if request.args.get('download') == '1':
        extension = {'video/mp4':'mp4','image/jpeg':'jpg','application/x-subrip':'srt','audio/wav':'wav'}.get(info['mime_type'],'bin')
        response.headers['Content-Disposition'] = 'attachment; filename="localos-video.'+extension+'"'
    return response


@video_generation_bp.get('/<identifier>/file')
def file(identifier):
    def handler(cursor,business,uid,data):
        row = video_generation.load(cursor,business,identifier)
        variant = request.args.get('variant','original')
        if row['status'] != 'ready' or variant not in {'original','thumb','subtitles','narration'} or variant not in row['storage_json']:
            raise ValueError('Файл ещё не готов.')
        return file_response(row['storage_json'][variant])
    return run(handler,ticket=True)


@video_generation_bp.get('/<identifier>/file-access')
def file_access(identifier):
    def handler(cursor,business,uid,data):
        row = video_generation.load(cursor,business,identifier)
        if row['status'] != 'ready':
            raise ValueError('Видео ещё не готово.')
        token = file_signer().dumps({'user_id':uid,'business_id':business,'id':identifier})
        from urllib.parse import urlencode
        url = '/api/videos/' + identifier + '/file?' + urlencode({'business_id':business,'ticket':token})
        return {'url':url,'thumbnail_url':url + '&variant=thumb','subtitles_url':url+'&variant=subtitles&download=1','expires_in':300}
    return run(handler)


@video_generation_bp.route('/settings',methods=['GET','PUT'])
def admin_settings():
    return run(lambda c,b,u,d:video_settings.save_settings(c,u,d) if request.method=='PUT' else video_settings.settings(c),admin=True)


@video_generation_bp.get('/statistics')
def statistics():
    def handler(cursor,business,uid,data):
        cursor.execute('''SELECT status,billing_status,COUNT(*) count,SUM((price_json->>'external_rub')::numeric) estimated_rub,
            COUNT(*) FILTER(WHERE confirmed_at<NOW()-INTERVAL '30 minutes' AND status NOT IN ('ready','failed')) stalled,
            COUNT(*) FILTER(WHERE confirmed_at<NOW()-INTERVAL '24 hours' AND status NOT IN ('ready','failed')) needs_attention
            FROM video_generations WHERE confirmed_at IS NOT NULL GROUP BY status,billing_status''')
        groups = [dict(v) for v in cursor.fetchall()]
        cursor.execute('''SELECT id,business_id,status,error_code,confirmed_at,provider_json,
            (price_json->>'credits')::integer credits FROM video_generations
            WHERE status IN ('reconciling','retry_wait') OR (confirmed_at<NOW()-INTERVAL '30 minutes'
            AND status NOT IN ('ready','failed')) ORDER BY confirmed_at LIMIT 100''')
        return {'groups':groups,'attention':[dict(v) for v in cursor.fetchall()]}
    return run(handler,admin=True)


@video_generation_bp.post('/<identifier>/resolve-failure')
def resolve(identifier):
    def handler(cursor,business,uid,data):
        from services.video_jobs import fail_order
        business = data.get('business_id')
        if data.get('confirm_no_deliverable') is not True or not str(data.get('reason','')).strip():
            raise ValueError('Подтвердите отсутствие доставляемого результата и укажите причину.')
        cursor.execute('SELECT pg_try_advisory_xact_lock(hashtext(%s)) locked',('video-execute:' + identifier,))
        if not _row(cursor,cursor.fetchone())['locked']:
            raise ValueError('Заказ обрабатывается. Повторите после завершения шага.')
        row = video_generation.load(cursor,business,identifier,True)
        if row['status'] not in {'reconciling','retry_wait'}:
            raise ValueError('Решение доступно только для заказа на сверке.')
        fail_order(cursor,row,'manual_resolution:' + str(data['reason'])[:200])
        video_generation.event(cursor,identifier,'failure_resolved',uid,{'reason':str(data['reason'])[:200]})
        cursor.execute("UPDATE operator_async_jobs SET status='completed',lease_token=NULL,completed_at=NOW() WHERE id=%s",(row['job_id'],))
        return {'resolved':True}
    return run(handler,admin=True)


@video_generation_bp.post('/webhook')
def webhook():
    request.max_content_length = 65536
    raw = request.get_data()
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        config = video_settings.settings(cursor,secrets=True)
        if not verify_webhook(raw,request.headers.get('Vaideo-Signature',''),config['webhook_secret']):
            return jsonify({'error':'Invalid signature'}),401
        event = json.loads(raw)
        identifier = event.get('data',{}).get('id')
        if event.get('type') not in {'video.completed','video.failed'} or not isinstance(identifier,str):
            return jsonify({'error':'Invalid event'}),400
        # Notification only wakes the existing job; authenticated polling remains
        # authoritative and repeated callbacks have no financial side effects.
        cursor.execute('''UPDATE operator_async_jobs SET next_attempt_at=NOW() WHERE status='queued' AND id IN
            (SELECT job_id FROM video_generations WHERE provider_id=%s AND status NOT IN ('ready','failed'))''',(identifier,))
        db.conn.commit()
        return jsonify({'received':True})
    except (ValueError,TypeError,AttributeError):
        db.conn.rollback()
        return jsonify({'error':'Invalid event'}),400
    finally:
        db.close()
