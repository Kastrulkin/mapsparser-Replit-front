"""Owner-bound OAuth connection. Prepared locally; disabled by default."""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from urllib.parse import urlencode, urlsplit

import auth_encryption
from core.auth_helpers import verify_business_access
from services.business_permissions import load_actor
from services.operator_conversations import _row
from services.pollo_mcp import AUTHORIZE_URL, ENDPOINTS, RESOURCE, PolloError, PolloReadClient, token_request

CALLBACK_PATH = '/api/videos/pollo/oauth/callback'


def enabled():
    return os.getenv('POLLO_MCP_ENABLED', '').lower() in {'1', 'true'}


def configuration():
    if not enabled():
        raise PolloError('disabled')
    if not auth_encryption.CRYPTOGRAPHY_AVAILABLE or not os.getenv('EXTERNAL_AUTH_SECRET_KEY', '').strip():
        raise PolloError('encryption_required')
    client = os.getenv('POLLO_OAUTH_CLIENT_ID', '').strip()
    redirect = os.getenv('POLLO_OAUTH_REDIRECT_URI', '').strip()
    endpoint = os.getenv('POLLO_MCP_ENDPOINT', RESOURCE).strip()
    parsed = urlsplit(redirect)
    local = parsed.scheme == 'http' and parsed.hostname in {'127.0.0.1', 'localhost'}
    if (not client or len(client) > 512 or any(c.isspace() for c in client)
            or (parsed.scheme != 'https' and not local) or not parsed.hostname
            or parsed.username or parsed.password or parsed.query or parsed.fragment
            or parsed.path != CALLBACK_PATH or endpoint not in ENDPOINTS):
        raise PolloError('oauth_not_configured')
    return {'client_id': client, 'redirect_uri': redirect, 'endpoint': endpoint}


def authorize(cursor, business, user):
    actor = load_actor(cursor, user)
    allowed, owner = verify_business_access(cursor, business, actor)
    if not allowed or owner != user:
        raise PermissionError('Подключение Pollo доступно владельцу бизнеса.')


def installed(cursor):
    cursor.execute("SELECT to_regclass('business_pollo_connections') IS NOT NULL AND to_regclass('business_pollo_oauth_states') IS NOT NULL present")
    return bool(_row(cursor, cursor.fetchone()).get('present'))


def _hash(value):
    return hashlib.sha256(value.encode()).hexdigest()


def _lock(cursor, business):
    cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))', ('pollo-oauth:' + business,))


def _connection(cursor, business):
    cursor.execute('SELECT * FROM business_pollo_connections WHERE business_id=%s FOR UPDATE', (business,))
    return _row(cursor, cursor.fetchone())


def status(cursor, business, user):
    authorize(cursor, business, user)
    cursor.execute('SELECT status,version,connected_by FROM business_pollo_connections WHERE business_id=%s', (business,))
    row = _row(cursor, cursor.fetchone())
    return {'status': row.get('status', 'disconnected') if row.get('connected_by') == user else 'disconnected',
            'version': row.get('version', 0), 'execution_enabled': False}


def begin(cursor, business, user):
    config = configuration()
    authorize(cursor, business, user)
    _lock(cursor, business)
    row = _connection(cursor, business)
    state = secrets.token_urlsafe(32)
    binding = secrets.token_urlsafe(32)
    verifier = secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip('=')
    encrypted = auth_encryption.encrypt_auth_data(json.dumps({'verifier': verifier, **config}))
    cursor.execute('''INSERT INTO business_pollo_oauth_states
        (state_hash,business_id,user_id,binding_hash,pkce_encrypted,connection_version,expires_at)
        VALUES (%s,%s,%s,%s,%s,%s,NOW()+INTERVAL '10 minutes')''',
        (_hash(state), business, user, _hash(binding), encrypted, row.get('version', 0)))
    return {'authorization_url': AUTHORIZE_URL + '?' + urlencode({
        'response_type': 'code', 'client_id': config['client_id'], 'redirect_uri': config['redirect_uri'],
        'state': state, 'code_challenge': challenge, 'code_challenge_method': 'S256', 'resource': RESOURCE}),
        'binding_cookie': binding, 'secure_cookie': config['redirect_uri'].startswith('https:')}


def finish(cursor, state, code, binding, commit):
    config = configuration()
    if (not isinstance(state, str) or not 20 <= len(state) <= 256 or not isinstance(binding, str)
            or not 20 <= len(binding) <= 256 or not isinstance(code, str) or not 1 <= len(code) <= 8192):
        raise PolloError('invalid_oauth_callback')
    cursor.execute('''SELECT * FROM business_pollo_oauth_states WHERE state_hash=%s
        AND used_at IS NULL AND expires_at>NOW() FOR UPDATE''', (_hash(state),))
    row = _row(cursor, cursor.fetchone())
    if not row or not hmac.compare_digest(row['binding_hash'], _hash(binding)):
        raise PolloError('invalid_oauth_state')
    business, user = row['business_id'], row['user_id']
    authorize(cursor, business, user)
    _lock(cursor, business)
    connection = _connection(cursor, business)
    if connection.get('version', 0) != row['connection_version']:
        raise PolloError('connection_changed')
    saved = json.loads(auth_encryption.decrypt_auth_data(row['pkce_encrypted']) or '{}')
    if any(saved.get(k) != v for k, v in config.items()):
        raise PolloError('configuration_changed')
    cursor.execute('UPDATE business_pollo_oauth_states SET used_at=NOW(),pkce_encrypted=NULL WHERE state_hash=%s', (_hash(state),))
    # Persist consumption before remote exchange; never replay an ambiguous code.
    commit()
    tokens = token_request({'grant_type': 'authorization_code', 'code': code,
        'client_id': config['client_id'], 'redirect_uri': config['redirect_uri'], 'code_verifier': saved['verifier']})
    tokens['client_id'] = config['client_id']
    _lock(cursor, business)
    authorize(cursor, business, user)
    current = _connection(cursor, business)
    if current.get('version', 0) != row['connection_version']:
        raise PolloError('connection_changed')
    cursor.execute('''INSERT INTO business_pollo_connections
        (business_id,connected_by,status,credentials_encrypted) VALUES (%s,%s,'connected',%s)
        ON CONFLICT(business_id) DO UPDATE SET connected_by=EXCLUDED.connected_by,status='connected',
        credentials_encrypted=EXCLUDED.credentials_encrypted,version=business_pollo_connections.version+1,updated_at=NOW()''',
        (business, user, auth_encryption.encrypt_auth_data(json.dumps(tokens))))
    commit()
    return {'status': 'connected', 'business_id': business, 'execution_enabled': False}


def disconnect(cursor, business, user):
    authorize(cursor, business, user)
    _lock(cursor, business)
    # Tombstone keeps a version even when no prior connection existed.
    cursor.execute('''INSERT INTO business_pollo_connections(business_id,connected_by,status)
        VALUES (%s,%s,'disconnected') ON CONFLICT(business_id) DO UPDATE SET
        status='disconnected',credentials_encrypted=NULL,version=business_pollo_connections.version+1,updated_at=NOW()''',
        (business, user))
    return {'status': 'disconnected', 'execution_enabled': False}


def preflight(cursor, business, user, commit):
    config = configuration()
    authorize(cursor, business, user)
    _lock(cursor, business)
    row = _connection(cursor, business)
    if not row or row['status'] != 'connected' or row['connected_by'] != user:
        raise PolloError('not_connected')
    tokens = json.loads(auth_encryption.decrypt_auth_data(row['credentials_encrypted']) or '{}')
    if tokens.get('client_id') != config['client_id']:
        raise PolloError('configuration_changed')
    saved_version = row['version']
    if tokens.get('expires_at', 0) <= time.time() + 60:
        try:
            if not tokens.get('refresh_token'):
                raise PolloError('needs_reconnect')
            fresh = token_request({'grant_type': 'refresh_token', 'client_id': config['client_id'],
                                   'refresh_token': tokens['refresh_token']})
            tokens = {**fresh, 'client_id': config['client_id'],
                      'refresh_token': fresh.get('refresh_token') or tokens['refresh_token']}
        except PolloError:
            cursor.execute("UPDATE business_pollo_connections SET status='needs_reconnect',credentials_encrypted=NULL,version=version+1,updated_at=NOW() WHERE business_id=%s", (business,))
            commit()
            raise PolloError('needs_reconnect') from None
        cursor.execute('''UPDATE business_pollo_connections SET credentials_encrypted=%s,
            version=version+1,updated_at=NOW() WHERE business_id=%s''',
            (auth_encryption.encrypt_auth_data(json.dumps(tokens)), business))
        saved_version += 1
    # Persist rotated refresh tokens BEFORE subsequent MCP reads can fail.
    commit()
    client = PolloReadClient(tokens.get('access_token'), config['endpoint'])
    try:
        tools = client.catalog()
        required = {'director_create_project', 'director_query', 'director_edit', 'director_export'}
        account = client.account() if 'account_status' in tools else None
    except PolloError:
        import sys
        if sys.exception().code == 'needs_reconnect':
            _lock(cursor, business)
            # A revoked old token must not disconnect a newer OAuth connection.
            cursor.execute('''UPDATE business_pollo_connections SET status='needs_reconnect',
                credentials_encrypted=NULL,version=version+1,updated_at=NOW()
                WHERE business_id=%s AND version=%s AND connected_by=%s''', (business, saved_version, user))
            commit()
        raise
    return {'status': 'available', 'tools': tools, 'director_tools_present': required.issubset(tools),
            'account': account, 'execution_enabled': False}
