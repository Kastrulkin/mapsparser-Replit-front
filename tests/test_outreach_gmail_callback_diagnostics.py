import logging
from flask import Flask
from services.outreach_gmail_reader import GmailReadError


def test_callback_logs_only_safe_reason_without_code_state_or_provider_text(monkeypatch, caplog):
    from api import outreach_mail_api as api
    class Connection:
        def cursor(self):return object()
        def rollback(self):pass
        def close(self):pass
    monkeypatch.setattr(api,'get_db_connection',Connection)
    def fail(*args):raise GmailReadError('gmail_authorization_required')
    monkeypatch.setattr(api.gmail,'finish',fail)
    app=Flask(__name__)
    with caplog.at_level(logging.WARNING), app.test_request_context('/callback?code=private-code&state=private-state'):
        response=api.gmail_callback_response()
    assert response.status_code==302
    assert 'gmail_authorization_required' in caplog.text
    assert 'private-code' not in caplog.text and 'private-state' not in caplog.text


def test_callback_never_logs_unknown_exception_content(monkeypatch,caplog):
    from api import outreach_mail_api as api
    class Connection:
        def cursor(self):return object()
        def rollback(self):pass
        def close(self):pass
    monkeypatch.setattr(api,'get_db_connection',Connection)
    def fail(*args):raise RuntimeError('secret-provider-response')
    monkeypatch.setattr(api.gmail,'finish',fail)
    app=Flask(__name__)
    with caplog.at_level(logging.WARNING),app.test_request_context('/callback?code=private&state=private'):
        response=api.gmail_callback_response()
    assert response.status_code==302
    assert 'RuntimeError' in caplog.text
    assert 'secret-provider-response' not in caplog.text


def test_disabled_gmail_api_is_reported_without_asking_for_reauthorization(monkeypatch):
    import pytest
    from services import outreach_gmail_reader as gmail
    class Response:
        status_code=403
        def json(self):return {'error':{'errors':[{'reason':'accessNotConfigured','message':'private provider text'}]}}
    monkeypatch.setattr(gmail.requests,'get',lambda *args,**kwargs:Response())
    with pytest.raises(GmailReadError,match='^gmail_api_not_enabled$'):
        gmail.GmailReader('private').get('profile')


import pytest

@pytest.mark.parametrize('reason',['rateLimitExceeded','userRateLimitExceeded','dailyLimitExceeded'])
def test_gmail_quota_is_temporary_not_revoked_authorization(monkeypatch,reason):
    from services import outreach_gmail_reader as gmail
    class Response:
        status_code=403
        def json(self):return {'error':{'errors':[{'reason':reason}]}}
    monkeypatch.setattr(gmail.requests,'get',lambda *args,**kwargs:Response())
    monkeypatch.setattr(gmail,'sleep',lambda delay:None)
    with pytest.raises(GmailReadError,match='^gmail_temporarily_unavailable$'):
        gmail.GmailReader('private').labels()


@pytest.mark.parametrize('status',[403,429,503])
def test_short_transient_failure_is_retried_before_abandoning_the_checkpoint(monkeypatch,status):
    from services import outreach_gmail_reader as gmail
    calls=[];waits=[]
    class Response:
        def __init__(self,code):self.status_code=code
        def json(self):return {'error':{'errors':[{'reason':'rateLimitExceeded'}]}} if self.status_code!=200 else {'labels':[{'id':'Label_A'}]}
    def request(*args,**kwargs):
        calls.append(True)
        return Response(status if len(calls)==1 else 200)
    monkeypatch.setattr(gmail.requests,'get',request)
    monkeypatch.setattr(gmail,'sleep',waits.append,raising=False)
    assert gmail.GmailReader('private').labels()==[{'id':'Label_A'}]
    assert len(calls)==2 and waits==[1]


def test_inline_retry_is_bounded_and_still_enforces_the_existing_read_budget(monkeypatch):
    from services import outreach_gmail_reader as gmail
    calls=[];waits=[]
    class Response:
        status_code=503
        def json(self):return {}
    def request(*args,**kwargs):calls.append(True);return Response()
    monkeypatch.setattr(gmail.requests,'get',request)
    monkeypatch.setattr(gmail,'sleep',waits.append,raising=False)
    with pytest.raises(GmailReadError,match='gmail_temporarily_unavailable'):gmail.GmailReader('private').labels()
    assert len(calls)==3 and waits==[1,2]
    calls.clear();waits.clear();reader=gmail.GmailReader('private');reader.calls=119
    with pytest.raises(GmailReadError,match='gmail_read_budget_exceeded'):reader.labels()
    assert len(calls)==1 and waits==[1]


def test_inventory_reads_only_headers_while_history_still_reads_full_messages(monkeypatch):
    from services import outreach_gmail_reader as gmail
    requests=[]
    class Response:
        status_code=200
        def json(self):return {'id':'thread-1','messages':[]}
    def request(*args,**kwargs):requests.append(kwargs['params']);return Response()
    monkeypatch.setattr(gmail.requests,'get',request)
    reader=gmail.GmailReader('private');reader.thread('thread-1',metadata=True);reader.thread('thread-1')
    assert requests[0]['format']=='metadata' and set(requests[0]['metadataHeaders'])>={'From','To','Message-ID'}
    assert requests[1]=={'format':'full'}


def test_shared_mailbox_callback_returns_to_selected_business(monkeypatch):
    from api import outreach_mail_api as api
    class Cursor:
        def execute(self,*args):pass
        def fetchone(self):return {'return_scope_type':'business','return_business_id':'meliora','user_id':'owner'}
    class Connection:
        def cursor(self):return Cursor()
        def commit(self):pass
        def rollback(self):pass
        def close(self):pass
    monkeypatch.setattr(api,'get_db_connection',Connection)
    monkeypatch.setattr(api.gmail,'finish',lambda *args:'shared-sender')
    authorized=[]
    monkeypatch.setattr(api.history,'authorize_scope',lambda *args,**kwargs:authorized.append(args[1:]))
    app=Flask(__name__)
    with app.test_request_context('/callback?code=private-code&state=private-state'):
        response=api.gmail_callback_response()
    assert response.status_code==302 and 'business_id=meliora' in response.location and 'scope_type=business' in response.location
    assert authorized==[('owner','business','meliora')]


def test_gmail_history_expiry_is_not_reported_as_revoked_access(monkeypatch):
    from services import outreach_gmail_reader as gmail
    class Response:
        status_code=404
        def json(self):return {}
    monkeypatch.setattr(gmail.requests,'get',lambda *args,**kwargs:Response())
    with pytest.raises(gmail.GmailHistoryExpired):gmail.GmailReader('private').history('expired')
