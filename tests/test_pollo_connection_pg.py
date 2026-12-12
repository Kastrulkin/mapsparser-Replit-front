"""Real isolated PostgreSQL; all Pollo HTTP is mocked, including OAuth."""
import base64
import hashlib
import importlib.util
import json
import os
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import parse_qs, urlsplit

import pytest
import psycopg2
from psycopg2.extras import RealDictCursor

from services import pollo_connection
from services.pollo_mcp import PolloError


@pytest.fixture
def database(monkeypatch):
    dsn = os.getenv('POLLO_TEST_DATABASE_URL', '')
    parsed = urlsplit(dsn)
    if not dsn:
        pytest.skip('Set POLLO_TEST_DATABASE_URL to an isolated local test database')
    if parsed.hostname != '127.0.0.1' or not parsed.path.startswith('/localos_pollo_test'):
        pytest.fail('Only a dedicated local PostgreSQL test database is allowed')
    schema = 'pollo_' + uuid.uuid4().hex
    conn = psycopg2.connect(dsn, cursor_factory=RealDictCursor)
    c = conn.cursor()
    c.execute('CREATE SCHEMA ' + schema)
    c.execute('SET search_path TO ' + schema)
    c.execute('''CREATE TABLE users(id TEXT PRIMARY KEY,is_active BOOLEAN,is_superadmin BOOLEAN);
        CREATE TABLE businesses(id TEXT PRIMARY KEY,owner_id TEXT,network_id TEXT,is_active BOOLEAN);
        CREATE TABLE business_members(business_id TEXT,user_id TEXT,status TEXT,role TEXT);
        CREATE TABLE networks(id TEXT PRIMARY KEY,owner_id TEXT);
        CREATE TABLE network_members(network_id TEXT,user_id TEXT,status TEXT,role TEXT);
        INSERT INTO users VALUES ('owner',TRUE,FALSE),('other',TRUE,FALSE),('staff',TRUE,FALSE);
        INSERT INTO businesses VALUES ('biz','owner',NULL,TRUE),('foreign','other',NULL,TRUE);
        INSERT INTO business_members VALUES ('biz','staff','active','admin');''')
    path = Path(__file__).resolve().parents[1] / 'alembic_migrations/versions/20261211_pollo_mcp.py'
    spec = importlib.util.spec_from_file_location('pollo_migration_test', path)
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    module.op = SimpleNamespace(execute=c.execute)
    module.upgrade(); module.upgrade()
    conn.commit()
    monkeypatch.setenv('POLLO_MCP_ENABLED', 'true')
    monkeypatch.setenv('EXTERNAL_AUTH_SECRET_KEY', 'local-test-encryption-key-never-production')
    monkeypatch.setenv('POLLO_OAUTH_CLIENT_ID', 'test-client')
    monkeypatch.setenv('POLLO_OAUTH_REDIRECT_URI', 'https://localos.example/api/videos/pollo/oauth/callback')
    yield SimpleNamespace(conn=conn, cursor=c, schema=schema, dsn=dsn)
    conn.rollback()
    c.execute('DROP SCHEMA ' + schema + ' CASCADE')
    conn.commit(); conn.close()


def grant(db):
    started = pollo_connection.begin(db.cursor, 'biz', 'owner')
    db.conn.commit()
    query = parse_qs(urlsplit(started['authorization_url']).query)
    return started, query


def mocked_token(monkeypatch, refresh='refresh-next'):
    calls = []
    def exchange(data):
        calls.append(data)
        return {'access_token': 'test-access', 'refresh_token': refresh, 'expires_at': time.time() + 3600}
    monkeypatch.setattr(pollo_connection, 'token_request', exchange)
    return calls


def connected(db, monkeypatch, expired=False):
    mocked_token(monkeypatch)
    start, query = grant(db)
    pollo_connection.finish(db.cursor, query['state'][0], 'test-code', start['binding_cookie'], db.conn.commit)
    if expired:
        tokens = {'access_token': 'old', 'refresh_token': 'old-refresh', 'expires_at': 0, 'client_id': 'test-client'}
        db.cursor.execute('UPDATE business_pollo_connections SET credentials_encrypted=%s',
                          (pollo_connection.auth_encryption.encrypt_auth_data(json.dumps(tokens)),))
        db.conn.commit()


class ReadClient:
    def __init__(self, token, endpoint):
        self.token = token
    def catalog(self):
        return ['account_status', 'director_create_project', 'director_query', 'director_edit', 'director_export']
    def account(self):
        return {'available_credits': 20, 'subscription_active': False}


def test_pkce_cookie_encryption_callback_and_replay(database, monkeypatch):
    calls = mocked_token(monkeypatch)
    start, query = grant(database)
    assert query['code_challenge_method'] == ['S256']
    assert 'verifier' not in start['authorization_url'] and start['secure_cookie'] is True
    result = pollo_connection.finish(database.cursor, query['state'][0], 'test-code', start['binding_cookie'], database.conn.commit)
    expected = base64.urlsafe_b64encode(hashlib.sha256(calls[0]['code_verifier'].encode()).digest()).decode().rstrip('=')
    assert query['code_challenge'] == [expected]
    assert result == {'status': 'connected', 'business_id': 'biz', 'execution_enabled': False}
    database.cursor.execute('SELECT credentials_encrypted FROM business_pollo_connections')
    assert 'test-access' not in database.cursor.fetchone()['credentials_encrypted']
    database.cursor.execute('SELECT pkce_encrypted,used_at FROM business_pollo_oauth_states')
    state = database.cursor.fetchone()
    assert state['pkce_encrypted'] is None and state['used_at'] is not None
    with pytest.raises(PolloError, match='invalid_oauth_state'):
        pollo_connection.finish(database.cursor, query['state'][0], 'test-code', start['binding_cookie'], database.conn.commit)
    assert len(calls) == 1


@pytest.mark.parametrize('user,business', [('staff','biz'),('other','biz'),('owner','foreign')])
def test_only_actual_business_owner_can_connect(database, user, business):
    with pytest.raises(PermissionError):
        pollo_connection.begin(database.cursor, business, user)
    database.cursor.execute('SELECT COUNT(*) count FROM business_pollo_oauth_states')
    assert database.cursor.fetchone()['count'] == 0


def test_wrong_browser_cookie_and_expired_state_never_exchange(database, monkeypatch):
    calls = mocked_token(monkeypatch)
    start, query = grant(database)
    with pytest.raises(PolloError, match='invalid_oauth_state'):
        pollo_connection.finish(database.cursor, query['state'][0], 'code', 'wrong-browser-binding-'*3, database.conn.commit)
    database.cursor.execute("UPDATE business_pollo_oauth_states SET expires_at=NOW()-INTERVAL '1 second'")
    database.conn.commit()
    with pytest.raises(PolloError, match='invalid_oauth_state'):
        pollo_connection.finish(database.cursor, query['state'][0], 'code', start['binding_cookie'], database.conn.commit)
    assert calls == []


def test_disconnect_invalidates_pending_authorization(database, monkeypatch):
    calls = mocked_token(monkeypatch)
    start, query = grant(database)
    pollo_connection.disconnect(database.cursor, 'biz', 'owner'); database.conn.commit()
    with pytest.raises(PolloError, match='connection_changed'):
        pollo_connection.finish(database.cursor, query['state'][0], 'code', start['binding_cookie'], database.conn.commit)
    assert calls == []


def test_lost_exchange_consumes_state_before_network_failure(database, monkeypatch):
    start, query = grant(database)
    def uncertain(data):
        raise PolloError('oauth_exchange_uncertain')
    monkeypatch.setattr(pollo_connection, 'token_request', uncertain)
    with pytest.raises(PolloError):
        pollo_connection.finish(database.cursor, query['state'][0], 'code', start['binding_cookie'], database.conn.commit)
    database.conn.rollback()
    with pytest.raises(PolloError, match='invalid_oauth_state'):
        pollo_connection.finish(database.cursor, query['state'][0], 'code', start['binding_cookie'], database.conn.commit)


def test_rotated_refresh_is_durable_even_if_mcp_read_fails(database, monkeypatch):
    connected(database, monkeypatch, expired=True)
    calls = mocked_token(monkeypatch)
    class BrokenClient(ReadClient):
        def catalog(self):
            raise PolloError('mcp_read_failed')
    monkeypatch.setattr(pollo_connection, 'PolloReadClient', BrokenClient)
    with pytest.raises(PolloError):
        pollo_connection.preflight(database.cursor, 'biz', 'owner', database.conn.commit)
    database.conn.rollback()
    database.cursor.execute('SELECT credentials_encrypted FROM business_pollo_connections')
    saved = json.loads(pollo_connection.auth_encryption.decrypt_auth_data(database.cursor.fetchone()['credentials_encrypted']))
    assert saved['refresh_token'] == 'refresh-next' and len(calls) == 1


def test_two_workers_refresh_once(database, monkeypatch):
    connected(database, monkeypatch, expired=True)
    calls = mocked_token(monkeypatch)
    monkeypatch.setattr(pollo_connection, 'PolloReadClient', ReadClient)
    def run(_):
        conn = psycopg2.connect(database.dsn, options='-c search_path=' + database.schema,
                                cursor_factory=RealDictCursor)
        try:
            return pollo_connection.preflight(conn.cursor(), 'biz', 'owner', conn.commit)
        finally:
            conn.close()
    pool = ThreadPoolExecutor(max_workers=2)
    try:
        results = list(pool.map(run, range(2)))
    finally:
        pool.shutdown()
    assert len(calls) == 1
    assert all(r['director_tools_present'] and not r['execution_enabled'] for r in results)


def test_ambiguous_refresh_disables_connection_without_retry(database, monkeypatch):
    connected(database, monkeypatch, expired=True)
    calls = []
    def uncertain(data):
        calls.append(data); raise PolloError('oauth_exchange_uncertain')
    monkeypatch.setattr(pollo_connection, 'token_request', uncertain)
    for _ in range(2):
        with pytest.raises(PolloError):
            pollo_connection.preflight(database.cursor, 'biz', 'owner', database.conn.commit)
        database.conn.rollback()
    assert len(calls) == 1
    assert pollo_connection.status(database.cursor, 'biz', 'owner')['status'] == 'needs_reconnect'


def test_revoked_token_marks_connection_and_newer_grant_survives(database, monkeypatch):
    connected(database, monkeypatch)
    class Revoked(ReadClient):
        def catalog(self):
            raise PolloError('needs_reconnect')
    monkeypatch.setattr(pollo_connection, 'PolloReadClient', Revoked)
    with pytest.raises(PolloError):
        pollo_connection.preflight(database.cursor, 'biz', 'owner', database.conn.commit)
    assert pollo_connection.status(database.cursor, 'biz', 'owner')['status'] == 'needs_reconnect'
    database.conn.commit()
    connected(database, monkeypatch)
    class ReconnectedWhileReading(ReadClient):
        def catalog(self):
            database.cursor.execute('UPDATE business_pollo_connections SET version=version+1')
            database.conn.commit()
            raise PolloError('needs_reconnect')
    monkeypatch.setattr(pollo_connection, 'PolloReadClient', ReconnectedWhileReading)
    with pytest.raises(PolloError):
        pollo_connection.preflight(database.cursor, 'biz', 'owner', database.conn.commit)
    assert pollo_connection.status(database.cursor, 'biz', 'owner')['status'] == 'connected'


def test_owner_changed_or_client_changed_blocks_callback(database, monkeypatch):
    calls = mocked_token(monkeypatch)
    start, query = grant(database)
    monkeypatch.setenv('POLLO_OAUTH_CLIENT_ID', 'different-client')
    with pytest.raises(PolloError, match='configuration_changed'):
        pollo_connection.finish(database.cursor, query['state'][0], 'code', start['binding_cookie'], database.conn.commit)
    database.conn.rollback()
    monkeypatch.setenv('POLLO_OAUTH_CLIENT_ID', 'test-client')
    database.cursor.execute("UPDATE businesses SET owner_id='other' WHERE id='biz'")
    database.conn.commit()
    with pytest.raises(PermissionError):
        pollo_connection.finish(database.cursor, query['state'][0], 'code', start['binding_cookie'], database.conn.commit)
    assert calls == []


def test_flask_owner_flow_cookie_and_secret_redaction(database, monkeypatch):
    from flask import Flask
    from api import pollo_connection_api
    mocked_token(monkeypatch)
    monkeypatch.setattr(pollo_connection, 'PolloReadClient', ReadClient)
    monkeypatch.setattr(pollo_connection_api, 'require_auth_from_request', lambda: {'user_id':'owner'})
    monkeypatch.setattr(pollo_connection_api, 'DatabaseManager', lambda: SimpleNamespace(conn=database.conn, close=lambda: None))
    app = Flask(__name__); app.register_blueprint(pollo_connection_api.pollo_connection_bp)
    browser = app.test_client()
    start = browser.post('/api/videos/pollo/oauth/start', json={'business_id':'biz'}, base_url='https://localos.example')
    assert start.status_code == 200 and 'HttpOnly' in start.headers['Set-Cookie'] and 'Secure' in start.headers['Set-Cookie']
    assert 'binding_cookie' not in start.json
    query = parse_qs(urlsplit(start.json['authorization_url']).query)
    done = browser.get('/api/videos/pollo/oauth/callback', query_string={'state':query['state'][0],'code':'test-code'}, base_url='https://localos.example')
    assert done.status_code == 200 and done.json['status'] == 'connected'
    check = browser.post('/api/videos/pollo/preflight', json={'business_id':'biz'})
    assert check.status_code == 200 and check.json['account']['available_credits'] == 20
    assert 'test-access' not in check.text and 'refresh-next' not in check.text
    assert check.headers['Cache-Control'] == 'private, no-store'
    forbidden = browser.post('/api/videos/pollo/preflight', json={'business_id':'foreign'})
    assert forbidden.status_code == 403
    assert browser.post('/api/videos/pollo/tools/call', json={'name':'director_export'}).status_code == 404


def test_api_disabled_does_not_open_database(monkeypatch):
    from flask import Flask
    from api import pollo_connection_api
    monkeypatch.delenv('POLLO_MCP_ENABLED', raising=False)
    def forbidden():
        raise AssertionError('Disabled route must not open DB')
    monkeypatch.setattr(pollo_connection_api, 'DatabaseManager', forbidden)
    app = Flask(__name__); app.register_blueprint(pollo_connection_api.pollo_connection_bp)
    assert app.test_client().post('/api/videos/pollo/oauth/start').status_code == 503
