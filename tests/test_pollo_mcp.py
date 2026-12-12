import json
import time

import pytest
import requests

from services.pollo_mcp import PolloError, PolloReadClient, RESOURCE, TOKEN_URL, token_request
from services import pollo_connection


class Reply:
    def __init__(self, body=None, status=200, sse=False, session_id=None, raw=None):
        self.body = body
        self.status_code = status
        self.headers = {'Content-Type': 'text/event-stream' if sse else 'application/json'}
        if session_id:
            self.headers['Mcp-Session-Id'] = session_id
        self.raw = raw
        self.closed = False

    def json(self):
        return self.body

    def iter_content(self, chunk_size):
        if self.headers['Content-Type'] == 'text/event-stream':
            payload = (b'event: message\r\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\r\n\r\n'
                       + b'data: ' + json.dumps(self.body).encode() + b'\n\n')
            for start in range(0, len(payload), 17):
                yield payload[start:start + 17]
        else:
            yield self.raw if self.raw is not None else json.dumps(self.body).encode()

    def close(self):
        self.closed = True


class Server:
    def __init__(self, sse=False):
        self.calls = []
        self.sse = sse
        self.replies = []

    def post(self, url, **kwargs):
        self.calls.append((url, kwargs))
        message = kwargs['json']
        method = message['method']
        if method == 'initialize':
            result = {'protocolVersion': '2025-03-26', 'capabilities': {'tools': {}}}
        elif method == 'notifications/initialized':
            return Reply(status=202)
        elif method == 'tools/list':
            result = ({'tools': [{'name': 'director_edit'}], 'nextCursor': 'page2'}
                      if not message['params'] else {'tools': [{'name': 'account_status'}]})
        elif method == 'tools/call':
            result = {'content': [{'type': 'text', 'text': json.dumps({
                'credit': {'availableCredits': 20}, 'subscription': {'isActive': False}})}]}
        reply = Reply({'jsonrpc': '2.0', 'id': message['id'], 'result': result}, sse=self.sse,
                      session_id='test-session' if method == 'initialize' else None)
        self.replies.append(reply)
        return reply


@pytest.mark.parametrize('sse', [False, True])
def test_handshake_paging_account_and_session_are_read_only(sse):
    server = Server(sse)
    client = PolloReadClient('secret-token', session=server)
    assert client.catalog() == ['account_status', 'director_edit']
    assert client.account() == {'available_credits': 20, 'subscription_active': False}
    for url, call in server.calls:
        assert url == RESOURCE and call['allow_redirects'] is False
        assert call['timeout'] == (5, 20)
        if call['json']['method'] != 'initialize':
            assert call['headers']['Mcp-Session-Id'] == 'test-session'
    assert all(reply.closed for reply in server.replies)
    assert [call[1]['json']['params']['name'] for call in server.calls
            if call[1]['json']['method'] == 'tools/call'] == ['account_status']


@pytest.mark.parametrize('name', ['generate_video', 'generate_audio', 'director_export',
                                  'director_edit', 'director_create_project', 'upload_file'])
def test_side_effecting_tools_rejected_before_network(name):
    server = Server()
    client = PolloReadClient('secret', session=server)
    with pytest.raises(PolloError, match='operation_forbidden'):
        client._rpc('tools/call', {'name': name, 'arguments': {}})
    assert server.calls == []


def test_account_cannot_run_before_initialize():
    with pytest.raises(PolloError, match='initialize_required'):
        PolloReadClient('secret').account()


@pytest.mark.parametrize('endpoint', ['https://evil.invalid/mcp', 'http://mcp.pollo.ai/mcp',
                                     'https://mcp.pollo.ai/mcp?token=secret'])
def test_endpoint_cannot_redirect_credentials(endpoint):
    with pytest.raises(PolloError, match='invalid_endpoint'):
        PolloReadClient('secret', endpoint)


@pytest.mark.parametrize('status', [302, 401, 403, 404, 429, 500])
def test_http_failure_is_not_retried_or_disclosed(status):
    server = Server()
    reply = Reply({'token': 'do-not-expose'}, status=status)
    server.post = lambda *args, **kwargs: server.calls.append(kwargs) or reply
    error = pytest.raises(PolloError, PolloReadClient('secret', session=server).catalog)
    assert 'do-not-expose' not in str(error.value)
    assert len(server.calls) == 1 and reply.closed


def test_unbounded_json_fails_closed(monkeypatch):
    server = Server()
    reply = Reply(raw=b'x' * 100)
    server.post = lambda *args, **kwargs: reply
    monkeypatch.setattr('services.pollo_mcp.MAX_BYTES', 50)
    with pytest.raises(PolloError, match='mcp_response_limit'):
        PolloReadClient('secret', session=server).catalog()
    assert reply.closed


def test_wrong_id_response_fails_closed():
    server = Server()
    server.post = lambda *args, **kwargs: Reply({'jsonrpc':'2.0','id':'foreign','result':{}})
    with pytest.raises(PolloError, match='invalid_mcp_response'):
        PolloReadClient('secret', session=server).catalog()


@pytest.mark.parametrize('change', [{'token_type': 'Basic'}, {'expires_in': True},
                                   {'expires_in': -1}, {'access_token': 'bad\ntoken'}])
def test_oauth_token_contract_is_validated(change):
    body = {'access_token': 'access', 'refresh_token': 'refresh', 'token_type': 'Bearer', 'expires_in': 3600}
    body.update(change)
    server = Server()
    server.post = lambda *args, **kwargs: Reply(body)
    with pytest.raises(PolloError, match='invalid_token_response'):
        token_request({'code': 'private'}, server)


def test_oauth_pinned_resource_no_secret_client_auth_and_no_retry():
    calls = []
    def post(url, **kwargs):
        calls.append((url, kwargs))
        raise requests.Timeout('private-token-do-not-log')
    server = Server(); server.post = post
    with pytest.raises(PolloError, match='oauth_exchange_uncertain'):
        token_request({'grant_type': 'refresh_token', 'client_id': 'localos', 'refresh_token': 'private'}, server)
    assert len(calls) == 1 and calls[0][0] == TOKEN_URL
    assert calls[0][1]['data']['resource'] == RESOURCE
    assert calls[0][1]['allow_redirects'] is False


def test_default_disabled_and_no_dev_encryption_fallback(monkeypatch):
    monkeypatch.delenv('POLLO_MCP_ENABLED', raising=False)
    with pytest.raises(PolloError, match='disabled'):
        pollo_connection.configuration()
    monkeypatch.setenv('POLLO_MCP_ENABLED', 'true')
    monkeypatch.delenv('EXTERNAL_AUTH_SECRET_KEY', raising=False)
    with pytest.raises(PolloError, match='encryption_required'):
        pollo_connection.configuration()
