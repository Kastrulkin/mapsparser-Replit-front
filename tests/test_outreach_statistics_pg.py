import uuid
import psycopg2
import pytest
from psycopg2.extras import RealDictCursor, Json
from services.outreach_statistics import overview
from services.partnership_group_view import current_company_counts

@pytest.fixture()
def cursor(postgres_container):
    conn=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
    conn.autocommit=True;c=conn.cursor();schema='statistics_'+uuid.uuid4().hex
    c.execute('CREATE SCHEMA '+schema);c.execute('SET search_path TO '+schema+',public')
    c.execute('''CREATE TABLE prospectingleads(id text,name text,category text,partnership_stage text);
      CREATE TABLE lead_workstreams(id text,lead_id text,client_business_id text,workstream_type text,status text,lifecycle_status text,agreement_json jsonb,last_contact_at timestamptz);
      CREATE TABLE outreach_external_task_bindings(workstream_id text,metadata_json jsonb);
      CREATE TABLE outreach_campaigns(workstream_id text,policy_json jsonb);
      CREATE TABLE outreach_mail_threads(id text,workstream_id text,status text,last_inbound_at timestamptz,last_outbound_at timestamptz);
      CREATE TABLE outreach_mail_messages(id text,thread_id text,sender_account_id text,provider_message_id text,rfc_message_id text,direction text,occurred_at timestamptz,classification text,is_human boolean);
      CREATE TABLE outreachsendqueue(id text,workstream_id text,sender_account_id text,provider_message_id text,channel text,delivery_status text,sent_at timestamptz,provider_name text);
      CREATE TABLE outreach_inbound_events(id text,workstream_id text,sender_account_id text,channel text,provider_event_id text,raw_payload_json jsonb,classification text,is_human boolean,occurred_at timestamptz);
      CREATE TABLE outreach_mail_connections(sender_account_id text,last_success_at timestamptz,error_code text,read_enabled boolean,result_json jsonb);
      CREATE TABLE outreach_mail_routes(sender_account_id text,scope_type text,business_id text,active boolean,import_enabled boolean);
      CREATE TABLE lead_relationship_states(workstream_id text,negotiation_stage text,do_not_call boolean);
      CREATE TABLE sales_rooms(id text,lead_id text,workstream_id text);
      CREATE TABLE sales_room_messages(id text,room_id text,body_text text,direction text,author_type text,occurred_at timestamptz,created_at timestamptz);
      INSERT INTO prospectingleads VALUES ('la','A','Поставщик трансферов Riderra','imported'),('lb','B','Bank','imported'),('lc','C',NULL,'imported'),('ld','D',NULL,'imported');
      INSERT INTO lead_workstreams VALUES ('a','la','client-a','client_partnership','unprocessed','discovered','{}',NULL),('b','lb','client-b','client_partnership','unprocessed','discovered','{}',NULL),('c','lc','client-a','client_partnership','unprocessed','discovered','{}',NULL),('d','ld','client-a','client_partnership','unprocessed','closed_lost','{}',NULL);
      INSERT INTO outreach_mail_threads VALUES ('t','a','active',NOW(),NOW()),('foreign','b','active',NULL,NOW());
      INSERT INTO outreach_mail_messages VALUES ('o','t','box','go','<out>','outbound',NOW()-INTERVAL '2 days',NULL,FALSE),('i','t','box','gi','<IN>','inbound',NOW()-INTERVAL '1 day','question',TRUE),('x','foreign','box2','gx','<foreign>','outbound',NOW()-INTERVAL '1 day',NULL,FALSE);
      INSERT INTO outreachsendqueue VALUES ('q','a','box','out','email','sent',NOW()-INTERVAL '2 days','email');
      INSERT INTO outreach_inbound_events VALUES ('e','a','box','email','imap:1','{"message_id":"<in>"}','question',TRUE,NOW()-INTERVAL '1 day');
      INSERT INTO outreach_mail_connections VALUES ('box',NOW(),NULL,TRUE,'{"business:client-a":{"complete":true,"checked_at":"2026-12-01T00:00:00Z"}}');
      INSERT INTO outreach_mail_routes VALUES ('box','business','client-a',TRUE,TRUE);
      ALTER TABLE lead_workstreams ADD COLUMN partnership_outcome_json jsonb;
      ALTER TABLE prospectingleads ADD COLUMN raw_payload_json jsonb;
      CREATE TABLE businesses(id text,name text,address text);
      INSERT INTO businesses VALUES ('client-a','Client A','Address A'),('client-b','Client B',NULL);''')
    try:yield c
    finally:c.execute('DROP SCHEMA '+schema+' CASCADE');conn.close()

def test_real_query_deduplicates_receipts_and_rfc_events_and_keeps_tenants_separate(cursor):
    result=overview(cursor,'business','client-a',days=30)
    assert result['summary']['sent']==1
    assert result['summary']['human_replies']==1
    assert result['summary']['replied']==1
    assert result['by_role'][1]['sent']==1
    assert result['sync'][0]['last_success_at']=='2026-12-01T00:00:00Z'
    assert overview(cursor,'platform',None,days=30)['summary']['sent']==0
    assert overview(cursor,'platform',None,days=30,all_scopes=True)['summary']['sent']==2

def test_group_progress_rechecks_saved_qualified_companies_against_history_and_closure(cursor):
    task={'id':'old-group','business_id':'client-a','config':{'target_count':3},'state':{'lead_ids':['la','lb','lc','ld'], 'verified_contact_workstream_ids':['a','b','c','d'], 'qualifications':{key:{'status':'qualified'} for key in ['a','b','c','d']}}}
    assert current_company_counts(cursor,task)=={'eligible':1,'needs_decision':0,'excluded_from_new':1,'shortfall':2}
    cursor.execute("UPDATE lead_workstreams SET lifecycle_status='closed_lost' WHERE id='c'")
    assert current_company_counts(cursor,task)=={'eligible':0,'needs_decision':0,'excluded_from_new':2,'shortfall':3}


def test_creator_outreach_is_in_its_business_scope_and_never_in_platform_scope(cursor):
    cursor.execute("INSERT INTO prospectingleads(id,name,category,partnership_stage) VALUES ('creator-lead','Creator',NULL,'imported'); INSERT INTO lead_workstreams(id,lead_id,client_business_id,workstream_type,status,lifecycle_status,agreement_json,last_contact_at) VALUES ('creator','creator-lead','client-a','creator_collaboration','contacted','waiting_reply','{}',NOW()); INSERT INTO outreachsendqueue VALUES ('creator-send','creator','manual','receipt','telegram','sent',NOW()-INTERVAL '1 day','manual_user')")
    result=overview(cursor,'business','client-a',days=30)
    assert result['summary']['sent']==2
    assert result['by_role'][3]['sent']==1
    assert result['by_origin']['manual']==1
    assert overview(cursor,'platform',None,days=30)['summary']['sent']==0

def test_scope_comparison_is_only_returned_for_authorized_all_scope_request_and_preserves_totals(cursor):
    cursor.execute("UPDATE lead_workstreams SET lifecycle_status='converted',agreement_json=%s WHERE id='a'",(Json({'status':'confirmed'}),))
    normal=overview(cursor,'business','client-a',days=30)
    assert 'by_scope' not in normal
    result=overview(cursor,'platform',None,days=30,all_scopes=True)
    assert sum(s['sent'] for s in result['by_scope'])==result['summary']['sent']==2
    scoped=next(s for s in result['by_scope'] if s['business_id']=='client-a')
    assert scoped['label']=='Client A' and scoped['address']=='Address A'
    assert scoped['converted']==scoped['confirmed']==1 and scoped['conversion_rate']==100
    cursor.execute("UPDATE prospectingleads SET raw_payload_json=%s WHERE id='la'",(Json({'relationship_role':'supplier'}),))
    cursor.execute("UPDATE lead_workstreams SET partnership_outcome_json=%s WHERE id='a'",(Json({'relationship_roles':['existing_customer','supplier']}),))
    assert overview(cursor,'business','client-a',days=30)['by_role'][1]['sent']==1

def test_manual_review_is_read_from_the_exact_queue_record_in_the_same_workstream(cursor):
    evidence={'status':'confirmed','evidence_kind':'user_confirmed','queue_id':'manual','workstream_id':'c','channel':'vk','source_ref':{'draft_id':'owner-transcript'},'reported_date':'2026-12-01'}
    cursor.execute("INSERT INTO outreachsendqueue(id,workstream_id,channel,delivery_status) VALUES('manual','c','vk','sent')")
    cursor.execute('UPDATE lead_workstreams SET partnership_outcome_json=%s WHERE id=%s',(Json({'outreach_send_reviews':{'manual':evidence}}),'c'))
    result=overview(cursor,'business','client-a',days=0)
    assert result['summary']['sent']==2 and result['summary']['unverified_sends']==0
    assert result['by_origin']['manual']==1
    cursor.execute("UPDATE lead_workstreams SET partnership_outcome_json='{}' WHERE id='c'")
    assert overview(cursor,'business','client-a',days=0)['summary']['unverified_sends']==1
