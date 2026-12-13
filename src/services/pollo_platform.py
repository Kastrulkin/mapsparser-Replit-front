"""Administrative shared OAuth grant; clients never receive provider history or tokens."""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from urllib.parse import urlencode

import auth_encryption
from services.business_permissions import load_actor
from services.operator_conversations import _row
from services.pollo_connection import configuration, _hash
from services.pollo_mcp import AUTHORIZE_URL, RESOURCE, PolloError, PolloReadClient, token_request


def admin(cursor, uid):
    if not load_actor(cursor, uid).get('is_superadmin'):
        raise PermissionError()


def lock(cursor):
    cursor.execute("SELECT pg_advisory_xact_lock(hashtextextended('pollo-platform-shared',0))")


def row(cursor):
    cursor.execute("SELECT * FROM pollo_platform_connection WHERE id='shared'")
    return _row(cursor, cursor.fetchone())


def begin(cursor, uid):
    admin(cursor, uid)
    config = configuration()
    if os.getenv('POLLO_OAUTH_GRANT_ORIGIN') == 'local-pilot':
        raise ValueError('Для этого аккаунта используется ранее выданный доступ локального OAuth-клиента. Повторный вход выполняется через локальное подключение с последующим переносом доступа на сервер; переход на localhost из production отключён.')
    lock(cursor)
    current = row(cursor)
    state, binding, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(32), secrets.token_urlsafe(48)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip('=')
    cursor.execute('''INSERT INTO pollo_platform_oauth_states
        (state_hash,user_id,binding_hash,pkce_encrypted,connection_version,expires_at)
        VALUES (%s,%s,%s,%s,%s,NOW()+INTERVAL '10 minutes')''',
        (_hash(state), uid, _hash(binding), auth_encryption.encrypt_auth_data(json.dumps({'verifier':verifier,**config})), current['version']))
    return {'authorization_url':AUTHORIZE_URL+'?'+urlencode({'response_type':'code','client_id':config['client_id'],
            'redirect_uri':config['redirect_uri'],'state':state,'code_challenge':challenge,
            'code_challenge_method':'S256','resource':RESOURCE}),
            'binding_cookie':binding,'secure_cookie':config['redirect_uri'].startswith('https:')}


def finish(cursor, state, code, binding, commit):
    config = configuration()
    if (not isinstance(state,str) or not 20<=len(state)<=256 or not isinstance(binding,str)
            or not 20<=len(binding)<=256 or not isinstance(code,str) or not 1<=len(code)<=8192):
        raise PolloError('invalid_oauth_callback')
    cursor.execute('''SELECT * FROM pollo_platform_oauth_states WHERE state_hash=%s
        AND used_at IS NULL AND expires_at>NOW() FOR UPDATE''',(_hash(state),))
    pending = _row(cursor,cursor.fetchone())
    if not pending or not hmac.compare_digest(pending['binding_hash'],_hash(binding)):
        raise PolloError('invalid_oauth_state')
    uid = pending['user_id']
    admin(cursor,uid); lock(cursor)
    current = row(cursor)
    saved = json.loads(auth_encryption.decrypt_auth_data(pending['pkce_encrypted']) or '{}')
    if current['version'] != pending['connection_version'] or any(saved.get(k)!=v for k,v in config.items()):
        raise PolloError('connection_changed')
    cursor.execute('UPDATE pollo_platform_oauth_states SET used_at=NOW(),pkce_encrypted=NULL WHERE state_hash=%s',(_hash(state),))
    commit()
    tokens = token_request({'grant_type':'authorization_code','client_id':config['client_id'],
                          'redirect_uri':config['redirect_uri'],'code':code,'code_verifier':saved['verifier']})
    admin(cursor,uid); lock(cursor)
    if row(cursor)['version'] != pending['connection_version']:
        raise PolloError('connection_changed')
    cursor.execute('''UPDATE pollo_platform_connection SET status='connected',connected_by=%s,
        credentials_encrypted=%s,version=version+1,grant_revision=grant_revision+1,catalog_json='{}',updated_at=NOW() WHERE id='shared' ''',
        (uid,auth_encryption.encrypt_auth_data(json.dumps({**tokens,'client_id':config['client_id']}))))
    commit()
    return {'status':'connected','scope':'platform','execution_enabled':False}


def disconnect(cursor, uid):
    admin(cursor,uid); lock(cursor)
    cursor.execute("""UPDATE pollo_platform_connection SET status='disconnected',credentials_encrypted=NULL,
        version=version+1,grant_revision=grant_revision+1,catalog_json='{}',updated_at=NOW() WHERE id='shared'""")
    return {'status':'disconnected'}


def client(cursor, commit, transport_class=None):
    config = configuration()
    lock(cursor)
    current = row(cursor)
    if current['status'] != 'connected' or not current.get('credentials_encrypted'):
        raise PolloError('not_connected')
    admin(cursor,current['connected_by'])
    tokens = json.loads(auth_encryption.decrypt_auth_data(current['credentials_encrypted']) or '{}')
    if tokens.get('client_id') != config['client_id']:
        raise PolloError('configuration_changed')
    if tokens.get('expires_at',0)<=time.time()+60:
        try:
            if not tokens.get('refresh_token'):
                raise PolloError('needs_reconnect')
            fresh = token_request({'grant_type':'refresh_token','client_id':config['client_id'],'refresh_token':tokens['refresh_token']})
            tokens = {**fresh,'client_id':config['client_id'],'refresh_token':fresh.get('refresh_token') or tokens['refresh_token']}
        except PolloError:
            cursor.execute("UPDATE pollo_platform_connection SET status='needs_reconnect',credentials_encrypted=NULL,version=version+1 WHERE id='shared'")
            commit()
            raise PolloError('needs_reconnect') from None
        cursor.execute("UPDATE pollo_platform_connection SET credentials_encrypted=%s,version=version+1,updated_at=NOW() WHERE id='shared'",
                       (auth_encryption.encrypt_auth_data(json.dumps(tokens)),))
    version = row(cursor)['version']
    commit()  # Rotated token must survive a later read failure.
    transport = (transport_class or PolloReadClient)(tokens['access_token'],config['endpoint'])
    try:
        tools = transport.catalog()
    except PolloError:
        import sys
        if sys.exception().code == 'needs_reconnect':
            lock(cursor)
            cursor.execute("UPDATE pollo_platform_connection SET status='needs_reconnect',credentials_encrypted=NULL,version=version+1 WHERE id='shared' AND version=%s",(version,))
            commit()
        raise
    return transport, tools, version


def refresh_catalog(cursor, uid, commit):
    admin(cursor,uid)
    transport, tools, version = client(cursor,commit)
    models = transport.read('list_models',{}).get('models',[])
    commands, seen, next_cursor = [], set(), None
    for _ in range(10):
        page = transport.read('list_creation_commands',{'limit':50,**({'cursor':next_cursor} if next_cursor else {})})
        commands.extend(page.get('commands',[]))
        next_cursor = page.get('nextCursor')
        if not next_cursor:
            break
        if next_cursor in seen:
            raise PolloError('invalid_tool_cursor')
        seen.add(next_cursor)
    else:
        raise PolloError('catalog_page_limit')
    account = transport.account()
    voices=transport.read('list_voices',{'source':'official','language':'Russian','page':1,'pageSize':100})
    catalog = {'models':models,'commands':commands,'tools':tools,'checked_at':time.time(),
               'voices':voices.get('voices',[])}
    # A late refresh must not repopulate a disconnected connection.
    cursor.execute("UPDATE pollo_platform_connection SET catalog_json=%s::jsonb WHERE id='shared' AND version=%s AND status='connected'",
                   (json.dumps(catalog),version))
    commit()
    return {'status':'connected','model_records':len(models),'recipes':len(commands),'tool_count':len(tools),'account':account}
