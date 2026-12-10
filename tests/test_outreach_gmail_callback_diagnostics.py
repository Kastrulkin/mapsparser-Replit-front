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
    with pytest.raises(GmailReadError,match='^gmail_temporarily_unavailable$'):
        gmail.GmailReader('private').labels()
