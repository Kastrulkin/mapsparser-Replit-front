import base64
from email import policy
from email.parser import BytesParser
import pytest
from services import outreach_email_adapter,outreach_gmail_reader,outreach_safety_service


GLOBAL_REPORT=b'''From: Mail Delivery Subsystem <mailer-daemon@googlemail.com>\r
To: owner@example.test\r
Auto-Submitted: auto-generated\r
X-Failed-Recipients: partner@example.test\r
Message-ID: <dsn@example.test>\r
Content-Type: multipart/report; report-type=global-delivery-status; boundary="report"\r
\r
--report\r
Content-Type: text/plain; charset=utf-8\r
\r
Delivery failed.\r
--report\r
Content-Type: message/global-delivery-status\r
\r
Reporting-MTA: dns; googlemail.com\r
X-Original-Message-ID: <original@example.test>\r
\r
Final-Recipient: rfc822; partner@example.test\r
Action: failed\r
Status: 5.7.1\r
\r
--report--\r
'''


def test_existing_dsn_parser_recognizes_utf8_global_delivery_status():
    parsed=BytesParser(policy=policy.default).parsebytes(GLOBAL_REPORT)
    details=outreach_email_adapter._delivery_status_details(parsed)
    assert details=={'is_dsn':True,'recipient_emails':['partner@example.test'],
        'original_message_ids':['<original@example.test>'],'classification':'permanent_delivery_failure'}


def test_gmail_delivery_report_reuses_native_parser_and_is_not_an_out_of_office(monkeypatch):
    gmail=outreach_gmail_reader;calls=[]
    def get(resource,params=None):
        calls.append((resource,params))
        if resource.startswith('messages/'):
            return {'raw':base64.urlsafe_b64encode(GLOBAL_REPORT).decode()}
        return {'id':'thread-1','messages':[{'id':'dsn','internalDate':'1796112000000','labelIds':['Label_A'],
            'payload':{'mimeType':'multipart/report','headers':[{'name':'From','value':'mailer-daemon@googlemail.com'},
                {'name':'Auto-Submitted','value':'auto-generated'},{'name':'Message-ID','value':'<dsn@example.test>'}]}}]}
    reader=gmail.GmailReader('private');monkeypatch.setattr(reader,'get',get)
    data=reader.thread('thread-1');message=gmail.normalize_message(data['messages'][0],'owner@example.test')
    assert message['dsn_classification']=='permanent_delivery_failure'
    assert message['dsn_recipient_emails']==['partner@example.test']
    assert message['dsn_original_message_ids']==['<original@example.test>']
    classified=outreach_safety_service.classify_inbound_event({'classification':message['dsn_classification'],'auto_submitted':message['auto_submitted']})
    assert classified['classification']=='permanent_delivery_failure' and not classified['is_human']
    assert [c[0] for c in calls]==['threads/thread-1','messages/dsn']
    calls.clear();reader.thread('thread-1',metadata=True)
    assert [c[0] for c in calls]==['threads/thread-1']


@pytest.mark.parametrize('exception',[outreach_gmail_reader.requests.Timeout,outreach_gmail_reader.requests.ConnectionError])
def test_transport_interruption_gets_the_existing_bounded_read_retry(monkeypatch,exception):
    gmail=outreach_gmail_reader;calls=[];waits=[]
    class Response:
        status_code=200
        def json(self):return {'labels':[]}
    def request(*args,**kwargs):
        calls.append(True)
        if len(calls)==1:raise exception('private provider transport detail')
        return Response()
    monkeypatch.setattr(gmail.requests,'get',request);monkeypatch.setattr(gmail,'sleep',waits.append)
    assert gmail.GmailReader('private').labels()==[]
    assert len(calls)==2 and waits==[1]


@pytest.mark.parametrize('status',[429,503])
def test_oauth_server_failure_is_temporary_and_does_not_replay_the_exchange(monkeypatch,status):
    gmail=outreach_gmail_reader;calls=[]
    class Response:
        status_code=status
        def json(self):return {'error':'server_error'}
    def post(*args,**kwargs):calls.append(True);return Response()
    monkeypatch.setattr(gmail.requests,'post',post)
    with pytest.raises(gmail.GmailReadError,match='gmail_temporarily_unavailable'):gmail.tokens({'grant_type':'authorization_code'})
    assert len(calls)==1


def test_refresh_transport_failure_keeps_a_temporary_error_without_reconsent(monkeypatch):
    gmail=outreach_gmail_reader
    def post(*args,**kwargs):raise gmail.requests.Timeout('private transport details')
    monkeypatch.setattr(gmail.requests,'post',post)
    with pytest.raises(gmail.GmailReadError,match='gmail_temporarily_unavailable'):gmail.tokens({'grant_type':'refresh_token'})
