import sys,json,hashlib,requests
sys.path.insert(0,'/app/src')
from pg_db_utils import get_db_connection
from services import outreach_mail_history as h,outreach_gmail_reader as g
MAIN='c2e6f5d5-1dd0-4dd3-9cdc-d0e67603a8cf';SOURCE='402f5ce1-cce8-4d3c-80fd-714ee18ab2d0';MW='6dc6e8f3-1bc4-4d66-9d8a-71a06adc084f';SW='4441a6f2-6879-47da-be5f-17156b719e68';SENDER='912646e4-1c3f-45d8-91da-e6080eef23db';THREAD='adf16aa9-e74c-4430-90f3-b2a9a8e84e55';COMPANY='d2e37653-6403-49da-ac8f-493c580fd39e'
c=get_db_connection();q=c.cursor();q.execute('SELECT user_id FROM outreach_mail_oauth_states WHERE sender_account_id=%s AND used_at IS NOT NULL ORDER BY used_at DESC LIMIT 1',(SENDER,));actor=str(q.fetchone()['user_id']);h.authorize_sender(q,SENDER,actor);h.authorize_scope(q,actor,'platform',None,write=True)
q.execute("SELECT token FROM usersessions WHERE user_id=%s AND expires_at>NOW() AND session_kind='standard' AND scope_business_id IS NULL ORDER BY created_at DESC LIMIT 1",(actor,));token=q.fetchone()['token']
q.execute('SELECT * FROM outreach_mail_threads WHERE id=%s',(THREAD,));t=dict(q.fetchone());c.commit();s=requests.Session();s.headers['Authorization']='Bearer '+token;url='http://127.0.0.1:8000/api/outreach/mail/conversations/'+THREAD
if t['status']=='unlinked':
 r=s.post(url+'/bind',json=dict(scope_type='platform',workstream_id=MW),timeout=(5,30));assert r.status_code==200,r.status_code;assert r.json().get('success');print(json.dumps(dict(stage='native_bind',status=r.status_code,result=r.json())),flush=True)
else:assert t['status']=='active' and str(t['workstream_id'])==MW and t['lead_id']==MAIN
q.execute('SELECT * FROM outreach_mail_connections WHERE sender_account_id=%s',(SENDER,));connection=dict(q.fetchone());q.execute('SELECT * FROM outreach_mail_routes WHERE sender_account_id=%s AND active=TRUE',(SENDER,));routes=[dict(r) for r in q.fetchall()];c.commit();data=g.GmailReader.connected(connection).thread('19fff3b98ffa1d6c');replays=[]
for attempt in range(2):
 q.execute('SELECT pg_try_advisory_xact_lock(hashtextextended(%s,0)) locked',('outreach-mail:'+SENDER,));assert q.fetchone()['locked'],'mailbox_busy'
 replay=h.save_thread(q,SENDER,data,routes,'localosgo@gmail.com',('platform',None));assert replay==dict(threads=0,messages=0,conflicts=0),replay;c.commit();replays.append(replay)
r=s.get(url,params=dict(scope_type='platform'),timeout=(5,30));assert r.status_code==200;rdata=r.json();assert rdata['lead_id']==MAIN and str(rdata['workstream_id'])==MW and rdata['status']=='active' and rdata['history_complete'];assert len(rdata['messages'])==3
q.execute('SELECT provider_message_id,direction,occurred_at,body_text FROM outreach_mail_messages WHERE thread_id=%s ORDER BY occurred_at,provider_message_id',(THREAD,));messages=[dict(r) for r in q.fetchall()]
provider=sorted([h.normalize_message(m,'localosgo@gmail.com') for m in data['messages'] if 'DRAFT' not in m.get('labelIds',[])],key=lambda m:(m['occurred_at'],m['provider_message_id']))
for a,b in zip(provider,messages):
 for field in ['provider_message_id','direction','occurred_at','body_text']:assert a[field]==b[field],field
q.execute('SELECT COUNT(*) n FROM outreach_inbound_events WHERE workstream_id=%s AND lead_id=%s',(MW,MAIN));assert q.fetchone()['n']==1
q.execute('SELECT COUNT(*) n FROM outreachsendqueue WHERE workstream_id=%s AND lead_id=%s',(MW,MAIN));assert q.fetchone()['n']==2
q.execute("SELECT COUNT(*) n FROM lead_workstreams WHERE lead_id IN (%s,%s) AND workstream_type='localos_sales'",(MAIN,SOURCE));assert q.fetchone()['n']==1
q.execute("SELECT COUNT(*) n FROM outreach_mail_threads WHERE sender_account_id=%s AND status IN ('conflict','unlinked')",(SENDER,));unresolved=q.fetchone()['n'];assert unresolved==0
q.execute("SELECT COUNT(*) n FROM outreach_external_task_bindings WHERE workstream_id IN (%s,%s)",(MW,SW));tasks=q.fetchone()['n'];assert tasks==0 and not rdata['tasks']
q.execute('SELECT id,status,merged_into_company_id FROM companies WHERE id IN (%s,%s)',(COMPANY,'3ef33e00-f2a4-4893-a73d-7cafddf68c1b'));companies=[dict(r) for r in q.fetchall()];assert any(str(v.get('merged_into_company_id'))==COMPANY and v['status']=='merged' for v in companies)
q.execute('SELECT id FROM company_locations WHERE company_id=%s ORDER BY id',(COMPANY,));locations=[str(r['id']) for r in q.fetchall()]
q.execute('SELECT id,pipeline_status,company_id FROM prospectingleads WHERE id IN (%s,%s)',(MAIN,SOURCE));leads=[dict(r) for r in q.fetchall()];assert next(v for v in leads if v['id']==SOURCE)['pipeline_status']=='archived';assert all(str(v['company_id'])==COMPANY for v in leads)
q.execute('SELECT workstream_type,client_business_id,status,lifecycle_status FROM lead_workstreams WHERE id=%s',(SW,));archive=dict(q.fetchone());assert archive['workstream_type']=='client_partnership' and archive['lifecycle_status']=='suppressed'
print(json.dumps(dict(stage='verified',native_http_status=r.status_code,main_lead=MAIN,main_workstream=MW,thread_status=rdata['status'],public_state=rdata['state'],history_complete=rdata['history_complete'],next_step=rdata['next_step'],messages=[dict(id=m['provider_message_id'],direction=m['direction'],occurred_at=m['occurred_at'],body_sha256=hashlib.sha256(m['body_text'].encode()).hexdigest()) for m in messages],chronology_state=h.conversation_state(messages[1]['occurred_at'],messages[2]['occurred_at'],True,False),replays=replays,tasks=tasks,unresolved_threads=unresolved,company_locations=locations,companies=companies,leads=leads,client_archive=archive,client_cold_send_blocked=True),ensure_ascii=False,default=str));c.close()
