import sys,json,time
from datetime import datetime,timezone
from pathlib import Path
sys.path.insert(0,'/app/src')
from pg_db_utils import get_db_connection
from services import outreach_mail_history as h,outreach_mail_preview as preview
from services.operator_async_jobs import create_operator_async_job
sender='912646e4-1c3f-45d8-91da-e6080eef23db';output=Path('/tmp/outreach-all-connections-progress.json');version=4;prior=None
for iteration in range(540):
 conn=get_db_connection();c=conn.cursor()
 try:
  c.execute('SELECT user_id FROM outreach_mail_oauth_states WHERE sender_account_id=%s AND used_at IS NOT NULL ORDER BY used_at DESC LIMIT 1',(sender,));actor=str(c.fetchone()['user_id']);h.authorize_sender(c,sender,actor)
  c.execute('SELECT version,result_json,error_code FROM outreach_mail_connections WHERE sender_account_id=%s',(sender,));source=dict(c.fetchone())
  if version is None:version=source['version']
  assert version==source['version'],'Configuration changed; review new routes before importing'
  c.execute("""SELECT r.scope_type,r.business_id,COALESCE(b.name,'LocalOS') name,b.address,BOOL_AND(r.import_enabled) enabled
   FROM outreach_mail_routes r LEFT JOIN businesses b ON b.id=r.business_id WHERE r.sender_account_id=%s AND r.active=TRUE
   GROUP BY r.scope_type,r.business_id,b.name,b.address ORDER BY r.scope_type,r.business_id NULLS LAST""",(sender,));scopes=[dict(r) for r in c.fetchall()];report=[]
  for scope in scopes:
   kind=scope['scope_type'];business=scope['business_id'];h.authorize_scope(c,actor,kind,business,write=True);key=h.scope_key(kind,business)
   inventory=preview.latest(c,sender,kind,business,version,actor)
   row={'scope_type':kind,'business_id':business,'name':scope['name'],'address':scope['address'],'preview':inventory}
   if not inventory or not inventory['complete']:
    row['state']='preview_failed' if inventory and inventory['status']=='failed' else 'preview_running';report.append(row);continue
   preview.require_first_import_review(c,sender,kind,business)
   if not scope['enabled']:
    c.execute('UPDATE outreach_mail_routes SET import_enabled=TRUE WHERE sender_account_id=%s AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s AND active=TRUE',(sender,kind,business))
   receipt=source['result_json'].get(key) or {}
   if receipt.get('complete') and receipt.get('version')==version and scope['enabled']:
    row.update(state='connected',sync=receipt);report.append(row);continue
   c.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))',('mail-job:'+sender+key,))
   c.execute("""SELECT id,status,error_text FROM operator_async_jobs WHERE kind='outreach_mail_sync' AND payload_json->>'sender_account_id'=%s
     AND payload_json->>'scope_key'=%s AND status IN ('queued','running') ORDER BY created_at DESC LIMIT 1""",(sender,key));job=c.fetchone()
   if not job:
    job=create_operator_async_job(c,user_id=actor,business_id=business or '',action_id=None,kind='outreach_mail_sync',
     payload={'sender_account_id':sender,'scope_type':kind,'business_id':business,'scope_key':key,'onboarding_version':version},
     idempotency_key='outreach-mail-onboarding:20261210:'+key+':v'+str(version),stage='Подключаем Gmail: загружаем историю',max_attempts=8)
   job_receipt=job.get('result') or job.get('result_json') or {}
   imported=job['status']=='completed' and job_receipt.get('complete') and job_receipt.get('version')==version
   row.update(state='connected' if imported else 'sync_failed' if job['status']=='failed' else 'sync_running',sync_job_id=str(job['id']),sync=job_receipt if imported else receipt);report.append(row)
  conn.commit()
  state={'updated_at':datetime.now(timezone.utc).isoformat(),'version':version,'source_error':source['error_code'],'scopes':report,'complete':all(r['state']=='connected' for r in report)}
  output.write_text(json.dumps(state,ensure_ascii=False,default=str))
  progress=[(r['name'],r['state'],(r.get('preview') or {}).get('threads_checked'),(r.get('sync') or {}).get('threads')) for r in report]
  if progress!=prior:print(json.dumps({'at':state['updated_at'],'progress':progress,'complete':state['complete']},ensure_ascii=False),flush=True);prior=progress
  if state['complete']:break
  if all(r['state'] in {'connected','preview_failed','sync_failed'} for r in report):break
 except Exception:
  conn.rollback();raise
 finally:conn.close()
 time.sleep(20)
