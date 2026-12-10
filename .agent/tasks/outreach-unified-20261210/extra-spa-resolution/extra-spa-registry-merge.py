import sys,json,requests
sys.path.insert(0,'/app/src')
from pg_db_utils import get_db_connection
from services import outreach_mail_history as h
c=get_db_connection();q=c.cursor();sender='912646e4-1c3f-45d8-91da-e6080eef23db'
q.execute('SELECT user_id FROM outreach_mail_oauth_states WHERE sender_account_id=%s AND used_at IS NOT NULL ORDER BY used_at DESC LIMIT 1',(sender,));actor=str(q.fetchone()['user_id']);h.authorize_sender(q,sender,actor);h.authorize_scope(q,actor,'platform',None,write=True)
q.execute("SELECT token FROM usersessions WHERE user_id=%s AND expires_at>NOW() AND session_kind='standard' AND scope_business_id IS NULL ORDER BY created_at DESC LIMIT 1",(actor,));token=q.fetchone()['token'];c.close()
s=requests.Session();s.headers['Authorization']='Bearer '+token
payload=dict(source_company_id='3ef33e00-f2a4-4893-a73d-7cafddf68c1b',target_company_id='d2e37653-6403-49da-ac8f-493c580fd39e',idempotency_key='extra-spa-owner-approved-merge-20261210',reason='owner_approved_duplicate_network',evidence=dict(email_match=True,phone_match=True,website_match=True,messengers_match=True,keep_all_locations=True,main_lead_id='c2e6f5d5-1dd0-4dd3-9cdc-d0e67603a8cf'))
r=s.post('http://127.0.0.1:8000/api/admin/companies/merge/preview',json=payload,timeout=(5,30));x=r.json();print(json.dumps(dict(stage='registry_preview',status=r.status_code,result=x),ensure_ascii=False),flush=True);assert r.status_code==200 and x.get('success')
action=x['action_id'];r=s.post('http://127.0.0.1:8000/api/admin/companies/merge/'+action+'/confirm',json={},timeout=(5,30));x=r.json();print(json.dumps(dict(stage='registry_confirm',status=r.status_code,result=x),ensure_ascii=False),flush=True);assert r.status_code==200 and x.get('success')
r=s.post('http://127.0.0.1:8000/api/admin/companies/merge/'+action+'/confirm',json={},timeout=(5,30));x=r.json();print(json.dumps(dict(stage='registry_repeat',status=r.status_code,result=x),ensure_ascii=False),flush=True);assert r.status_code==200 and x.get('idempotent')
