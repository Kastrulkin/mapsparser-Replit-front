"""Durable, scoped Gmail inventory in the existing operator job queue; no import."""
import time
import uuid
from datetime import datetime, timezone

from psycopg2.extras import Json
from pg_db_utils import get_db_connection
from services import outreach_mail_history as history
from services.outreach_gmail_reader import GmailReader, GmailReadError, normalize_message

COUNTERS=('threads_checked','messages','matched','unlinked','conflicts','skipped')


def public_report(row, actor_id=None):
    row=dict(row);result=row.get('result_json') or {}
    return {**{name:int(result.get(name) or 0) for name in COUNTERS},
            'job_id':str(row['id']) if str(row.get('user_id'))==str(actor_id) else None,
            'status':row['status'],'complete':row['status']=='completed' and bool(result.get('complete')),
            'checked_at':result.get('checked_at'),'error':bool(row.get('error_text')),'dry_run':True,'sent_count':0}


def latest(cursor, sender_id, scope, business, version, actor_id=None):
    cursor.execute("""SELECT id,user_id,status,result_json,error_text FROM operator_async_jobs
        WHERE kind='outreach_mail_preview' AND business_id IS NOT DISTINCT FROM %s
          AND payload_json->>'sender_account_id'=%s AND payload_json->>'scope_key'=%s
          AND payload_json->>'version'=%s ORDER BY created_at DESC,id DESC LIMIT 1""",
        (business,sender_id,history.scope_key(scope,business),str(version)))
    row=cursor.fetchone()
    return public_report(row,actor_id) if row else None


def start(cursor, sender_id, scope, business, user_id, restart=False):
    history.authorize_sender(cursor,sender_id,user_id)
    history.authorize_scope(cursor,user_id,scope,business,write=True)
    cursor.execute('SELECT version FROM outreach_mail_connections WHERE sender_account_id=%s AND read_enabled=TRUE',(sender_id,))
    connection=cursor.fetchone()
    if not connection:raise GmailReadError('gmail_authorization_required')
    cursor.execute("""SELECT 1 FROM outreach_mail_routes WHERE sender_account_id=%s AND active=TRUE
        AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s""",(sender_id,scope,business))
    if not cursor.fetchone():raise ValueError('mail_scope_not_configured')
    key=history.scope_key(scope,business)
    cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))',('mail-preview:'+sender_id+key,))
    cursor.execute("""SELECT * FROM operator_async_jobs WHERE kind='outreach_mail_preview' AND user_id=%s
        AND business_id IS NOT DISTINCT FROM %s AND payload_json->>'sender_account_id'=%s
        AND payload_json->>'scope_key'=%s AND payload_json->>'version'=%s
        ORDER BY created_at DESC LIMIT 1 FOR UPDATE""",
        (user_id,business,sender_id,key,str(connection['version'])))
    existing=cursor.fetchone()
    if existing and existing['status'] in {'queued','running','failed'} and (existing['status']!='failed' or not restart):
        existing=dict(existing)
        if existing['status']=='failed':
            cursor.execute("""UPDATE operator_async_jobs SET status='queued',error_text=NULL,completed_at=NULL,
                attempt_count=0,next_attempt_at=NOW(),updated_at=NOW(),stage='Продолжаем сверку Gmail' WHERE id=%s""",(existing['id'],))
            existing.update(status='queued',error_text=None)
        return public_report(existing,user_id)
    from services.operator_async_jobs import create_operator_async_job
    job=create_operator_async_job(cursor,user_id=user_id,business_id=business or '',action_id=None,
        kind='outreach_mail_preview',payload={'sender_account_id':sender_id,'scope_type':scope,'business_id':business,
            'scope_key':key,'version':connection['version']},idempotency_key='mail-preview:'+str(uuid.uuid4()),
        stage='Сверяем историю Gmail без импорта',max_attempts=8)
    cursor.execute('SELECT id,user_id,status,result_json,error_text FROM operator_async_jobs WHERE id=%s',(job['id'],))
    return public_report(cursor.fetchone(),user_id)


def read(cursor, identifier, sender_id, scope, business, user_id):
    history.authorize_sender(cursor,sender_id,user_id)
    history.authorize_scope(cursor,user_id,scope,business)
    cursor.execute("""SELECT id,user_id,status,result_json,error_text,payload_json FROM operator_async_jobs
        WHERE id=%s AND user_id=%s AND business_id IS NOT DISTINCT FROM %s AND kind='outreach_mail_preview'
          AND payload_json->>'sender_account_id'=%s AND payload_json->>'scope_key'=%s""",
        (identifier,user_id,business,sender_id,history.scope_key(scope,business)))
    row=cursor.fetchone()
    if not row:raise PermissionError('Сверка недоступна')
    report=public_report(row,user_id)
    cursor.execute('SELECT version,read_enabled FROM outreach_mail_connections WHERE sender_account_id=%s',(sender_id,))
    source=cursor.fetchone() or {}
    report['configuration_current']=bool(source.get('read_enabled') and source.get('version')==row['payload_json'].get('version'))
    report['complete']=report['complete'] and report['configuration_current']
    return report


def require_first_import_review(cursor, sender_id, scope, business):
    cursor.execute("""SELECT c.version,BOOL_OR(NOT r.import_enabled) needs_review FROM outreach_mail_connections c
        JOIN outreach_mail_routes r ON r.sender_account_id=c.sender_account_id AND r.active=TRUE
        WHERE c.sender_account_id=%s AND c.read_enabled=TRUE AND r.scope_type=%s AND r.business_id IS NOT DISTINCT FROM %s
        GROUP BY c.version""",(sender_id,scope,business))
    row=cursor.fetchone()
    if not row:raise PermissionError('Привязка недоступна')
    if row['needs_review']:
        report=latest(cursor,sender_id,scope,business,row['version'])
        if not report or not report['complete']:raise ValueError('mail_preview_required')


def process_job(job, reader=None, thread_limit=20):
    payload=job['payload_json'];sender_id=payload['sender_account_id'];scope=payload['scope_type'];business=payload.get('business_id')
    conn=get_db_connection();cursor=conn.cursor();result=dict(job.get('result_json') or {})
    checkpoint=result.get('checkpoint') or {'route':0,'page':None,'pending':[],'seen':[]}
    for name in COUNTERS:result.setdefault(name,0)
    result.update(version=payload['version'],complete=False,dry_run=True,sent_count=0,checkpoint=checkpoint)
    def guard():
        history.authorize_sender(cursor,sender_id,job['user_id'])
        history.authorize_scope(cursor,job['user_id'],scope,business,write=True)
        cursor.execute('SELECT * FROM outreach_mail_connections WHERE sender_account_id=%s AND read_enabled=TRUE',(sender_id,))
        connection=dict(cursor.fetchone() or {})
        if connection.get('version')!=payload['version']:raise GmailReadError('gmail_configuration_changed')
        cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running'",(job['id'],job.get('lease_token')))
        if not cursor.fetchone():raise PermissionError('mail_preview_lease_lost')
        return connection
    def save():
        cursor.execute("""UPDATE operator_async_jobs SET result_json=%s,heartbeat_at=NOW(),updated_at=NOW()
            WHERE id=%s AND lease_token=%s AND status='running' RETURNING id""",(Json(result),job['id'],job.get('lease_token')))
        if not cursor.fetchone():raise PermissionError('mail_preview_lease_lost')
        conn.commit()
    try:
        connection=guard()
        cursor.execute('SELECT * FROM outreach_mail_routes WHERE sender_account_id=%s AND active=TRUE ORDER BY label_id',(sender_id,))
        routes=[dict(row) for row in cursor.fetchall()]
        selected=[row for row in routes if (row['scope_type'],row.get('business_id'))==(scope,business)]
        if not selected:raise GmailReadError('mail_scope_not_configured')
        reader=reader or GmailReader.connected(connection);seen=set(checkpoint['seen']);processed=0;calls=0;deadline=time.monotonic()+80
        while checkpoint['route']<len(selected) and processed<thread_limit and calls<90 and time.monotonic()<deadline:
            guard()
            if not checkpoint['pending']:
                page=reader.threads(selected[checkpoint['route']]['label_id'],checkpoint.get('page'));calls+=1
                guard();checkpoint['pending']=[row['id'] for row in page.get('threads') or []]
                checkpoint['next_page']=page.get('nextPageToken')
                if not checkpoint['pending']:
                    if checkpoint['next_page']:checkpoint['page']=checkpoint['next_page']
                    else:checkpoint.update(route=checkpoint['route']+1,page=None)
                    save();continue
                save()
            identifier=checkpoint['pending'][0]
            if identifier not in seen:
                data=reader.thread(identifier,metadata=True);calls+=1;guard()
                cursor.execute('SELECT * FROM outreach_mail_threads WHERE sender_account_id=%s AND provider_thread_id=%s',(sender_id,identifier))
                old=dict(cursor.fetchone() or {});labels={value for m in data.get('messages') or [] for value in m.get('labelIds') or []}
                target,conflict=history.routing_decision(labels,routes,old)
                messages=[normalize_message(m,connection['mailbox_key']) for m in data.get('messages') or [] if 'DRAFT' not in (m.get('labelIds') or [])]
                if target==(scope,business) and not conflict and messages:
                    binding,conflict,_=history.previous_mail_binding(cursor,sender_id,scope,business,messages)
                    if not conflict:
                        result['matched' if old.get('workstream_id') or binding else 'unlinked']+=1
                        result['messages']+=len(messages)
                elif not conflict:result['skipped']+=1
                if conflict:result['conflicts']+=1
                result['threads_checked']+=1;seen.add(identifier);processed+=1
                checkpoint['seen']=sorted(seen)
            checkpoint['pending'].pop(0)
            if not checkpoint['pending']:
                if checkpoint.get('next_page'):checkpoint['page']=checkpoint['next_page']
                else:checkpoint.update(route=checkpoint['route']+1,page=None)
            save()
        guard();result['complete']=checkpoint['route']>=len(selected)
        if result['complete']:
            result['checked_at']=datetime.now(timezone.utc).isoformat();result.pop('checkpoint',None)
        save();return result
    except GmailReadError as error:
        conn.rollback()
        if str(error) in {'gmail_authorization_required','gmail_temporarily_unavailable','gmail_read_failed'}:
            cursor.execute('UPDATE outreach_mail_connections SET error_code=%s,updated_at=NOW() WHERE sender_account_id=%s AND version=%s',
                (str(error),sender_id,payload['version']));conn.commit()
        raise
    except PermissionError:
        conn.rollback();raise
    except Exception:
        conn.rollback();raise GmailReadError('gmail_preview_failed') from None
    finally:conn.close()
