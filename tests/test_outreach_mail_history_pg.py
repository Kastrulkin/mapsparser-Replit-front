"""Real PostgreSQL: routing, replay, scope isolation, interrupted import."""
import importlib.util
import uuid
from pathlib import Path
from datetime import datetime,timezone
import psycopg2
from psycopg2.extras import RealDictCursor
import pytest


@pytest.fixture()
def mail_db(postgres_container,monkeypatch):
    url=postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://')
    conn=psycopg2.connect(url,cursor_factory=RealDictCursor);conn.autocommit=True;c=conn.cursor()
    schema='mail_'+uuid.uuid4().hex;c.execute('CREATE SCHEMA '+schema);c.execute('SET search_path TO '+schema+',public')
    c.execute('''CREATE TABLE users(id TEXT PRIMARY KEY,is_active BOOLEAN,is_superadmin BOOLEAN);
        CREATE TABLE businesses(id TEXT PRIMARY KEY);
        CREATE TABLE outreach_sender_accounts(id UUID PRIMARY KEY,status TEXT NOT NULL DEFAULT 'connected');
        CREATE TABLE prospectingleads(id TEXT PRIMARY KEY,name TEXT,email TEXT);
        CREATE TABLE lead_workstreams(id UUID PRIMARY KEY,lead_id TEXT,client_business_id TEXT,workstream_type TEXT,
          lifecycle_status TEXT,status TEXT,next_step TEXT,next_action_at TIMESTAMPTZ);
        CREATE TABLE lead_contact_points(lead_id TEXT,contact_type TEXT,verification_status TEXT,normalized_value TEXT);
        CREATE TABLE outreach_campaigns(id UUID PRIMARY KEY,workstream_id UUID,status TEXT,stop_reason TEXT,policy_json JSONB,updated_at TIMESTAMPTZ);
        CREATE TABLE outreach_campaign_touches(id UUID PRIMARY KEY,campaign_id UUID,status TEXT,preflight_reason TEXT,updated_at TIMESTAMPTZ);
        CREATE TABLE outreachsendqueue(campaign_touch_id UUID,delivery_status TEXT,preflight_reason TEXT,updated_at TIMESTAMPTZ,
          sender_account_id UUID,workstream_id UUID,channel TEXT,provider_message_id TEXT);
        CREATE TABLE outreach_thread_bindings(sender_account_id UUID,workstream_id UUID,channel TEXT,status TEXT,external_thread_id TEXT,external_peer_id TEXT);
        CREATE TABLE outreach_inbound_events(id UUID PRIMARY KEY,lead_id TEXT,workstream_id UUID,sender_account_id UUID,
          channel TEXT,provider_event_id TEXT UNIQUE,event_type TEXT,classification TEXT,is_human BOOLEAN,stops_campaign BOOLEAN,
          confidence FLOAT,raw_payload_json JSONB,classified_by TEXT,occurred_at TIMESTAMPTZ);
        CREATE TABLE outreach_suppressions(id UUID,lead_id TEXT,workstream_id UUID,scope_type TEXT,business_id TEXT,
          recipient_key TEXT,reason_code TEXT,source TEXT,created_at TIMESTAMPTZ,updated_at TIMESTAMPTZ);''')
    path=Path(__file__).resolve().parents[1]/'alembic_migrations/versions/20261210_outreach_mail_history.py'
    spec=importlib.util.spec_from_file_location('mail_migration',path);migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration)
    monkeypatch.setattr(migration.op,'execute',lambda q:c.execute(q));migration.upgrade();migration.upgrade()
    path=Path(__file__).resolve().parents[1]/'alembic_migrations/versions/20261210_outreach_mail_incremental.py'
    spec=importlib.util.spec_from_file_location('mail_incremental_migration',path);incremental=importlib.util.module_from_spec(spec);spec.loader.exec_module(incremental)
    monkeypatch.setattr(incremental.op,'execute',lambda q:c.execute(q));incremental.upgrade();incremental.upgrade()
    sender=str(uuid.uuid4());work=str(uuid.uuid4());c.execute("INSERT INTO users VALUES ('admin',TRUE,TRUE); INSERT INTO businesses VALUES ('a'),('b'); INSERT INTO prospectingleads VALUES ('lead','Company','partner@example.test')")
    c.execute('INSERT INTO outreach_sender_accounts(id) VALUES (%s)',(sender,));c.execute("INSERT INTO lead_workstreams VALUES (%s,'lead','a','client_partnership','tender','negotiating','Согласовать ТЗ','2026-12-20')",(work,))
    c.execute("INSERT INTO outreach_mail_connections(sender_account_id,mailbox_key,read_enabled) VALUES (%s,'owner@example.test',TRUE)",(sender,))
    c.execute("INSERT INTO outreach_mail_routes VALUES (%s,%s,'Label_A','Client A','business','a',TRUE,TRUE,NOW(),NOW()),(%s,%s,'Label_B','Client B','business','b',TRUE,TRUE,NOW(),NOW())",(str(uuid.uuid4()),sender,str(uuid.uuid4()),sender))
    conn.autocommit=False
    yield conn,sender,work,schema
    conn.rollback();conn.autocommit=True;c.execute('DROP SCHEMA '+schema+' CASCADE');conn.close()


def provider_thread(labels=None,extra=False):
    import base64
    def message(identifier,outgoing,stamp):
        return {'id':identifier,'internalDate':str(stamp),'labelIds':(['SENT'] if outgoing else [])+(labels or ['Label_A']),
            'payload':{'mimeType':'text/plain','headers':[{'name':'From','value':'owner@example.test' if outgoing else 'partner@example.test'},
                {'name':'To','value':'partner@example.test' if outgoing else 'owner@example.test'}, {'name':'Message-ID','value':'<'+identifier+'@example.test>'}],
                'body':{'data':base64.urlsafe_b64encode(('Thanks' if outgoing else 'Обсудим сотрудничество').encode()).decode()}}}
    return {'id':'thread-1','messages':[message('m1',False,1796112000000),message('m2',True,1796115600000)]+([message('m3',False,1796119200000)] if extra else [])}


def test_full_thread_replay_retains_task_stage_and_avoids_other_client(mail_db):
    from services.outreach_mail_history import save_thread,conversation_state
    conn,sender,work,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    assert save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))=={'threads':1,'messages':2,'conflicts':0}
    assert save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))=={'threads':0,'messages':0,'conflicts':0}
    c.execute('SELECT * FROM outreach_mail_threads');thread=c.fetchone();assert str(thread['workstream_id'])==work
    assert conversation_state(thread['last_inbound_at'],thread['last_outbound_at'])=='waiting_partner'
    c.execute('SELECT lifecycle_status,next_step FROM lead_workstreams');assert dict(c.fetchone())=={'lifecycle_status':'tender','next_step':'Согласовать ТЗ'}
    assert save_thread(c,sender,provider_thread(['Label_B']),routes,'owner@example.test',('business','b'))['conflicts']==1
    c.execute('SELECT status FROM outreach_mail_threads');assert c.fetchone()['status']=='conflict'
    c.execute('SELECT COUNT(*) count FROM outreach_mail_messages');assert c.fetchone()['count']==2


def test_unlabeled_new_message_stays_in_bound_thread(mail_db):
    from services.outreach_mail_history import save_thread
    conn,sender,work,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    data=provider_thread(extra=True);data['messages'][-1]['labelIds']=[]
    result=save_thread(c,sender,data,routes,'owner@example.test',('business','a'))
    assert result['messages']==1
    c.execute('SELECT COUNT(*) count FROM outreach_inbound_events');assert c.fetchone()['count']==2


def test_ambiguous_contact_is_kept_unlinked_without_creating_a_lead(mail_db):
    from services.outreach_mail_history import save_thread
    conn,sender,work,_=mail_db;c=conn.cursor();c.execute("INSERT INTO prospectingleads VALUES ('other','Other','partner@example.test')")
    c.execute("INSERT INTO lead_workstreams VALUES (%s,'other','a','client_partnership','discovered','unprocessed',NULL,NULL)",(str(uuid.uuid4()),))
    c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute('SELECT status,workstream_id FROM outreach_mail_threads');row=c.fetchone();assert row['status']=='unlinked' and row['workstream_id'] is None
    c.execute('SELECT COUNT(*) count FROM prospectingleads');assert c.fetchone()['count']==2


def test_committed_checkpoint_survives_provider_failure_and_resumes_without_duplicates(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as service
    from services.outreach_gmail_reader import GmailReadError
    conn,sender,work,schema=mail_db;conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    class Reader:
        def __init__(self,fail=False):self.calls=0;self.fail=fail
        def threads(self,label_id,page=None):return {'threads':[{'id':'thread-1'},{'id':'thread-2'}]}
        def thread(self,identifier):
            self.calls+=1
            if self.fail and self.calls==2:raise GmailReadError('gmail_temporarily_unavailable')
            data=provider_thread();data['id']=identifier
            if identifier=='thread-2':
                for message in data['messages']:
                    message['id']+='-second'
                    for header in message['payload']['headers']:
                        if header['name']=='Message-ID':header['value']=header['value'].replace('@','-second@')
            return data
    with pytest.raises(GmailReadError):service.sync_connection(sender,'business','a',reader=Reader(True))
    c=conn.cursor();c.execute('SELECT checkpoint_json,last_success_at,error_code FROM outreach_mail_connections');row=c.fetchone()
    assert row['checkpoint_json']['business:a']['counts']['messages']==2
    assert row['last_success_at'] is None
    assert row['error_code']=='gmail_temporarily_unavailable'
    conn.commit()
    result=service.sync_connection(sender,'business','a',reader=Reader())
    assert result['complete'] is True
    c.execute('SELECT COUNT(*) count FROM outreach_mail_messages');assert c.fetchone()['count']==4
    c.execute('SELECT checkpoint_json,last_success_at,error_code FROM outreach_mail_connections');row=c.fetchone()
    assert row['checkpoint_json']=={} and row['last_success_at'] and row['error_code'] is None


def test_permission_revocation_after_fetch_prevents_persistence(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as service
    from services.outreach_gmail_reader import GmailReadError
    conn,sender,work,schema=mail_db;conn.commit();revoked=[]
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor);db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    class Reader:
        def threads(self,*args):return {'threads':[{'id':'thread-1'}]}
        def thread(self,*args):revoked.append(True);return provider_thread()
    def guard():
        if revoked:raise PermissionError('revoked')
    with pytest.raises(GmailReadError):service.sync_connection(sender,'business','a',reader=Reader(),guard=guard)
    c=conn.cursor();c.execute('SELECT COUNT(*) count FROM outreach_mail_messages');assert c.fetchone()['count']==0


def test_a_cabinet_cannot_read_another_threads_history(mail_db):
    from services.outreach_mail_history import save_thread,_list_gmail_threads,thread_detail
    conn,sender,work,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    assert _list_gmail_threads(c,'business','b')['items']==[]
    c.execute('SELECT id FROM outreach_mail_threads');identifier=str(c.fetchone()['id'])
    with pytest.raises(PermissionError):thread_detail(c,identifier,'business','b')


def test_replaying_old_reply_does_not_cancel_a_new_reviewed_conversation_followup(mail_db):
    from services.outreach_mail_history import save_thread
    conn,sender,work,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    campaign=str(uuid.uuid4());c.execute("INSERT INTO outreach_campaigns VALUES (%s,%s,'approved',NULL,'{}',NOW())",(campaign,work))
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute('SELECT status FROM outreach_campaigns WHERE id=%s',(campaign,));assert c.fetchone()['status']=='approved'


def test_complete_native_sync_scope_includes_clients_and_own_localos_without_special_ids(mail_db,monkeypatch,postgres_container):
    from services import outreach_email_reply_service as service
    conn,sender,work,schema=mail_db;c=conn.cursor()
    c.execute('''ALTER TABLE prospectingleads ADD COLUMN source_external_id TEXT;
        ALTER TABLE lead_contact_points ADD COLUMN id UUID;
        ALTER TABLE outreach_campaigns ADD COLUMN business_id TEXT,ADD COLUMN scope_type TEXT,
          ADD COLUMN sender_mode TEXT,ADD COLUMN approved_at TIMESTAMPTZ,ADD COLUMN approved_snapshot_hash TEXT;
        ALTER TABLE outreach_campaign_touches ADD COLUMN contact_point_id UUID,ADD COLUMN sequence_index INT;
        ALTER TABLE outreachsendqueue ADD COLUMN id UUID,ADD COLUMN batch_id UUID,ADD COLUMN lead_id TEXT,
          ADD COLUMN IF NOT EXISTS workstream_id UUID,ADD COLUMN IF NOT EXISTS sender_account_id UUID,ADD COLUMN IF NOT EXISTS channel TEXT,
          ADD COLUMN provider_name TEXT,ADD COLUMN IF NOT EXISTS provider_message_id TEXT,ADD COLUMN recipient_value TEXT,ADD COLUMN sent_at TIMESTAMPTZ,
          ADD COLUMN created_at TIMESTAMPTZ DEFAULT NOW(),ADD COLUMN error_text TEXT;
        CREATE TABLE outreachsendbatches(id UUID,status TEXT);
        CREATE TABLE creator_profiles(id UUID);
        CREATE TABLE outreach_sender_account_events(id UUID,sender_account_id UUID,event_type TEXT,payload_json JSONB,created_at TIMESTAMPTZ);''')
    contact=str(uuid.uuid4());batch=str(uuid.uuid4());own=str(uuid.uuid4())
    c.execute("INSERT INTO lead_contact_points VALUES ('lead','email','confirmed_source','partner@example.test',%s)",(contact,))
    c.execute("INSERT INTO outreachsendbatches VALUES (%s,'approved')",(batch,))
    c.execute("INSERT INTO lead_workstreams(id,lead_id,workstream_type) VALUES (%s,'lead','localos_sales')",(own,))
    for stream,kind,business,mode in [(work,'business','a','localos_for_partner'),(own,'platform',None,'localos')]:
        campaign=str(uuid.uuid4());touch=str(uuid.uuid4())
        c.execute('''INSERT INTO outreach_campaigns(id,workstream_id,status,policy_json,business_id,scope_type,sender_mode,approved_at,approved_snapshot_hash)
            VALUES (%s,%s,'active','{}',%s,%s,%s,NOW(),'approval')''',(campaign,stream,business,kind,mode))
        c.execute("INSERT INTO outreach_campaign_touches(id,campaign_id,status,contact_point_id) VALUES (%s,%s,'queued',%s)",(touch,campaign,contact))
        c.execute('''INSERT INTO outreachsendqueue(id,batch_id,lead_id,workstream_id,sender_account_id,channel,
            campaign_touch_id,delivery_status,provider_name,recipient_value) VALUES (%s,%s,'lead',%s,%s,'email',%s,'queued','native_email','partner@example.test')''',
            (str(uuid.uuid4()),batch,stream,sender,touch))
    conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    candidates=service._load_email_reply_scope_candidates(sender)
    assert len(candidates)==2
    assert {row['recipient_value'] for row in candidates}=={'partner@example.test'}


def test_import_report_survives_retry_and_keeps_successful_rows(mail_db,monkeypatch):
    from services import outreach_import_recovery as recovery
    from services import operator_async_jobs as jobs
    conn,_,_,_=mail_db;c=conn.cursor()
    c.execute('''CREATE TABLE operator_async_jobs(id UUID PRIMARY KEY,user_id TEXT,business_id TEXT,kind TEXT,
        status TEXT,payload_json JSONB,result_json JSONB,error_text TEXT,created_at TIMESTAMPTZ DEFAULT NOW(),updated_at TIMESTAMPTZ DEFAULT NOW());''')
    monkeypatch.setattr(recovery,'authorize',lambda *args:None)
    ids={}
    def create(cursor,**kwargs):
        key=kwargs['idempotency_key']
        if key not in ids:
            ids[key]=str(uuid.uuid4());cursor.execute("INSERT INTO operator_async_jobs(id,user_id,business_id,kind,status,payload_json,result_json) VALUES (%s,'admin','a','partner_copy_import_batch','queued','{}','{}')",(ids[key],))
        return {'id':ids[key]}
    monkeypatch.setattr(jobs,'create_operator_async_job',create)
    batch=recovery.begin(c,'a',{'user_id':'admin'},[{'name':'First'},{'name':'Second'}])
    child=str(uuid.uuid4());c.execute("INSERT INTO operator_async_jobs(id,user_id,business_id,kind,status,payload_json,result_json) VALUES (%s,'admin','a','partner_copy_prepare','completed','{}','{\"id\":\"campaign\"}')",(child,))
    batch['rows'][0]['job_id']=child;batch['rows'][1].update(status='failed',error='Укажите контакт');recovery.write(c,batch);conn.commit()
    retry=recovery.begin(c,'a',{'user_id':'admin'},[{'name':'First'},{'name':'Second'}])
    assert retry['id']==batch['id'] and retry['rows'][0]['status']=='saved'
    recovery.fix_contact(c,'a',{'user_id':'admin'},batch['id'],1,'fixed@example.test')
    recovered=recovery.load(c,'a','admin',batch['id'])
    assert recovered['rows'][0]['campaignId']=='campaign' and recovered['rows'][1]['status']=='ready'
    assert recovered['rows'][1]['item']['contact']=='fixed@example.test'
    with pytest.raises(ValueError,match='Строка уже сохранена'):
        recovery.fix_contact(c,'a',{'user_id':'admin'},batch['id'],0,'changed@example.test')
    preserved=recovery.load(c,'a','admin',batch['id'])
    assert preserved['rows'][0]==recovered['rows'][0]
    assert preserved['rows'][1]==recovered['rows'][1]
    with pytest.raises(PermissionError):recovery.load(c,'b','admin',batch['id'])
    with pytest.raises(PermissionError):recovery.load(c,'a','other-user',batch['id'])


def test_no_reply_finalizer_respects_imported_human_reply_without_campaign_id(mail_db,monkeypatch):
    from services import outreach_campaign_service as campaigns
    conn,_,work,_=mail_db;c=conn.cursor()
    c.execute('ALTER TABLE outreach_campaigns ADD COLUMN last_reply_at timestamptz')
    c.execute('ALTER TABLE outreach_inbound_events ADD COLUMN campaign_id uuid')
    c.execute('CREATE TABLE outreach_learning_events(campaign_id uuid,outcome_type text)')
    closed=str(uuid.uuid4());untouched=str(uuid.uuid4());other_work=str(uuid.uuid4())
    for campaign,workstream in [(closed,work),(untouched,other_work)]:
        c.execute("INSERT INTO outreach_campaigns VALUES (%s,%s,'completed',NULL,'{}',NOW()-INTERVAL '10 days',NULL)",(campaign,workstream))
        c.execute("INSERT INTO outreach_campaign_touches(id,campaign_id,status) VALUES (%s,%s,'sent')",(str(uuid.uuid4()),campaign))
    c.execute("INSERT INTO outreach_inbound_events(id,workstream_id,is_human,provider_event_id) VALUES (%s,%s,TRUE,'manual-gmail-reply')",(str(uuid.uuid4()),work))
    c.execute("INSERT INTO outreach_inbound_events(id,workstream_id,is_human,provider_event_id) VALUES (%s,%s,FALSE,'technical-ack')",(str(uuid.uuid4()),other_work))
    recorded=[]
    monkeypatch.setattr(campaigns,'record_campaign_business_outcome',lambda cursor,campaign,*args,**kwargs: recorded.append(campaign) or {'reused':False})
    assert campaigns.finalize_no_reply_campaigns(c)==1
    assert recorded==[untouched]


def test_oauth_state_is_one_time_and_checks_the_mailbox_identity(mail_db,monkeypatch):
    from services import outreach_gmail_reader as gmail
    conn,sender,_,_=mail_db;c=conn.cursor()
    monkeypatch.setattr(gmail,'configuration',lambda:('client','secret','https://localos.pro/api/google/oauth/callback'))
    monkeypatch.setattr(gmail,'tokens',lambda data:{'scope':gmail.SCOPE,'refresh_token':'refresh','access_token':'access'})
    monkeypatch.setattr(gmail.GmailReader,'get',lambda *args:{'emailAddress':'owner@example.test'})
    monkeypatch.setattr(gmail,'encrypt_auth_data',lambda value:'encrypted')
    from urllib.parse import urlparse,parse_qs
    state=parse_qs(urlparse(gmail.begin(c,sender,'admin')).query)['state'][0]
    def authorize(cursor,identifier,user):return {'sender_identity':'owner@example.test'}
    assert str(gmail.finish(c,state,'code',authorize))==sender
    with pytest.raises(gmail.GmailReadError,match='expired'):gmail.finish(c,state,'code',authorize)
    other=parse_qs(urlparse(gmail.begin(c,sender,'admin')).query)['state'][0]
    monkeypatch.setattr(gmail.GmailReader,'get',lambda *args:{'emailAddress':'other@example.test'})
    with pytest.raises(gmail.GmailReadError,match='identity_mismatch'):gmail.finish(c,other,'code',authorize)


def test_route_setup_waits_for_explicit_import_and_parallel_pass_returns_busy(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as service
    conn,sender,_,schema=mail_db;c=conn.cursor()
    c.execute('UPDATE outreach_mail_connections SET auto_sync_enabled=TRUE')
    c.execute('UPDATE outreach_mail_routes SET import_enabled=FALSE');conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    # to_regclass probes public in production; the disposable fixture is isolated.
    c.execute('SELECT pg_advisory_lock(hashtextextended(%s,0))',('outreach-mail:'+sender,));conn.commit()
    assert service.sync_connection(sender,'business','a')=={'status':'busy'}
    c.execute('SELECT pg_advisory_unlock(hashtextextended(%s,0))',('outreach-mail:'+sender,));conn.commit()
    with pytest.raises(ValueError):service.sync_connection(sender,'business','a',reader=object())
    c.execute('SELECT COUNT(*) n FROM outreach_mail_messages');assert c.fetchone()['n']==0


def test_native_rfc_reply_is_not_projected_twice_by_history(mail_db):
    from services.outreach_mail_history import save_thread
    from psycopg2.extras import Json
    conn,sender,work,_=mail_db;c=conn.cursor()
    c.execute("INSERT INTO outreach_inbound_events(id,lead_id,workstream_id,sender_account_id,channel,provider_event_id,raw_payload_json) VALUES (%s,'lead',%s,%s,'email','old-folder-uid',%s)",(str(uuid.uuid4()),work,sender,Json({'message_id':'<m1@example.test>'})))
    c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute('SELECT COUNT(*) n FROM outreach_inbound_events');assert c.fetchone()['n']==1


def test_native_reply_and_technical_response_preserve_existing_tender_and_manual_task(mail_db):
    from services.outreach_inbound_service import set_reply_next_step
    conn,_,work,_=mail_db;c=conn.cursor()
    c.execute('ALTER TABLE lead_workstreams ADD COLUMN status_reason TEXT,ADD COLUMN state_changed_at TIMESTAMPTZ,ADD COLUMN updated_at TIMESTAMPTZ')
    set_reply_next_step(c,work,'replied','question','Ответить вручную')
    set_reply_next_step(c,work,'needs_attention','out_of_office','Проверить автоответ')
    c.execute('SELECT lifecycle_status,next_step,next_action_at FROM lead_workstreams WHERE id=%s',(work,));row=c.fetchone()
    assert row['lifecycle_status']=='tender' and row['next_step']=='Согласовать ТЗ' and row['next_action_at']
    c.execute("UPDATE lead_workstreams SET lifecycle_status='sent',status='waiting_reply' WHERE id=%s",(work,))
    set_reply_next_step(c,work,'replied','question','Ответить вручную')
    c.execute('SELECT lifecycle_status,next_step FROM lead_workstreams WHERE id=%s',(work,));row=c.fetchone()
    assert row['lifecycle_status']=='replied' and row['next_step']=='Согласовать ТЗ'


def test_native_import_cannot_bypass_gmail_label_routing_or_conflicts(mail_db):
    from services.outreach_mail_history import native_projection_status,save_thread
    conn,sender,work,_=mail_db;c=conn.cursor()
    assert native_projection_status(c,sender,'<m1@example.test>',work)=='pending'
    c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    assert native_projection_status(c,sender,'<m1@example.test>',work)=='duplicate'
    assert native_projection_status(c,sender,'<m1@example.test>',str(uuid.uuid4()))=='pending'
    save_thread(c,sender,provider_thread(['Label_A','Label_B']),routes,'owner@example.test',('business','a'))
    assert native_projection_status(c,sender,'<m1@example.test>',work)=='pending'

    c.execute('UPDATE outreach_mail_connections SET read_enabled=FALSE')
    assert native_projection_status(c,sender,'<m1@example.test>',work)=='pending'


def test_existing_native_peer_binding_precedes_an_ambiguous_contact(mail_db):
    from services.outreach_mail_history import save_thread
    conn,sender,work,_=mail_db;c=conn.cursor()
    c.execute("INSERT INTO prospectingleads VALUES ('other','Other','partner@example.test')")
    c.execute("INSERT INTO lead_workstreams(id,lead_id,client_business_id,workstream_type) VALUES (%s,'other','a','client_partnership')",(str(uuid.uuid4()),))
    c.execute("INSERT INTO outreach_thread_bindings VALUES (%s,%s,'email','active',NULL,'partner@example.test')",(sender,work))
    c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute('SELECT workstream_id FROM outreach_mail_threads');assert str(c.fetchone()['workstream_id'])==work


def test_exact_sent_message_binding_precedes_a_changed_contact(mail_db):
    from services.outreach_mail_history import save_thread
    conn,sender,work,_=mail_db;c=conn.cursor()
    c.execute("UPDATE prospectingleads SET email='old@example.test' WHERE id='lead'")
    c.execute("INSERT INTO prospectingleads VALUES ('other','Other','partner@example.test')")
    c.execute("INSERT INTO lead_workstreams(id,lead_id,client_business_id,workstream_type) VALUES (%s,'other','a','client_partnership')",(str(uuid.uuid4()),))
    c.execute("INSERT INTO outreachsendqueue(sender_account_id,workstream_id,channel,provider_message_id) VALUES (%s,%s,'email','<m2@example.test>')",(sender,work))
    c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute('SELECT workstream_id FROM outreach_mail_threads');assert str(c.fetchone()['workstream_id'])==work


def test_existing_native_thread_in_another_cabinet_blocks_new_body_import(mail_db):
    from services.outreach_mail_history import save_thread
    conn,sender,_,_=mail_db;c=conn.cursor();foreign=str(uuid.uuid4())
    c.execute("INSERT INTO lead_workstreams(id,lead_id,client_business_id,workstream_type) VALUES (%s,'lead','b','client_partnership')",(foreign,))
    c.execute("INSERT INTO outreach_thread_bindings VALUES (%s,%s,'email','active','<m1@example.test>','partner@example.test')",(sender,foreign))
    c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    assert save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))['conflicts']==1
    c.execute('SELECT status,business_id,workstream_id FROM outreach_mail_threads');row=c.fetchone()
    assert row['status']=='conflict' and row['business_id']=='b' and str(row['workstream_id'])==foreign
    c.execute('SELECT COUNT(*) n FROM outreach_mail_messages');assert c.fetchone()['n']==0
    c.execute('SELECT COUNT(*) n FROM outreach_inbound_events');assert c.fetchone()['n']==0


def test_a_pass_does_not_refetch_discovered_threads_but_watches_them_after_label_removal(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as service
    conn,sender,_,schema=mail_db;conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    class Reader:
        def __init__(self,unlabelled=False):self.calls=[];self.unlabelled=unlabelled
        def threads(self,*args):return {'threads':[] if self.unlabelled else [{'id':'thread-1'}]}
        def thread(self,identifier):
            self.calls.append(identifier);data=provider_thread(extra=self.unlabelled)
            if self.unlabelled:
                for message in data['messages']:message['labelIds']=[]
            return data
    reader=Reader();assert service.sync_connection(sender,'business','a',reader=reader)['complete']
    assert reader.calls==['thread-1']
    reader=Reader(True);assert service.sync_connection(sender,'business','a',reader=reader)['complete']
    assert reader.calls==['thread-1']
    c=conn.cursor();c.execute('SELECT COUNT(*) n FROM outreach_mail_messages');assert c.fetchone()['n']==3


@pytest.mark.parametrize('legacy',[False,True])
def test_delivery_report_links_the_failed_recipient_and_reclassifies_its_prior_projection(mail_db,legacy):
    from services import outreach_mail_history as service
    conn,sender,work,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    report={'id':'dsn','internalDate':'1796119200000','labelIds':['Label_A'],
        'payload':{'mimeType':'multipart/report','headers':[{'name':'From','value':'mailer-daemon@googlemail.com'},
            {'name':'Auto-Submitted','value':'auto-generated'},{'name':'Message-ID','value':'<dsn@example.test>'}]}}
    data=provider_thread();data['messages'].append(report)
    service.save_thread(c,sender,data,routes,'owner@example.test',('business','a'))
    c.execute("SELECT classification FROM outreach_inbound_events WHERE provider_event_id=%s",('gmail:'+sender+':dsn',));assert c.fetchone()['classification']=='out_of_office'
    event_provider='gmail:'+sender+':dsn'
    if legacy:
        c.execute("UPDATE outreach_inbound_events SET provider_event_id='legacy-dsn',classified_by='reply_tracking_v1' WHERE provider_event_id=%s",(event_provider,))
        event_provider='legacy-dsn'
    report['_delivery_status']={'is_dsn':True,'classification':'permanent_delivery_failure','recipient_emails':['partner@example.test'],'original_message_ids':[]}
    service.save_thread(c,sender,data,routes,'owner@example.test',('business','a'))
    c.execute("SELECT classification,is_human FROM outreach_mail_messages WHERE provider_message_id='dsn'");assert dict(c.fetchone())=={'classification':'permanent_delivery_failure','is_human':False}
    c.execute("SELECT classification,is_human FROM outreach_inbound_events WHERE provider_event_id=%s",(event_provider,));assert dict(c.fetchone())=={'classification':'permanent_delivery_failure','is_human':False}
    report['id']='standalone-dsn';report['payload']['headers'][-1]['value']='<standalone-dsn@example.test>'
    service.save_thread(c,sender,{'id':'standalone-dsn-thread','messages':[report]},routes,'owner@example.test',('business','a'))
    c.execute("SELECT workstream_id,status FROM outreach_mail_threads WHERE provider_thread_id='standalone-dsn-thread'");assert dict(c.fetchone())=={'workstream_id':work,'status':'active'}
    assert service.save_thread(c,sender,{'id':'standalone-dsn-thread','messages':[report]},routes,'owner@example.test',('business','a'))=={'threads':0,'messages':0,'conflicts':0}


def test_automatic_sync_defers_a_scope_with_an_active_manual_import(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as service
    from psycopg2.extras import Json
    conn,sender,_,schema=mail_db;c=conn.cursor()
    c.execute("CREATE TABLE operator_async_jobs(kind TEXT,status TEXT,business_id TEXT,payload_json JSONB)")
    c.execute("INSERT INTO operator_async_jobs VALUES ('outreach_mail_sync','queued','a',%s)",(Json({'sender_account_id':sender,'scope_type':'business'}),))
    c.execute("UPDATE outreach_mail_connections SET auto_sync_enabled=TRUE,result_json=%s",(Json({'business:b':{'attempted_at':'2026-12-01'}}),));conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    c.execute('CREATE TABLE public.outreach_mail_connections(present BOOLEAN)');conn.commit()
    calls=[];monkeypatch.setattr(service,'get_db_connection',connect)
    monkeypatch.setattr(service,'sync_connection',lambda *args:calls.append(args) or {'status':'checked'})
    try:
        service.sync_due_connection();assert calls[-1]==(sender,'business','b')
        c.execute("UPDATE operator_async_jobs SET status='completed'");conn.commit()
        service.sync_due_connection();assert calls[-1]==(sender,'business','a')
    finally:
        c.execute('DROP TABLE public.outreach_mail_connections');conn.commit()


def test_incremental_sync_reads_only_changes_and_tracks_unlabelled_reply(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as service
    conn,sender,work,schema=mail_db;conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    class Reader:
        def __init__(self):self.changed=False;self.full_reads=0;self.discovery=0;self.histories=[]
        def profile(self):return {'historyId':'100'}
        def threads(self,*args):self.discovery+=1;return {'threads':[{'id':'thread-1'}]}
        def thread(self,identifier,metadata=False):
            self.full_reads+=not metadata;data=provider_thread(extra=self.changed)
            if self.changed:data['messages'][-1]['labelIds']=[]
            return data
        def history(self,history_id,page_token=None):
            self.histories.append(history_id)
            return {'historyId':'102' if self.changed else '101','history':[{'messagesAdded':[{'message':{'id':'m3','threadId':'thread-1'}}]}] if self.changed else []}
    reader=Reader();assert service.sync_connection(sender,'business','a',reader=reader)['complete']
    discovery=reader.discovery;reader.changed=True
    assert service.sync_connection(sender,'business','a',reader=reader)['complete']
    assert reader.discovery==discovery and reader.histories[-1]=='101'
    c=conn.cursor();c.execute('SELECT COUNT(*) n FROM outreach_mail_messages');assert c.fetchone()['n']==3
    c.execute('SELECT last_checked_at,checked_version FROM outreach_mail_threads');row=c.fetchone();assert row['last_checked_at'] and row['checked_version']==1
    c.execute('SELECT COUNT(*) n FROM outreach_inbound_events');assert c.fetchone()['n']==2
    assert service.sync_connection(sender,'business','a',reader=reader)['messages']==0


def test_expired_incremental_cursor_restarts_full_scan_without_faking_success(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as service
    from services.outreach_gmail_reader import GmailHistoryExpired
    conn,sender,_,schema=mail_db;c=conn.cursor()
    c.execute("UPDATE outreach_mail_connections SET result_json=%s",(service.Json({'business:a':{'history_id':'old','version':1,'complete':True,'checked_at':'2026-12-01T00:00:00+00:00'}}),));conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
        db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(service,'get_db_connection',connect)
    class Reader:
        def profile(self):return {'historyId':'new'}
        def history(self,*args):raise GmailHistoryExpired('gmail_history_expired')
    result=service.sync_connection(sender,'business','a',reader=Reader())
    assert not result['complete'] and result['status']=='partial'
    c.execute('SELECT checkpoint_json,error_code,result_json FROM outreach_mail_connections');row=c.fetchone()
    assert row['checkpoint_json']['business:a']['stage']=='discover' and row['error_code'] is None
    assert row['result_json']['business:a']['checked_at']=='2026-12-01T00:00:00+00:00'


def test_scoped_oauth_state_keeps_selected_business_for_shared_sender(mail_db,monkeypatch):
    from services import outreach_gmail_reader as gmail
    conn,sender,_,_=mail_db;c=conn.cursor()
    monkeypatch.setattr(gmail,'configuration',lambda:('client','secret','https://localos.pro/callback'))
    gmail.begin(c,sender,'admin','business','a')
    c.execute('SELECT return_scope_type,return_business_id FROM outreach_mail_oauth_states')
    assert dict(c.fetchone())=={'return_scope_type':'business','return_business_id':'a'}


def test_cached_metadata_recheck_preserves_bodies_and_catches_cross_client_labels(mail_db):
    from services import outreach_mail_history as h
    conn,sender,_,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    h.save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute('SELECT body_text FROM outreach_mail_messages ORDER BY provider_message_id');bodies=[r['body_text'] for r in c.fetchall()]
    class Reader:
        def profile(self):return {}
        def thread(self,identifier,metadata=False):
            assert metadata
            data=provider_thread()
            for m in data['messages']:m['payload']['body']={}
            return data
    connection={'version':1,'mailbox_key':'owner@example.test'}
    assert h._read_sync_thread(c,Reader(),sender,'thread-1',routes,connection,'business','a',None)==dict(threads=0,messages=0,conflicts=0)
    c.execute('SELECT body_text FROM outreach_mail_messages ORDER BY provider_message_id');assert [r['body_text'] for r in c.fetchall()]==bodies
    class ConflictReader(Reader):
        def thread(self,identifier,metadata=False):
            data=super().thread(identifier,metadata=metadata);data['messages'][0]['labelIds']+=['Label_B'];return data
    assert h._read_sync_thread(c,ConflictReader(),sender,'thread-1',routes,connection,'business','a',None)['conflicts']==1
    c.execute('SELECT status FROM outreach_mail_threads');assert c.fetchone()['status']=='conflict'
    c.execute('SELECT COUNT(*) n FROM outreach_mail_messages');assert c.fetchone()['n']==2


def test_reviewed_technical_reply_keeps_its_classification_on_gmail_replay(mail_db):
    from services import outreach_mail_history as h
    conn,sender,_,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    h.save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute("UPDATE outreach_inbound_events SET classification='system_acknowledgement',is_human=FALSE,classified_by='manual_review'")
    replay=h.save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    assert replay==dict(threads=0,messages=0,conflicts=0)
    c.execute("SELECT classification,is_human FROM outreach_mail_messages WHERE direction='inbound'");assert dict(c.fetchone())==dict(classification='system_acknowledgement',is_human=False)
    c.execute('SELECT last_inbound_at FROM outreach_mail_threads');assert c.fetchone()['last_inbound_at'] is None


def test_interrupted_incremental_page_resumes_pending_thread_without_skipping_changes(mail_db,monkeypatch,postgres_container):
    from services import outreach_mail_history as h
    from services.outreach_gmail_reader import GmailReadError
    conn,sender,_,schema=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    def data(identifier,extra=False):
        payload=provider_thread(extra=extra);payload['id']=identifier
        if identifier=='second':
            for message in payload['messages']:
                message['id']+='-second'
                for header in message['payload']['headers']:
                    if header['name']=='Message-ID':header['value']=header['value'].replace('@','-second@')
        return payload
    for identifier in ['thread-1','second']:h.save_thread(c,sender,data(identifier),routes,'owner@example.test',('business','a'))
    c.execute('UPDATE outreach_mail_connections SET result_json=%s',(h.Json({'business:a':{'history_id':'100','complete':True,'version':1,'checked_at':'2026-12-01T00:00:00+00:00'}}),));conn.commit()
    def connect():
        db=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor);db.cursor().execute('SET search_path TO '+schema+',public');db.commit();return db
    monkeypatch.setattr(h,'get_db_connection',connect)
    class Reader:
        def __init__(self,fail=False):self.fail=fail;self.reads=[]
        def profile(self):return {'historyId':'100'}
        def history(self,identifier,page_token=None):
            assert identifier=='100'
            return {'historyId':'103'} if page_token else {'historyId':'102','nextPageToken':'next','history':[{'messagesAdded':[{'message':{'threadId':'thread-1'}},{'message':{'threadId':'second'}}]}]}
        def thread(self,identifier,metadata=False):
            self.reads.append(identifier)
            if self.fail and identifier=='second':raise GmailReadError('gmail_temporarily_unavailable')
            return data(identifier,extra=True)
    with pytest.raises(GmailReadError):h.sync_connection(sender,'business','a',reader=Reader(True))
    c.execute('SELECT checkpoint_json FROM outreach_mail_connections');assert c.fetchone()['checkpoint_json']['business:a']['pending']==['second'];conn.commit()
    reader=Reader();result=h.sync_connection(sender,'business','a',reader=reader)
    assert result['complete'] and result['messages']==2 and result['history_id']=='103' and set(reader.reads)=={'second'}
    c.execute('SELECT COUNT(*) n FROM outreach_mail_messages');assert c.fetchone()['n']==6


def test_existing_quarantine_blocks_send_after_a_quiet_incremental_pass(mail_db):
    from services import outreach_mail_history as h
    conn,sender,_,_=mail_db;c=conn.cursor()
    c.execute('UPDATE outreach_mail_connections SET result_json=%s',(h.Json({'business:a':{'complete':True,'version':1,'checked_at':datetime.now(timezone.utc).isoformat(),'conflicts':0}}),))
    h.quarantine_mail_thread(c,sender,'conflicted','multiple_client_labels',{'client_business_id':'a'})
    assert h.gmail_preflight(c,sender,'business','a')=='gmail_route_conflict'
    assert h.gmail_preflight(c,sender,'business','b')=='gmail_reply_check_required'


def test_platform_yougile_binding_does_not_borrow_integration_business_scope(mail_db,monkeypatch):
    from services import outreach_yougile_sync_service as y
    conn,_,client_work,_=mail_db;c=conn.cursor()
    c.execute('''CREATE TABLE agent_integrations(business_id TEXT,provider TEXT,status TEXT,config_json JSONB,auth_ref TEXT,updated_at TIMESTAMPTZ);
      CREATE TABLE outreach_external_task_bindings(id UUID PRIMARY KEY,business_id TEXT NOT NULL,workstream_id UUID,
       provider TEXT,external_task_id TEXT,external_url TEXT,status TEXT DEFAULT 'active',metadata_json JSONB DEFAULT '{}',
       last_synced_at TIMESTAMPTZ,created_at TIMESTAMPTZ,updated_at TIMESTAMPTZ,UNIQUE(workstream_id,provider));''')
    path=Path(__file__).resolve().parents[1]/'alembic_migrations/versions/20261210_outreach_task_scope.py'
    spec=importlib.util.spec_from_file_location('task_scope_migration',path);migration=importlib.util.module_from_spec(spec);spec.loader.exec_module(migration);monkeypatch.setattr(migration.op,'execute',c.execute);migration.upgrade();migration.upgrade()
    own=str(uuid.uuid4());c.execute("INSERT INTO prospectingleads VALUES ('own','Own partner','own@example.test')");c.execute("INSERT INTO lead_workstreams(id,lead_id,workstream_type,lifecycle_status,status) VALUES (%s,'own','localos_sales','replied','in_progress')",(own,))
    config=y.Json({'project_id':'localos','conversation_column_id':'next'})
    c.execute("INSERT INTO agent_integrations VALUES ('a','yougile','active',%s,'YOUGILE_TEST_KEY',NOW()),('b','yougile','active',%s,'YOUGILE_TEST_KEY',NOW())",(config,config));monkeypatch.setenv('YOUGILE_TEST_KEY','test-only')
    calls=[]
    def provider(method,path,**kwargs):
        calls.append((method,path))
        if method=='GET' and path.startswith('/tasks?'):return {'content':[]}
        if method=='POST':return {'id':'task'}
        return {'id':'task','columnId':'next'}
    monkeypatch.setattr(y,'_request',provider)
    assert y._sync_task(c,{'business_id':'a','workstream_id':own,'lead_id':'own','classification':'question'})=='task'
    c.execute('SELECT business_id,workstream_id FROM outreach_external_task_bindings');row=c.fetchone();assert row['business_id'] is None and str(row['workstream_id'])==own
    count=len(calls)
    with pytest.raises(RuntimeError,match='yougile_integration_missing'):y._sync_task(c,{'business_id':'b','workstream_id':client_work,'lead_id':'lead'})
    assert len(calls)==count


def test_new_thread_reads_full_history_once_and_still_refuses_foreign_routing(mail_db):
    from services import outreach_mail_history
    h=outreach_mail_history
    conn,sender,_,_=mail_db;c=conn.cursor();c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    class Reader:
        def profile(self):return {}
        def thread(self,identifier,metadata=False):
            assert not metadata, 'New history requires bodies; avoid a redundant metadata read'
            data=provider_thread();data['id']=identifier
            if identifier=='foreign':
                for message in data['messages']:message['labelIds']=['B']
            return data
    source={'version':1,'mailbox_key':'owner@example.test'}
    assert h._read_sync_thread(c,Reader(),sender,'foreign',routes,source,'business','a',None)==dict(threads=0,messages=0,conflicts=0)
    c.execute('SELECT COUNT(*) n FROM outreach_mail_threads');assert c.fetchone()['n']==0
    assert h._read_sync_thread(c,Reader(),sender,'new',routes,source,'business','a',None)==dict(threads=1,messages=2,conflicts=0)


def test_gmail_detail_links_each_message_in_the_verified_mailbox(mail_db):
    from services import outreach_mail_history
    h=outreach_mail_history
    conn,sender,_,_=mail_db;c=conn.cursor()
    c.execute('CREATE TABLE outreach_external_task_bindings(workstream_id UUID,external_url TEXT,status TEXT,metadata_json JSONB)')
    c.execute('ALTER TABLE outreach_campaign_touches ADD COLUMN subject TEXT,ADD COLUMN channel TEXT,ADD COLUMN scheduled_at TIMESTAMPTZ,ADD COLUMN approved_text TEXT,ADD COLUMN generated_text TEXT')
    c.execute('SELECT * FROM outreach_mail_routes');routes=[dict(r) for r in c.fetchall()]
    h.save_thread(c,sender,provider_thread(),routes,'owner@example.test',('business','a'))
    c.execute('SELECT id FROM outreach_mail_threads');identifier=str(c.fetchone()['id'])
    detail=h._gmail_thread_detail(c,identifier,'business','a')
    assert [m['original_url'] for m in detail['messages']]==[
        'https://mail.google.com/mail/u/?authuser=owner%40example.test#all/m1',
        'https://mail.google.com/mail/u/?authuser=owner%40example.test#all/m2']
    with pytest.raises(PermissionError):h._gmail_thread_detail(c,identifier,'business','b')
