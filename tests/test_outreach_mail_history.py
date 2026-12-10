import base64
from datetime import datetime,timedelta,timezone
import pytest
from services.outreach_mail_history import routing_decision,conversation_state,scope_key
from services.outreach_gmail_reader import normalize_message,GmailReader,GmailReadError


def test_label_conflicts_are_scoped_before_message_import():
    routes=[{'active':True,'label_id':'Label_1','scope_type':'business','business_id':'a'},
            {'active':True,'label_id':'Label_2','scope_type':'business','business_id':'b'}]
    assert routing_decision({'Label_1'},routes)==(('business','a'),None)
    assert routing_decision({'Label_1','Label_2'},routes)==(None,'multiple_client_labels')
    assert routing_decision({'Label_2'},routes,{'scope_type':'business','business_id':'a'})==(None,'existing_thread_scope_mismatch')
    assert routing_decision(set(),routes,{'scope_type':'business','business_id':'a'})==(('business','a'),None)


def test_label_rename_does_not_change_routing_and_platform_has_no_fake_business():
    routes=[{'active':True,'label_id':'Label_1','label_name':'Renamed','scope_type':'platform','business_id':None}]
    assert routing_decision({'Label_1'},routes)==(('platform',None),None)
    with pytest.raises(ValueError):scope_key('platform','fake-localos-business')


def test_manual_answer_after_inbound_means_waiting_partner_but_incomplete_history_never_does():
    incoming=datetime(2026,12,1,tzinfo=timezone.utc);outgoing=incoming+timedelta(hours=1)
    assert conversation_state(incoming,outgoing)=='waiting_partner'
    assert conversation_state(outgoing,incoming)=='needs_reply'
    assert conversation_state(incoming,outgoing,complete=False)=='history_unknown'
    assert conversation_state(incoming,outgoing,terminal=True)=='closed'


def test_normalization_uses_provider_ids_and_sent_label_for_manual_alias():
    message={'id':'abc','internalDate':'1796112000000','labelIds':['SENT'],'payload':{'mimeType':'text/plain',
        'headers':[{'name':'From','value':'Alias <alias@example.test>'},{'name':'To','value':'Partner <partner@example.test>'},
                   {'name':'Message-ID','value':'<rfc@example.test>'}],
        'body':{'data':base64.urlsafe_b64encode('Ручной ответ'.encode()).decode().rstrip('=')}}}
    normalized=normalize_message(message,'owner@example.test')
    assert normalized['direction']=='outbound'
    assert normalized['provider_message_id']=='abc'
    assert normalized['body_text']=='Ручной ответ'
    assert normalized['to_emails']==['partner@example.test']


def test_reader_has_bounded_read_contract_and_does_not_accept_provider_error_text(monkeypatch):
    class Response:
        status_code=403
        def json(self):return {'error':'secret provider content'}
    monkeypatch.setattr('services.outreach_gmail_reader.requests.get',lambda *a,**k:Response())
    with pytest.raises(GmailReadError,match='^gmail_authorization_required$'):GmailReader('private-token').labels()
    reader=GmailReader('token');reader.calls=120
    with pytest.raises(GmailReadError,match='budget'):reader.labels()


def test_installed_queue_keeps_time_and_pause_independent():
    from api.outreach_campaign_api import _message_queue_status,_message_queue_dimensions
    now=datetime.now(timezone.utc)
    row={'delivery_status':'queued','campaign_status':'approved','scheduled_at':now+timedelta(days=1)}
    assert _message_queue_dimensions(row,now=now)['timing']=='future'
    row['campaign_status']='paused'
    assert _message_queue_status(row,now=now)=='paused'
    assert _message_queue_dimensions(row,now=now)['readiness']=='paused'


def test_unknown_history_preflight_does_not_authorize_sending():
    from services.outreach_mail_history import gmail_preflight
    class Cursor:
        def execute(self,*args):pass
        def fetchone(self):
            if not hasattr(self,'started'):self.started=True;return {'present':True}
            return {'read_enabled':True,'version':2,'error_code':None,'result':{'version':1,'complete':True,'checked_at':datetime.now(timezone.utc).isoformat()}}
    assert gmail_preflight(Cursor(),'sender','platform',None)=='gmail_reply_check_required'


def test_conflict_resolution_is_explicit_and_a_third_scope_cannot_override_it():
    routes=[{'active':True,'label_id':'A','scope_type':'business','business_id':'a'},
            {'active':True,'label_id':'B','scope_type':'business','business_id':'b'}]
    previous={'scope_type':'business','business_id':'a','manual_scope':True}
    assert routing_decision({'A','B'},routes,previous)==(('business','a'),None)
    assert routing_decision({'B'},routes,previous)==(None,'existing_thread_scope_mismatch')


def test_fair_sync_rotates_quiet_and_pending_sources():
    from services import outreach_dispatch_loop as loop
    loop._LAST_EMAIL_SYNC_SENDER_ID=None
    sources=['quiet-client','active-client','localos']
    assert [loop.email_sync_sender_scope(sources)[0] for _ in range(3)]==sources


def test_dialog_cannot_claim_waiting_on_a_receipt_from_a_previous_configuration():
    from services.outreach_mail_history import thread_public
    now=datetime.now(timezone.utc)
    row={'id':'thread','provider_thread_id':'gmail-id','history_complete':True,'read_enabled':True,
         'last_inbound_at':now-timedelta(hours=2),'last_outbound_at':now-timedelta(hours=1),
         'connection_version':2,'sync_result':{'complete':True,'checked_at':now.isoformat(),'version':1}}
    assert thread_public(row)['state']=='history_unknown'
    row['sync_result']['version']=2
    assert thread_public(row)['state']=='waiting_partner'
    row['read_enabled']=False
    assert thread_public(row)['state']=='history_unknown'


def test_closed_company_cannot_be_shown_as_waiting_for_partner():
    from services.outreach_mail_history import thread_public
    now=datetime.now(timezone.utc)
    row={'id':'thread','provider_thread_id':'gmail-id','history_complete':True,'read_enabled':True,
         'last_outbound_at':now,'workstream_status':'not_relevant','connection_version':1,
         'sync_result':{'complete':True,'version':1,'checked_at':now.isoformat()}}
    assert thread_public(row)['state']=='closed'


def test_verified_thread_remains_usable_during_large_scope_scan():
    from services.outreach_mail_history import thread_public
    row=dict(id='thread',provider_thread_id='gmail',mailbox_key='owner@example.test',read_enabled=True,
             connection_version=4,checked_version=4,last_checked_at=datetime.now(timezone.utc),
             history_complete=True,error_code=None,sync_result={'complete':False,'version':4},
             last_inbound_at=datetime(2026,12,1,tzinfo=timezone.utc),last_outbound_at=datetime(2026,12,2,tzinfo=timezone.utc))
    assert thread_public(row)['state']=='waiting_partner'
    row['checked_version']=3
    assert thread_public(row)['state']=='history_unknown'
    row['checked_version']=4;row['error_code']='gmail_temporarily_unavailable'
    assert thread_public(row)['state']=='history_unknown'


def test_explicit_pause_is_visible_without_reopening_a_refusal():
    from services.outreach_mail_history import thread_public
    row=dict(id='thread',provider_thread_id='gmail',mailbox_key='owner@example.test',read_enabled=True,
             lifecycle_status='suppressed',workstream_status='paused',history_complete=True)
    assert thread_public(row)['state']=='paused'
    row['last_inbound_classification']='not_interested'
    assert thread_public(row)['state']=='closed'


def test_incremental_discovery_skips_unrelated_mail_but_keeps_tracked_unlabelled_replies():
    from services.outreach_mail_history import _history_threads
    response = {'history': [
        {'messages': [{'id': 'n', 'threadId': 'unrelated'}], 'messagesAdded': [{'message': {'id': 'n', 'threadId': 'unrelated', 'labelIds': ['SENT']}}]},
        {'messages': [{'id': 'r', 'threadId': 'tracked'}], 'messagesAdded': [{'message': {'id': 'r', 'threadId': 'tracked', 'labelIds': ['INBOX']}}]},
        {'messages': [{'id': 'a', 'threadId': 'new-label'}], 'labelsAdded': [{'message': {'id': 'a', 'threadId': 'new-label'}, 'labelIds': ['A']}]},
        {'labelsAdded': [{'message': {'id': 'b', 'threadId': 'foreign'}, 'labelIds': ['B']}]},
        {'messagesAdded': [{'message': {'id': 'c', 'threadId': 'conflict', 'labelIds': ['A', 'B']}}]},
    ]}
    assert _history_threads(response, {'A'}, {'tracked'}) == ['tracked', 'new-label', 'conflict']


@pytest.mark.parametrize('sender_scope,sender_business,routed,scope,business,expected', [
    ('platform', None, False, 'business', 'riderra', False),
    ('business', 'riderra', False, 'business', 'riderra', True),
    ('platform', None, True, 'business', 'meliora', True),
    ('platform', None, False, 'platform', None, True),
])
def test_unrouted_shared_sender_does_not_supply_another_clients_native_warning(sender_scope,sender_business,routed,scope,business,expected):
    from services.outreach_mail_history import list_sources
    class Cursor:
        query = ''
        def execute(self,query,*args):self.query=query
        def fetchall(self):
            return [{'id':'sender','scope_type':sender_scope,'business_id':sender_business,'routed':routed,'native_error':'stale_other_mailbox'}] if 'FROM outreach_sender_accounts' in self.query else []
        def fetchone(self):return {'unlinked':0,'threads':0}
    source=list_sources(Cursor(),scope,business)['sources'][0]
    assert source['native_applicable'] is expected
    assert source['native_error']==('stale_other_mailbox' if expected else None)
