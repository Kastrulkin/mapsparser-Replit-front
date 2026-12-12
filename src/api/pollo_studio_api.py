"""Shared Pollo preparation API. No generation, upload-to-Pollo or export route."""
import os
import sys

from flask import Blueprint, Response, jsonify, request
from core.auth_helpers import require_auth_from_request, session_allows_business
from database_manager import DatabaseManager
from services import pollo_studio, pollo_platform, pollo_execution
from services.pollo_mcp import PolloError

pollo_studio_bp = Blueprint('pollo_studio',__name__,url_prefix='/api/videos/studio')


@pollo_studio_bp.after_request
def private_response(response):
    response.headers['Cache-Control']='private, no-store'
    response.headers['X-Content-Type-Options']='nosniff'
    return response


def run(operation,administrative=False):
    if os.getenv('POLLO_STUDIO_ENABLED','').lower() not in {'1','true'}:
        return jsonify({'error':'Видеостудия пока не включена.','code':'disabled'}),503
    actor = require_auth_from_request()
    if not actor and request.method=='GET' and request.path.endswith('/file') and request.args.get('ticket'):
        from api.video_generation_api import file_signer
        from itsdangerous import BadSignature
        try:
            grant=file_signer().loads(request.args['ticket'],max_age=300)
            if grant['id']!=request.view_args.get('identifier') or grant['business_id']!=request.args.get('business_id'):
                raise ValueError()
            actor={'user_id':grant['user_id']}
        except (BadSignature,ValueError,KeyError):
            return jsonify({'error':'Ссылка истекла. Откройте ролик заново.'}),401
    if not actor or actor.get('session_kind')=='demo':
        return jsonify({'error':'Требуется авторизация.'}),401
    uid = actor.get('user_id') or actor.get('id')
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        data = request.args if request.method=='GET' else (request.form if request.mimetype=='multipart/form-data' else request.get_json(silent=True))
        if data is None:
            data = {}
        if not hasattr(data,'get'):
            raise ValueError('Ожидается объект параметров.')
        business = data.get('business_id')
        if administrative:
            pollo_platform.admin(cursor,uid)
        elif not isinstance(business,str) or not business or not session_allows_business(actor,business):
            raise PermissionError()
        result = operation(cursor,business,uid,data,db.conn.commit)
        db.conn.commit()
        response = result if isinstance(result,Response) else jsonify(result)
        response.headers['Cache-Control']='private, no-store'
        response.headers['X-Content-Type-Options']='nosniff'
        return response
    except PermissionError:
        db.conn.rollback()
        return jsonify({'error':'Нет доступа к этому проекту или действию.'}),403
    except PolloError:
        db.conn.rollback()
        return jsonify({'error':'Не удалось прочитать Pollo. Обновите подключение или повторите проверку.','code':sys.exception().code}),400
    except ValueError:
        db.conn.rollback()
        return jsonify({'error':str(sys.exception())}),400
    except Exception:
        db.conn.rollback()
        return jsonify({'error':'Видеостудия временно недоступна.'}),503
    finally:
        db.close()


@pollo_studio_bp.get('')
def listing():
    return run(lambda c,b,u,d,commit:pollo_studio.listing(c,b,u))


@pollo_studio_bp.post('/projects')
def create():
    return run(lambda c,b,u,d,commit:pollo_studio.save(c,b,u,d))


@pollo_studio_bp.route('/projects/<identifier>',methods=['GET','PUT'])
def project(identifier):
    def operation(c,b,u,d,commit):
        if request.method=='PUT':
            return pollo_studio.save(c,b,u,d,identifier)
        pollo_studio.authorize(c,b,u)
        return pollo_studio.project(pollo_studio.load(c,b,identifier))
    return run(operation)


@pollo_studio_bp.post('/projects/<identifier>/estimate')
def estimate(identifier):
    return run(lambda c,b,u,d,commit:pollo_studio.quote(c,b,u,identifier,d,commit))


@pollo_studio_bp.post('/projects/<identifier>/confirm')
def confirm(identifier):
    return run(lambda c,b,u,d,commit:pollo_execution.confirm(c,b,u,identifier,d))


@pollo_studio_bp.post('/projects/<identifier>/plan')
def full_plan(identifier):
    return run(lambda c,b,u,d,commit:pollo_execution.build_plan(c,b,u,identifier,d,commit))


@pollo_studio_bp.get('/projects/<identifier>/file-access')
def file_access(identifier):
    def operation(c,b,u,d,commit):
        pollo_studio.authorize(c,b,u)
        row=pollo_studio.load(c,b,identifier)
        if row['status']!='ready':raise ValueError('Ролик ещё не готов.')
        from api.video_generation_api import file_signer
        from urllib.parse import urlencode
        ticket=file_signer().dumps({'id':identifier,'business_id':b,'user_id':u,'version':row['storage_json']['content_hash']})
        url='/api/videos/studio/projects/'+identifier+'/file?'+urlencode({'business_id':b,'ticket':ticket})
        return {'url':url,'thumbnail_url':url+'&variant=thumb','subtitles_url':url+'&variant=subtitles&download=1' if 'subtitles' in row['storage_json'] else None}
    return run(operation)


@pollo_studio_bp.get('/projects/<identifier>/file')
def file(identifier):
    def operation(c,b,u,d,commit):
        pollo_studio.authorize(c,b,u)
        row=pollo_studio.load(c,b,identifier);variant=request.args.get('variant','original')
        if row['status']!='ready' or variant not in {'original','thumb','subtitles'} or variant not in row['storage_json']:
            raise ValueError('Файл ещё не готов.')
        if request.args.get('ticket'):
            from api.video_generation_api import file_signer
            grant=file_signer().loads(request.args['ticket'],max_age=300)
            if grant['version']!=row['storage_json']['content_hash']:raise PermissionError()
        from api.video_generation_api import file_response
        return file_response(row['storage_json'][variant])
    return run(operation)


@pollo_studio_bp.post('/projects/<identifier>/resume')
def resume(identifier):
    def operation(c,b,u,d,commit):
        pollo_studio.authorize(c,b,u,True);row=pollo_studio.load(c,b,identifier)
        if row['status']!='reconciling':raise ValueError('Возобновление доступно только после остановки на проверку.')
        c.execute("SELECT 1 FROM video_pollo_steps WHERE video_id=%s AND status IN ('uncertain','submitting','failed')",(identifier,))
        if c.fetchone():raise ValueError('Есть операция с неизвестным или неуспешным исходом. Автоматический повтор запрещён.')
        c.execute("UPDATE video_generations SET status='queued',error_code=NULL WHERE id=%s",(identifier,))
        c.execute("UPDATE operator_async_jobs SET status='queued',next_attempt_at=NOW(),error_text=NULL WHERE id=%s AND status='waiting_for_review'",(row['job_id'],))
        return {'status':'queued'}
    return run(operation)


@pollo_studio_bp.route('/admin/execution-limits',methods=['GET','PUT'])
def execution_limits():
    def operation(c,b,u,d,commit):
        if request.method=='PUT':
            config=d.get('limits',{})
            if (type(config.get('enabled')) is not bool or type(config.get('parallel_limit')) is not int
                    or not 1<=config['parallel_limit']<=10 or type(config.get('monthly_provider_credits')) is not int
                    or not 0<=config['monthly_provider_credits']<=1000000):raise ValueError('Некорректный общий бюджет.')
            pollo_platform.lock(c);previous=pollo_platform.row(c)['execution_limits_json']
            if d.get('version')!=previous.get('version',0):raise ValueError('Общий бюджет изменился. Обновите настройки.')
            config={k:config[k] for k in ('enabled','parallel_limit','monthly_provider_credits')}
            config['version']=previous.get('version',0)+1
            c.execute("UPDATE pollo_platform_connection SET execution_limits_json=%s::jsonb WHERE id='shared'",(__import__('json').dumps(config),))
        return pollo_platform.row(c)['execution_limits_json']
    return run(operation,True)


@pollo_studio_bp.post('/projects/<identifier>/resolve-failure')
def resolve_failure(identifier):
    def operation(c,b,u,d,commit):
        pollo_platform.admin(c,u)
        if d.get('confirm_no_deliverable') is not True or not isinstance(d.get('reason'),str) or not 3<=len(d['reason'])<=400:
            raise ValueError('Подтвердите отсутствие результата и укажите причину после сверки внешней задачи.')
        c.execute('SELECT pg_try_advisory_xact_lock(hashtext(%s)) locked',('video-execute:'+identifier,))
        if not c.fetchone()['locked']:raise ValueError('Заказ ещё обрабатывается.')
        row=pollo_studio.load(c,b,identifier)
        if row['status']!='reconciling':raise ValueError('Закрытие доступно только для заказа на сверке.')
        c.execute('SELECT pg_advisory_xact_lock(hashtext(%s))',('credit-reservation:'+row['payer_id'],))
        from services.video_jobs import finalize
        billing=finalize(c,row,False)
        c.execute("UPDATE video_generations SET status='failed',billing_status=%s,error_code='manually_resolved',updated_at=NOW() WHERE id=%s",(billing,identifier))
        c.execute("UPDATE operator_async_jobs SET status='completed',completed_at=NOW(),lease_token=NULL WHERE id=%s",(row['job_id'],))
        from services.video_generation import event
        event(c,identifier,'manual_failure_resolution',u,{'reason':d['reason']})
        return {'status':'failed'}
    return run(operation)


@pollo_studio_bp.post('/admin/catalog')
def catalog():
    return run(lambda c,b,u,d,commit:pollo_platform.refresh_catalog(c,u,commit),True)


@pollo_studio_bp.post('/admin/oauth/start')
def oauth_start():
    def operation(c,b,u,d,commit):
        result = pollo_platform.begin(c,u)
        # Cookie set outside transaction wrapper below.
        return result
    response = run(operation,True)
    if isinstance(response,tuple) or response.status_code!=200:
        return response
    result = response.get_json()
    binding,secure = result.pop('binding_cookie'),result.pop('secure_cookie')
    response.set_data(__import__('json').dumps(result))
    response.set_cookie('localos_pollo_oauth',binding,max_age=600,httponly=True,secure=secure,
                        samesite='Lax',path='/api/videos/pollo/oauth/callback')
    return response


@pollo_studio_bp.post('/admin/disconnect')
def disconnect():
    return run(lambda c,b,u,d,commit:pollo_platform.disconnect(c,u),True)


@pollo_studio_bp.route('/admin/pricing',methods=['GET','PUT'])
def pricing():
    def operation(c,b,u,d,commit):
        if request.method=='PUT':
            config = d.get('pricing')
            if not isinstance(config,dict) or set(config)!={'provider_credit_rub','local_credit_rub','extra_rub','source','valid_until'}:
                raise ValueError('Заполните параметры тарифа и источник.')
            pollo_studio.cost(config,1)
            pollo_platform.lock(c)
            if d.get('version')!=pollo_platform.row(c)['pricing_version']:
                raise ValueError('Тариф изменился. Обновите экран.')
            c.execute("UPDATE pollo_platform_connection SET pricing_json=%s::jsonb,pricing_version=pricing_version+1 WHERE id='shared'",(__import__('json').dumps(config),))
        state = pollo_platform.row(c)
        return {'pricing':state['pricing_json'],'version':state['pricing_version'],'markup':10}
    return run(operation,True)


@pollo_studio_bp.put('/admin/limits')
def limits():
    return run(lambda c,b,u,d,commit:pollo_studio.set_limits(c,u,d.get('business_id'),d),True)


@pollo_studio_bp.post('/photos')
def upload():
    request.max_content_length=11*1024*1024
    def operation(c,b,u,d,commit):
        _,owner=pollo_studio.authorize(c,b,u,True)
        if not pollo_studio.quota(c,b,owner)['enabled']:
            raise ValueError('Подготовка видео выключена для этого кабинета.')
        if d.get('rights_confirmed')!='true' or 'file' not in request.files:
            raise ValueError('Выберите фото и подтвердите право его использования.')
        from services.media_intelligence import create_uploaded_photo_asset
        uploaded=request.files['file']
        content=uploaded.read(10*1024*1024+1)
        if not content or len(content)>10*1024*1024:
            raise ValueError('Выберите фото до 10 МБ.')
        from PIL import Image
        import io
        try:
            image=Image.open(io.BytesIO(content))
            if image.width*image.height>40_000_000:
                raise ValueError('Фото слишком большое по разрешению.')
            image.verify()
        except (OSError,Image.DecompressionBombError):
            raise ValueError('Файл не является корректным изображением.') from None
        photo=create_uploaded_photo_asset(c,business_id=b,user_id=u,content=content,
              original_name=uploaded.filename or 'photo',mime_type=uploaded.mimetype or '',metadata={'consent':'video_material_rights_confirmed'})
        return {'id':photo['id'],'name':uploaded.filename or 'Фото бизнеса'}
    return run(operation)


@pollo_studio_bp.get('/photos/<identifier>')
def photo(identifier):
    def operation(c,b,u,d,commit):
        pollo_studio.authorize(c,b,u)
        c.execute("SELECT storage_key FROM photo_assets WHERE id=%s AND business_id=%s AND source='upload'",(identifier,b))
        photo=c.fetchone()
        if not photo:
            raise PermissionError()
        from services.media_file_storage import load_media_file
        content=load_media_file(photo['storage_key'])
        if content is None:
            raise ValueError('Оригинал фото недоступен.')
        from PIL import Image
        import io
        image=Image.open(io.BytesIO(content))
        if image.width*image.height>40_000_000:
            raise ValueError('Фото слишком большое по разрешению.')
        image.thumbnail((640,640)); image=image.convert('RGB')
        output=io.BytesIO(); image.save(output,format='JPEG')
        return Response(output.getvalue(),mimetype='image/jpeg')
    return run(operation)
