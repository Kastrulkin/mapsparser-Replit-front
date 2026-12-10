"""Existing outreach API extension: read history, configure routing, enqueue reads."""
import json
import uuid
from flask import jsonify, request, redirect
from pg_db_utils import get_db_connection
from psycopg2.extras import Json
from services import outreach_mail_history as history
from services import outreach_gmail_reader as gmail


def register_mail_routes(bp):
    def auth():
        from api.content_plans_api import _require_auth
        user,error=_require_auth()
        if error:return None,error
        if user.get('demo_mode') or user.get('session_kind')=='demo' or user.get('impersonation'):
            return None,(jsonify(error='Живые почтовые операции недоступны в демонстрации'),403)
        return user,None

    def scope(data):
        kind=data.get('scope_type','business');business=data.get('business_id') or None
        history.scope_key(kind,business)
        return kind,business

    def run(operation):
        user,error=auth()
        if error:return error
        from core.auth_helpers import session_allows_business
        data=(request.get_json(silent=True) or {}) if request.method=='POST' else request.args
        if request.method=='POST' and not isinstance(data,dict):return jsonify(error='Ожидается объект запроса'),400
        business=data.get('business_id') if hasattr(data,'get') else None
        if business and not session_allows_business(user,business):
            return jsonify(error='Нет доступа в этой сессии'),403
        if user.get('_session_scope') and not business:
            return jsonify(error='Для этой сессии требуется кабинет'),403
        conn=get_db_connection()
        try:
            result=operation(conn.cursor(),user)
            conn.commit()
            response=jsonify(result);response.headers['Cache-Control']='no-store'
            return response
        except PermissionError:
            conn.rollback();return jsonify(error='Нет доступа к переписке'),403
        except (ValueError,TypeError) as exc:
            conn.rollback();return jsonify(error={
                'gmail_oauth_configuration_missing':'Подключение Google для чтения почты ещё не настроено администратором.',
                'gmail_authorization_required':'Подключите чтение Gmail заново.',
                'gmail_read_permission_missing':'Google не предоставил доступ на чтение Gmail. Повторите подключение.',
                'gmail_mailbox_identity_mismatch':'Выберите тот же Gmail-ящик, который подключён для этой переписки.',
                'label_already_routed':'Этот ярлык уже закреплён за другим кабинетом. Сначала разрешите конфликт.',
                'mail_conflict_needs_existing_scope':'Ветка уже сохранена в другом кабинете. Исправьте ярлыки в Gmail или подтвердите прежний кабинет. Автоматический перенос истории заблокирован.',
            }.get(str(exc),'Не удалось выполнить почтовую операцию. Обновите данные и проверьте подключение.'),reason_code=str(exc)[:100]),400
        except Exception:
            conn.rollback();return jsonify(error='Почтовая история временно недоступна',reason_code='mail_history_unavailable'),503
        finally:conn.close()

    @bp.get('/api/outreach/mail/conversations')
    def mail_conversations():
        def operation(cursor,user):
            kind,business=scope(request.args);history.authorize_scope(cursor,user['user_id'],kind,business)
            limit=max(1,min(100,int(request.args.get('limit',50))));offset=max(0,min(10000,int(request.args.get('offset',0))))
            return history.list_threads(cursor,kind,business,request.args.get('workstream_id') or None,limit,offset)
        return run(operation)

    @bp.get('/api/outreach/mail/conversations/<identifier>')
    def mail_conversation(identifier):
        def operation(cursor,user):
            kind,business=scope(request.args);history.authorize_scope(cursor,user['user_id'],kind,business)
            return history.thread_detail(cursor,identifier,kind,business)
        return run(operation)

    @bp.post('/api/outreach/mail/conversations/<identifier>/bind')
    def bind_mail_conversation(identifier):
        def operation(cursor,user):
            data=request.get_json(silent=True) or {};kind,business=scope(data)
            history.authorize_scope(cursor,user['user_id'],kind,business,write=True)
            history.thread_detail(cursor,identifier,kind,business)
            cursor.execute('SELECT * FROM lead_workstreams WHERE id=%s',(data.get('workstream_id'),))
            workstream=dict(cursor.fetchone() or {})
            if not workstream or (kind=='business' and (workstream.get('client_business_id')!=business or workstream['workstream_type']!='client_partnership')) or (kind=='platform' and (workstream.get('client_business_id') is not None or workstream['workstream_type']!='localos_sales')):
                raise PermissionError()
            cursor.execute("SELECT * FROM outreach_mail_threads WHERE id=%s AND status='unlinked' FOR UPDATE",(identifier,))
            thread=dict(cursor.fetchone() or {})
            if not thread:raise ValueError('thread_binding_changed')
            cursor.execute("UPDATE outreach_mail_threads SET workstream_id=%s,lead_id=%s,status='active',updated_at=NOW() WHERE id=%s",(workstream['id'],workstream['lead_id'],identifier))
            thread.update(workstream_id=workstream['id'],lead_id=workstream['lead_id'])
            cursor.execute('SELECT * FROM outreach_mail_messages WHERE thread_id=%s ORDER BY occurred_at,provider_message_id',(identifier,))
            for message in cursor.fetchall():
                history.project_message(cursor,thread,dict(message),{'classification':message['classification'],'is_human':message['is_human'],'stops_campaign':message['is_human'],'confidence':1})
            return {'success':True}
        return run(operation)

    @bp.get('/api/outreach/mail/workstreams')
    def mail_workstreams():
        def operation(cursor,user):
            kind,business=scope(request.args);history.authorize_scope(cursor,user['user_id'],kind,business)
            text=str(request.args.get('q') or '').strip()
            if len(text)<2:return {'items':[]}
            cursor.execute("""SELECT w.id,l.name FROM lead_workstreams w JOIN prospectingleads l ON l.id=w.lead_id
                WHERE ((%s='business' AND w.client_business_id=%s AND w.workstream_type='client_partnership') OR
                  (%s='platform' AND w.client_business_id IS NULL AND w.workstream_type='localos_sales'))
                  AND l.name ILIKE %s ORDER BY l.name,w.id LIMIT 20""",(kind,business,kind,'%'+text[:100]+'%'))
            return {'items':[dict(row) for row in cursor.fetchall()]}
        return run(operation)

    @bp.post('/api/outreach/mail/conflicts/<identifier>/resolve')
    def mail_resolve_conflict(identifier):
        def operation(cursor,user):
            history.authorize_scope(cursor,user['user_id'],'platform',None,write=True)
            data=request.get_json(silent=True) or {};kind,business=scope(data)
            history.authorize_scope(cursor,user['user_id'],kind,business,write=True)
            if data.get('confirm') is not True:raise ValueError('mail_resolution_confirmation_required')
            cursor.execute("SELECT * FROM outreach_mail_threads WHERE id=%s AND status='conflict' FOR UPDATE",(identifier,))
            thread=dict(cursor.fetchone() or {})
            if not thread or thread['updated_at'].isoformat()!=str(data.get('expected_updated_at')):raise ValueError('mail_conflict_changed')
            cursor.execute('''SELECT 1 FROM outreach_mail_routes WHERE sender_account_id=%s AND active=TRUE
                AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s''',(thread['sender_account_id'],kind,business))
            if not cursor.fetchone():raise PermissionError()
            if thread.get('scope_type') and (thread['scope_type'],thread.get('business_id'))!=(kind,business):
                raise ValueError('mail_conflict_needs_existing_scope')
            cursor.execute('''UPDATE outreach_mail_threads SET scope_type=%s,business_id=%s,
                manual_scope=TRUE,status=CASE WHEN workstream_id IS NULL THEN 'unlinked' ELSE 'active' END,
                history_complete=FALSE,conflict_reason=NULL,updated_at=NOW() WHERE id=%s''',
                (kind,business,identifier))
            cursor.execute("UPDATE outreach_mail_connections SET version=version+1,checkpoint_json='{}'::jsonb WHERE sender_account_id=%s",(thread['sender_account_id'],))
            cursor.execute('''INSERT INTO outreach_sender_account_events(id,sender_account_id,event_type,actor_id,payload_json,created_at)
                VALUES (%s,%s,'mail_scope_resolution',%s,%s,NOW())''',
                (str(uuid.uuid4()),thread['sender_account_id'],user['user_id'],Json({'thread_id':identifier,
                 'old_scope':thread.get('scope_type'),'old_business_id':thread.get('business_id'),'scope_type':kind,'business_id':business})))
            return {'success':True,'needs_binding':True}
        return run(operation)

    @bp.get('/api/outreach/mail/sources')
    def mail_sources():
        def operation(cursor,user):
            kind,business=scope(request.args);actor=history.authorize_scope(cursor,user['user_id'],kind,business)
            try:
                history.authorize_scope(cursor,user['user_id'],kind,business,write=True)
                can_write=True
            except PermissionError:
                can_write=False
            return history.list_sources(cursor,kind,business,actor['is_superadmin'],can_write)
        return run(operation)

    @bp.get('/api/outreach/mail/sources/<sender_id>/labels')
    def mail_labels(sender_id):
        def operation(cursor,user):
            history.authorize_sender(cursor,sender_id,user['user_id'])
            cursor.execute('SELECT * FROM outreach_mail_connections WHERE sender_account_id=%s AND read_enabled=TRUE',(sender_id,))
            connection=cursor.fetchone()
            if not connection:raise gmail.GmailReadError('gmail_authorization_required')
            return {'labels':[{'id':r['id'],'name':r['name']} for r in gmail.GmailReader.connected(dict(connection)).labels() if r.get('type')=='user']}
        return run(operation)

    @bp.post('/api/outreach/mail/sources/<sender_id>/connect')
    def mail_connect(sender_id):
        def operation(cursor,user):
            history.authorize_sender(cursor,sender_id,user['user_id'])
            return {'url':gmail.begin(cursor,sender_id,user['user_id']),'scope':'gmail.readonly'}
        return run(operation)

    @bp.get('/api/outreach/gmail/oauth/callback')
    def gmail_callback():
        return gmail_callback_response()

    @bp.post('/api/outreach/mail/sources/<sender_id>/routes')
    def mail_route(sender_id):
        def operation(cursor,user):
            sender=history.authorize_sender(cursor,sender_id,user['user_id']);data=request.get_json(silent=True) or {};kind,business=scope(data)
            history.authorize_scope(cursor,user['user_id'],kind,business,write=True)
            if sender['scope_type']=='business' and (kind!='business' or sender.get('business_id')!=business):raise PermissionError()
            cursor.execute('SELECT * FROM outreach_mail_connections WHERE sender_account_id=%s AND read_enabled=TRUE FOR UPDATE',(sender_id,))
            connection=cursor.fetchone()
            if not connection:raise gmail.GmailReadError('gmail_authorization_required')
            labels=gmail.GmailReader.connected(dict(connection)).labels()
            label=next((r for r in labels if r['id']==data.get('label_id') and r.get('type')=='user'),None)
            if not label:raise ValueError('gmail_label_not_found')
            cursor.execute('SELECT * FROM outreach_mail_routes WHERE sender_account_id=%s AND label_id=%s',(sender_id,label['id']))
            old=dict(cursor.fetchone() or {})
            if old and (old['scope_type'],old.get('business_id'))!=(kind,business):raise ValueError('label_already_routed')
            cursor.execute('''INSERT INTO outreach_mail_routes(id,sender_account_id,label_id,label_name,scope_type,business_id)
                VALUES (%s,%s,%s,%s,%s,%s) ON CONFLICT(sender_account_id,label_id) DO UPDATE SET
                label_name=EXCLUDED.label_name,active=TRUE,updated_at=NOW()''',
                (str(uuid.uuid4()),sender_id,label['id'],label['name'],kind,business))
            cursor.execute("UPDATE outreach_mail_connections SET version=version+1,checkpoint_json='{}'::jsonb,updated_at=NOW() WHERE sender_account_id=%s",(sender_id,))
            return {'success':True,'label_id':label['id'],'label_name':label['name']}
        return run(operation)

    @bp.post('/api/outreach/mail/sources/<sender_id>/sync')
    def mail_sync(sender_id):
        def operation(cursor,user):
            data=request.get_json(silent=True) or {};kind,business=scope(data)
            history.authorize_scope(cursor,user['user_id'],kind,business,write=True)
            cursor.execute('''SELECT 1 FROM outreach_mail_routes WHERE sender_account_id=%s AND active=TRUE
                AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s''',(sender_id,kind,business))
            if not cursor.fetchone():raise PermissionError()
            cursor.execute('UPDATE outreach_mail_routes SET import_enabled=TRUE WHERE sender_account_id=%s AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s AND active=TRUE',(sender_id,kind,business))
            cursor.execute('UPDATE outreach_mail_connections SET auto_sync_enabled=TRUE WHERE sender_account_id=%s AND read_enabled=TRUE',(sender_id,))
            cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))',('mail-job:'+sender_id+history.scope_key(kind,business),))
            cursor.execute('''SELECT id,user_id FROM operator_async_jobs WHERE kind='outreach_mail_sync'
                AND status IN ('queued','running') AND payload_json->>'sender_account_id'=%s
                AND payload_json->>'scope_key'=%s LIMIT 1''',(sender_id,history.scope_key(kind,business)))
            existing=cursor.fetchone()
            if existing:return {'status':'queued'}
            from services.operator_async_jobs import create_operator_async_job
            job=create_operator_async_job(cursor,user_id=user['user_id'],business_id=business or '',action_id=None,
                kind='outreach_mail_sync',payload={'sender_account_id':sender_id,'scope_type':kind,'business_id':business,
                    'scope_key':history.scope_key(kind,business)},idempotency_key='mail-sync:'+str(uuid.uuid4()),
                stage='Проверяем переписку в Gmail',max_attempts=3)
            return {'status':'queued','job_id':job['id']}
        return run(operation)

    @bp.get('/api/outreach/mail/sources/<sender_id>/preview')
    def mail_preview(sender_id):
        def operation(cursor,user):
            history.authorize_sender(cursor,sender_id,user['user_id'])
            cursor.execute('SELECT * FROM outreach_mail_connections WHERE sender_account_id=%s AND read_enabled=TRUE',(sender_id,))
            connection=cursor.fetchone()
            if not connection:raise gmail.GmailReadError('gmail_authorization_required')
            reader=gmail.GmailReader.connected(dict(connection))
            cursor.execute('SELECT * FROM outreach_mail_routes WHERE sender_account_id=%s AND active=TRUE',(sender_id,))
            routes=[dict(r) for r in cursor.fetchall()];ids=set();counts={'threads_checked':0,'conflicts':0,'unlinked':0,'matched':0,'messages':0}
            more=False
            for route in routes:
                page=reader.threads(route['label_id']);more=more or bool(page.get('nextPageToken'))
                for candidate in page.get('threads') or []:
                    if candidate['id'] in ids:continue
                    if len(ids)>=20:more=True;break
                    ids.add(candidate['id']);data=reader.thread(candidate['id']);counts['threads_checked']+=1;counts['messages']+=sum('DRAFT' not in (message.get('labelIds') or []) for message in data.get('messages') or [])
                    labels={x for m in data.get('messages') or [] for x in m.get('labelIds') or []}
                    cursor.execute('SELECT * FROM outreach_mail_threads WHERE sender_account_id=%s AND provider_thread_id=%s',(sender_id,data['id']))
                    target,conflict=history.routing_decision(labels,routes,dict(cursor.fetchone() or {}))
                    if conflict:counts['conflicts']+=1
                    elif target:
                        messages=[gmail.normalize_message(m,connection['mailbox_key']) for m in data.get('messages') or []]
                        counts['matched' if history.find_workstream(cursor,*target,messages) else 'unlinked']+=1
            return {**counts,'complete':not more,'dry_run':True,'sent_count':0}
        return run(operation)


def gmail_callback_response():
    conn=get_db_connection()
    try:
        if request.args.get('error') or not request.args.get('code') or not request.args.get('state'):
            raise gmail.GmailReadError('gmail_authorization_cancelled')
        sender_id=gmail.finish(conn.cursor(),request.args['state'],request.args['code'],history.authorize_sender)
        cursor=conn.cursor()
        cursor.execute('SELECT business_id FROM outreach_sender_accounts WHERE id=%s',(sender_id,))
        sender=cursor.fetchone();business=sender['business_id']
        conn.commit()
        return redirect('/dashboard/partnerships?section=sent&mail_connected=1'+('&business_id='+str(business) if business else ''))
    except Exception:
        conn.rollback();return redirect('/dashboard/partnerships?section=sent&mail_connection_error=1')
    finally:conn.close()
