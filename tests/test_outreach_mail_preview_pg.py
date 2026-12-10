"""Complete Gmail inventory, durable checkpoints, no history import or sends."""
import uuid
import json
import pytest
import psycopg2
from psycopg2.extras import RealDictCursor
from tests.test_outreach_mail_history_pg import mail_db,provider_thread


@pytest.fixture()
def preview_db(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_preview as service
    conn,sender,work,schema=mail_db;c=conn.cursor()
    c.execute('''CREATE TABLE operator_async_jobs(id UUID PRIMARY KEY,action_id UUID,user_id TEXT,business_id TEXT,
        kind TEXT,status TEXT,progress INT DEFAULT 0,stage TEXT,payload_json JSONB DEFAULT '{}',result_json JSONB DEFAULT '{}',
        error_text TEXT,idempotency_key TEXT,max_attempts INT DEFAULT 3,attempt_count INT DEFAULT 0,
        next_attempt_at TIMESTAMPTZ,heartbeat_at TIMESTAMPTZ,lease_token UUID,completed_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ DEFAULT NOW(),updated_at TIMESTAMPTZ DEFAULT NOW(),UNIQUE(user_id,idempotency_key));''')
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    def actor(cursor,identifier,user):
        if identifier!=sender or user!='admin':raise PermissionError()
    monkeypatch.setattr(service.history,'authorize_sender',actor)
    monkeypatch.setattr(service.history,'authorize_scope',lambda *args,**kwargs:None)
    conn.commit()
    return conn,sender,work


def running_job(conn,sender):
    from services.outreach_mail_preview import start
    c=conn.cursor();report=start(c,sender,'business','a','admin');lease=str(uuid.uuid4())
    c.execute("UPDATE operator_async_jobs SET status='running',lease_token=%s WHERE id=%s RETURNING *",(lease,report['job_id']))
    row=dict(c.fetchone());conn.commit();return row


class Inventory:
    def __init__(self,fail_at=None):self.calls=0;self.fail_at=fail_at
    def threads(self,label,page=None):
        if label=='Label_A2':return {'threads':[{'id':'t'+str(i)} for i in range(1,11)]}
        return {'threads':[{'id':'t'+str(i)} for i in (range(1,26) if not page else range(26,32))],**({'nextPageToken':'next'} if not page else {})}
    def thread(self,identifier,*,metadata=False):
        assert metadata is True
        from services.outreach_gmail_reader import GmailReadError
        self.calls+=1
        if self.calls==self.fail_at:raise GmailReadError('gmail_temporarily_unavailable')
        data=provider_thread();data['id']=identifier;return data


def test_full_preview_continues_past_twenty_and_deduplicates_overlapping_labels(preview_db):
    from services import outreach_mail_preview as service
    conn,sender,work=preview_db;c=conn.cursor()
    c.execute("INSERT INTO outreach_mail_routes VALUES (%s,%s,'Label_A2','Second label','business','a',TRUE,FALSE,NOW(),NOW())",(str(uuid.uuid4()),sender));conn.commit()
    job=running_job(conn,sender);first=service.process_job(job,reader=Inventory())
    assert first['threads_checked']==20 and not first['complete']
    c.execute('SELECT * FROM operator_async_jobs WHERE id=%s',(job['id'],));job=dict(c.fetchone())
    result=service.process_job(job,reader=Inventory())
    assert result['complete'] and result['threads_checked']==31 and result['matched']==31 and result['messages']==62
    assert 'checkpoint' not in result
    c.execute("SELECT result_json::text payload FROM operator_async_jobs WHERE id=%s",(job['id'],))
    assert 'Обсудим' not in c.fetchone()['payload']
    for table in ['outreach_mail_threads','outreach_mail_messages','outreach_inbound_events']:
        c.execute('SELECT COUNT(*) n FROM '+table);assert c.fetchone()['n']==0


def test_failed_preview_resumes_the_last_saved_position_and_respects_other_cabinets(preview_db):
    from services import outreach_mail_preview as service
    from services.outreach_gmail_reader import GmailReadError
    conn,sender,_=preview_db;c=conn.cursor();job=running_job(conn,sender)
    with pytest.raises(GmailReadError):service.process_job(job,reader=Inventory(fail_at=2))
    c.execute('SELECT * FROM operator_async_jobs WHERE id=%s',(job['id'],));saved=dict(c.fetchone())
    assert saved['result_json']['threads_checked']==1
    c.execute("UPDATE operator_async_jobs SET status='failed',error_text='temporary' WHERE id=%s",(job['id'],));conn.commit()
    resumed=service.start(c,sender,'business','a','admin');assert resumed['job_id']==str(job['id']) and resumed['threads_checked']==1
    with pytest.raises(PermissionError):service.read(c,str(job['id']),sender,'business','b','admin')
    c.execute("UPDATE operator_async_jobs SET status='running' WHERE id=%s RETURNING *",(job['id'],));job=dict(c.fetchone());conn.commit()
    result=service.process_job(job,reader=Inventory(),thread_limit=100)
    assert result['complete'] and result['threads_checked']==31


def test_first_import_needs_a_completed_preview_of_the_current_configuration(preview_db):
    from services import outreach_mail_preview as service
    conn,sender,_=preview_db;c=conn.cursor()
    c.execute("UPDATE outreach_mail_routes SET import_enabled=FALSE WHERE business_id='a'")
    with pytest.raises(ValueError,match='mail_preview_required'):service.require_first_import_review(c,sender,'business','a')
    job=running_job(conn,sender);service.process_job(job,reader=Inventory(),thread_limit=100)
    c.execute("UPDATE operator_async_jobs SET status='completed' WHERE id=%s",(job['id'],))
    service.require_first_import_review(c,sender,'business','a')
    c.execute('UPDATE outreach_mail_connections SET version=version+1')
    with pytest.raises(ValueError,match='mail_preview_required'):service.require_first_import_review(c,sender,'business','a')


def test_revoked_rights_after_provider_fetch_do_not_record_a_preview_result(preview_db,monkeypatch):
    from services import outreach_mail_preview as service
    conn,sender,_=preview_db;c=conn.cursor();job=running_job(conn,sender);revoked=[]
    class Reader(Inventory):
        def thread(self,identifier,*,metadata=False):revoked.append(True);return super().thread(identifier,metadata=metadata)
    def actor(*args,**kwargs):
        if revoked:raise PermissionError()
    monkeypatch.setattr(service.history,'authorize_sender',actor)
    with pytest.raises(PermissionError):service.process_job(job,reader=Reader())
    c.execute('SELECT result_json FROM operator_async_jobs WHERE id=%s',(job['id'],))
    assert c.fetchone()['result_json']['threads_checked']==0


def test_a_new_preview_can_replace_an_unusable_cursor_without_erasing_the_old_report(preview_db):
    from services import outreach_mail_preview as service
    conn,sender,_=preview_db;c=conn.cursor();job=running_job(conn,sender)
    c.execute("UPDATE operator_async_jobs SET status='failed' WHERE id=%s",(job['id'],));conn.commit()
    report=service.start(c,sender,'business','a','admin',restart=True)
    assert report['job_id']!=str(job['id'])
    c.execute('SELECT COUNT(*) n FROM operator_async_jobs');assert c.fetchone()['n']==2


def test_preview_api_cannot_start_import_until_current_scope_has_been_reviewed(preview_db,monkeypatch):
    from flask import Flask,Blueprint
    from api import outreach_mail_api as api
    from api import content_plans_api
    from services import outreach_mail_preview as service
    conn,sender,_=preview_db;c=conn.cursor()
    c.execute("UPDATE outreach_mail_routes SET import_enabled=FALSE WHERE business_id='a'");conn.commit()
    monkeypatch.setattr(api,'get_db_connection',service.get_db_connection)
    monkeypatch.setattr(content_plans_api,'_require_auth',lambda:({'user_id':'admin'},None))
    app=Flask(__name__);bp=Blueprint('mail_preview_tests',__name__);api.register_mail_routes(bp);app.register_blueprint(bp)
    client=app.test_client();body={'scope_type':'business','business_id':'a'}
    response=client.post('/api/outreach/mail/sources/'+sender+'/sync',json=body)
    assert response.status_code==400 and response.json['reason_code']=='mail_preview_required'
    c.execute('SELECT auto_sync_enabled FROM outreach_mail_connections');assert c.fetchone()['auto_sync_enabled'] is False
    response=client.post('/api/outreach/mail/sources/'+sender+'/preview',json=body)
    assert response.status_code==200 and response.json['status']=='queued'
    job_id=response.json['job_id']
    assert client.get('/api/outreach/mail/sources/'+sender+'/preview?scope_type=business&business_id=b&job_id='+job_id).status_code==403
    c.execute("UPDATE operator_async_jobs SET status='running',lease_token=%s WHERE id=%s RETURNING *",(str(uuid.uuid4()),job_id));job=dict(c.fetchone());conn.commit()
    service.process_job(job,reader=Inventory(),thread_limit=100)
    c.execute("UPDATE operator_async_jobs SET status='completed' WHERE id=%s",(job_id,));conn.commit()
    response=client.post('/api/outreach/mail/sources/'+sender+'/sync',json=body)
    assert response.status_code==200 and response.json['status']=='queued'
    c.execute('SELECT COUNT(*) n FROM outreach_mail_messages');assert c.fetchone()['n']==0


def test_configuration_change_after_fetch_stops_the_old_preview(preview_db):
    from services import outreach_mail_preview as service
    from services.outreach_gmail_reader import GmailReadError
    conn,sender,_=preview_db;c=conn.cursor();job=running_job(conn,sender)
    class Reader(Inventory):
        def thread(self,identifier,*,metadata=False):
            c.execute('UPDATE outreach_mail_connections SET version=version+1');conn.commit()
            return super().thread(identifier,metadata=metadata)
    with pytest.raises(GmailReadError,match='configuration_changed'):service.process_job(job,reader=Reader())
    c.execute('SELECT result_json FROM operator_async_jobs WHERE id=%s',(job['id'],))
    assert c.fetchone()['result_json']['threads_checked']==0


def test_rate_limit_requeues_saved_preview_without_losing_checkpoint(preview_db):
    from services import operator_async_jobs as jobs
    from services.outreach_gmail_reader import GmailReadError
    conn,sender,work=preview_db;job=running_job(conn,sender);c=conn.cursor()
    saved={'threads_checked':20,'checkpoint':{'pending':['remaining'],'seen':['saved']}}
    assert jobs.update_operator_async_job(c,job_id=str(job['id']),status='failed',progress=25,stage='Error',result=saved,error='gmail_temporarily_unavailable',lease_token=str(job['lease_token']))
    job.update(attempt_count=1,max_attempts=8)
    assert jobs.requeue_transient_mail_job(c,job,GmailReadError('gmail_temporarily_unavailable'))
    c.execute('SELECT * FROM operator_async_jobs WHERE id=%s',(job['id'],));row=c.fetchone()
    assert row['status']=='queued' and row['result_json']==saved and row['error_text'] is None
    assert row['completed_at'] is None and row['lease_token'] is None
    c.execute('SELECT EXTRACT(EPOCH FROM next_attempt_at-NOW()) seconds FROM operator_async_jobs WHERE id=%s',(job['id'],))
    assert 59<=c.fetchone()['seconds']<=61
    assert not jobs.requeue_transient_mail_job(c,job,GmailReadError('gmail_authorization_required'))
    assert not jobs.requeue_transient_mail_job(c,{**job,'attempt_count':8},GmailReadError('gmail_temporarily_unavailable'))


def test_conflict_resolution_commits_with_production_audit_constraint_and_rejects_stale_retry(preview_db,monkeypatch):
    from flask import Flask,Blueprint
    from api import outreach_mail_api as api,content_plans_api
    conn,sender,work=preview_db;c=conn.cursor()
    c.execute("""CREATE TABLE outreach_sender_account_events(id UUID PRIMARY KEY,sender_account_id UUID,
        event_type TEXT CHECK(event_type IN ('connected','permission_changed','preflight_succeeded',
        'preflight_failed','reply_sync_succeeded','reply_sync_failed','disconnected')),
        actor_id TEXT,payload_json JSONB,created_at TIMESTAMPTZ)""")
    thread=str(uuid.uuid4())
    c.execute("""INSERT INTO outreach_mail_threads(id,sender_account_id,provider_thread_id,scope_type,business_id,
        workstream_id,lead_id,status,conflict_reason) VALUES (%s,%s,'conflict-1','business','a',%s,'lead',
        'conflict','multiple_client_labels') RETURNING updated_at""",(thread,sender,work))
    stamp=c.fetchone()['updated_at'].isoformat();conn.commit()
    monkeypatch.setattr(api,'get_db_connection',api.preview.get_db_connection)
    monkeypatch.setattr(content_plans_api,'_require_auth',lambda:({'user_id':'admin'},None))
    app=Flask(__name__);bp=Blueprint('mail_conflict_tests',__name__);api.register_mail_routes(bp);app.register_blueprint(bp)
    payload={'scope_type':'business','business_id':'a','confirm':True,'expected_updated_at':stamp}
    client=app.test_client()
    result=client.post('/api/outreach/mail/conflicts/'+thread+'/resolve',json=payload)
    assert result.status_code==200,result.get_json()
    assert client.post('/api/outreach/mail/conflicts/'+thread+'/resolve',json=payload).status_code==400
    c.execute('SELECT status,scope_type,business_id,manual_scope,workstream_id FROM outreach_mail_threads WHERE id=%s',(thread,));row=dict(c.fetchone())
    assert row=={'status':'active','scope_type':'business','business_id':'a','manual_scope':True,'workstream_id':work}
    c.execute('SELECT event_type,payload_json FROM outreach_sender_account_events');events=c.fetchall()
    assert len(events)==1 and events[0]['event_type']=='permission_changed'
    assert events[0]['payload_json']['operation']=='mail_scope_resolution'


def test_shared_mailbox_reads_are_serialized_across_connections_and_release_on_http_failure(preview_db,monkeypatch):
    import threading
    from services import outreach_gmail_reader as gmail
    conn,_,_=preview_db
    from services import outreach_mail_preview as preview
    monkeypatch.setattr(gmail,'get_db_connection',preview.get_db_connection,raising=False)
    key='quota-'+uuid.uuid4().hex;first_entered=threading.Event();second_entered=threading.Event();release=threading.Event();calls=[];failures=[]
    class Response:
        status_code=200
        def json(self):return {'labels':[]}
    def request(*args,**kwargs):
        calls.append(True)
        (first_entered if len(calls)==1 else second_entered).set()
        return Response()
    def hold(delay):
        if len(calls)==1:assert release.wait(3)
    monkeypatch.setattr(gmail.requests,'get',request);monkeypatch.setattr(gmail,'sleep',hold)
    def run():
        try:gmail.GmailReader('private',quota_key=key).labels()
        except Exception:failures.append(True)
    first=threading.Thread(target=run);second=threading.Thread(target=run)
    first.start();assert first_entered.wait(3);second.start()
    try:assert not second_entered.wait(.15)
    finally:release.set();first.join(3);second.join(3)
    assert not first.is_alive() and not second.is_alive() and not failures and len(calls)==2
    def unavailable(*args,**kwargs):raise gmail.requests.Timeout('transport failed')
    monkeypatch.setattr(gmail.requests,'get',unavailable);monkeypatch.setattr(gmail,'sleep',lambda delay:None)
    with pytest.raises(gmail.GmailReadError,match='gmail_temporarily_unavailable'):gmail.GmailReader('private',quota_key=key).labels()
    monkeypatch.setattr(gmail.requests,'get',lambda *args,**kwargs:Response())
    assert gmail.GmailReader('private',quota_key=key).labels()==[]
