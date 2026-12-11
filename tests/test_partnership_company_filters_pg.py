import uuid
import pytest
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from services.partnership_leads_service import _company_list_filter

@pytest.fixture()
def db(postgres_container):
    connection=psycopg2.connect(postgres_container.get_connection_url().replace('postgresql+psycopg2://','postgresql://'),cursor_factory=RealDictCursor)
    connection.autocommit=True;c=connection.cursor();schema='companies_'+uuid.uuid4().hex
    c.execute('CREATE SCHEMA '+schema);c.execute('SET search_path TO '+schema+',public')
    c.execute('''CREATE TABLE lead_workstreams(id text,business_id text,status text,lifecycle_status text,last_contact_at timestamptz,partnership_stage text);
      CREATE TABLE lead_relationship_states(workstream_id text,negotiation_stage text,do_not_call boolean);
      CREATE TABLE prior_messages(workstream_id text,body_text text);
      CREATE TABLE operator_async_jobs(business_id text,kind text,result_json jsonb);
      CREATE TABLE outreach_inbound_events(workstream_id text,is_human boolean);
      CREATE TABLE outreach_mail_threads(workstream_id text,last_inbound_at timestamptz,last_outbound_at timestamptz);
      INSERT INTO lead_workstreams VALUES ('new','a','unprocessed','discovered',NULL,'imported'),('needs','a','unprocessed','discovered',NULL,'imported'),('closed','a','unprocessed','closed_lost',NULL,'imported'),('gmail','a','unprocessed','discovered',NULL,'imported'),('foreign','b','unprocessed','discovered',NULL,'imported');
      INSERT INTO outreach_mail_threads VALUES ('gmail',NULL,NOW());
      INSERT INTO lead_workstreams VALUES ('do-not-call','a','unprocessed','discovered',NULL,'imported'),('legacy-reply','a','unprocessed','discovered',NULL,'imported');
      INSERT INTO lead_relationship_states VALUES ('do-not-call','new',TRUE);
      INSERT INTO prior_messages VALUES ('legacy-reply','Earlier reply');''')
    qualified={'verified_contact_workstream_ids':['new','closed','gmail'],'qualifications':{k:{'status':'qualified'} for k in ['new','closed','gmail']}}
    c.execute("INSERT INTO operator_async_jobs VALUES ('a','outreach_continue',%s),('b','outreach_continue',%s)",(Json(qualified),Json({'verified_contact_workstream_ids':['needs'],'qualifications':{'needs':{'status':'qualified'}}})))
    try:yield c
    finally:c.execute('DROP SCHEMA '+schema+' CASCADE');connection.close()

def selection(c, kind, state=None, task=''):
    clauses,params=_company_list_filter(c,'a',kind,state or {},task)
    where=' AND '.join(['active_ws.business_id=%s',*clauses])
    c.execute('SELECT id,COUNT(*) OVER() total FROM lead_workstreams active_ws LEFT JOIN lead_relationship_states relationship ON relationship.workstream_id=active_ws.id LEFT JOIN prior_messages prior_message ON prior_message.workstream_id=active_ws.id WHERE '+where+' ORDER BY id',('a',*params))
    return [dict(r) for r in c.fetchall()]

def test_global_filter_uses_qualifications_in_same_cabinet_and_excludes_existing_history(db):
    assert selection(db,'suitable')==[{'id':'new','total':1}]
    assert selection(db,'needs_decision')==[{'id':'needs','total':1}]
    assert selection(db,'excluded')==[{'id':'closed','total':2},{'id':'do-not-call','total':2}]

def test_explicit_search_never_reuses_qualification_from_other_searches(db):
    assert selection(db,'suitable',{},'selected-search')==[]

def test_all_keeps_history_and_count_independently_of_new_company_eligibility(db):
    assert len(selection(db,'all'))==6
    assert all(r['total']==6 for r in selection(db,'all'))
