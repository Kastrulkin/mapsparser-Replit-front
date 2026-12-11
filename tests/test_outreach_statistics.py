from datetime import datetime, timezone
from services.outreach_statistics import aggregate, audience_role

NOW = datetime(2026,12,11,12,tzinfo=timezone.utc)

def test_gmail_receipt_and_imap_event_are_not_counted_twice_and_cohort_is_explicit():
    contexts=[{'id':'a','workstream_type':'localos_sales','lifecycle_status':'converted'}, {'id':'b','category':'Поставщик трансферов Riderra'}, {'id':'c'}]
    mail=[{'id':'m','workstream_id':'a','sender_account_id':'box','rfc_message_id':'<out>','provider_message_id':'gmailout','direction':'outbound','occurred_at':'2026-12-01T12:00:00Z'},
          {'id':'in','workstream_id':'a','sender_account_id':'box','rfc_message_id':'<reply>','provider_message_id':'gmailin','direction':'inbound','is_human':True,'classification':'question','occurred_at':'2026-12-02T12:00:00Z'},
          {'id':'first','workstream_id':'c','direction':'inbound','is_human':True,'occurred_at':'2026-12-02T12:00:00Z'}]
    queue=[{'id':'q','workstream_id':'a','sender_account_id':'box','provider_message_id':'out','sent_at':'2026-12-01T12:00:00Z','channel':'email','delivery_status':'sent'},
           {'id':'draft','workstream_id':'b','delivery_status':'queued'}, {'id':'missing','workstream_id':'b','delivery_status':'sent'}]
    events=[{'id':'e','workstream_id':'a','sender_account_id':'box','rfc_message_id':'<reply>','is_human':True,'classification':'question','occurred_at':'2026-12-02T12:00:00Z'}]
    result=aggregate(contexts,mail,queue,events,now=NOW)
    assert result['summary']=={'sent':1,'contacted':1,'human_replies':2,'replied':1,'reply_rate':100.0,'converted':1,'conversion_rate':100.0,'confirmed':0,'technical_replies':0,'unverified_sends':1}
    assert result['by_origin']=={'localos':1}
    assert aggregate(contexts,mail,queue,events,now=NOW,role='suppliers')['summary']['reply_rate'] is None

def test_mailbox_scope_future_dates_and_auto_replies():
    contexts=[{'id':'a'}]
    mail=[{'id':'x','workstream_id':'a','sender_account_id':box,'rfc_message_id':'<same>','direction':'outbound','occurred_at':'2026-12-01T12:00:00Z'} for box in ['one','two']]
    mail.extend([{'id':'ack','workstream_id':'a','direction':'inbound','is_human':False,'classification':'system_acknowledgement','occurred_at':'2026-12-02T12:00:00Z'}, {'id':'future','workstream_id':'a','direction':'outbound','occurred_at':'2027-01-01T00:00:00Z'}])
    result=aggregate(contexts,mail,[],[],now=NOW)
    assert result['summary']['sent']==2
    assert result['summary']['technical_replies']==1
    assert result['summary']['replied']==0
    assert result['by_role'][-1]['sent']==2

def test_audience_uses_existing_explicit_supplier_and_buyer_evidence():
    assert audience_role({'category':'Поставщик трансферов Riderra'})=='suppliers'
    assert audience_role({'buyer_project':True})=='clients'
    assert audience_role({'workstream_type':'localos_sales','category':'Bank'})=='partners'
    assert audience_role({'workstream_type':'localos_sales'})=='unknown'

def test_attested_manual_send_is_separate_from_provider_origin_and_small_rate_is_visible():
    contexts=[{'id':str(i),'lifecycle_status':'converted' if i==0 else 'waiting_reply'} for i in range(2000)]
    queue=[{'id':str(i),'workstream_id':str(i),'provider_message_id':str(i),'sent_at':'2026-12-01T12:00:00Z','provider_name':'manual_user','delivery_status':'sent','channel':'manual'} for i in range(2000)]
    result=aggregate(contexts,[],queue,[],now=NOW)
    assert result['by_origin']=={'manual':2000}
    assert result['summary']['conversion_rate']==0.05

def test_legacy_mailboxless_receipt_only_merges_a_unique_match_in_same_company_and_channel():
    contexts=[{'id':'a'},{'id':'b'}]
    mail=[{'id':'m','workstream_id':'a','sender_account_id':'box','rfc_message_id':'<out>','provider_message_id':'gmail','direction':'outbound','occurred_at':'2026-12-01T12:00:00Z'}]
    queue=[{'id':'legacy','workstream_id':'a','sender_account_id':None,'channel':'email','provider_message_id':'out','delivery_status':'sent','sent_at':'2026-12-01T12:00:00Z'},
           {'id':'tg','workstream_id':'a','channel':'telegram','provider_message_id':'out','delivery_status':'sent','sent_at':'2026-12-01T12:00:00Z'},
           {'id':'vk','workstream_id':'a','channel':'vk','provider_message_id':'out','delivery_status':'sent','sent_at':'2026-12-01T12:00:00Z'},
           {'id':'other','workstream_id':'b','channel':'email','provider_message_id':'out','delivery_status':'sent','sent_at':'2026-12-01T12:00:00Z'}]
    result=aggregate(contexts,mail,queue,[],now=NOW)
    assert result['summary']['sent']==4
    assert result['by_channel']=={'email':2,'telegram':1,'vk':1}
    # The same id in two mailboxes is ambiguous and may not erase a receipt.
    mail.append({**mail[0],'id':'m2','sender_account_id':'other-box'})
    assert aggregate(contexts,mail,queue[:1],[],now=NOW)['summary']['sent']==3
