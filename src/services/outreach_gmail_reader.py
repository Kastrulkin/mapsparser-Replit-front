"""Read-only Gmail transport. IDs survive label renames; no send/modify methods."""
import base64
import hashlib
import html
import json
import logging
import os
import re
import secrets
from time import sleep, monotonic
from datetime import datetime, timezone
from email.utils import getaddresses
from email import policy
from email.parser import BytesParser
from urllib.parse import urlencode

import requests
from auth_encryption import encrypt_auth_data, decrypt_auth_data
from pg_db_utils import get_db_connection
from services.outreach_email_adapter import normalize_email, _delivery_status_details

SCOPE = 'https://www.googleapis.com/auth/gmail.readonly'
API = 'https://gmail.googleapis.com/gmail/v1/users/me'
CALLBACK = 'https://localos.pro/api/outreach/gmail/oauth/callback'


class GmailReadError(ValueError):
    pass


class GmailTemporaryReadError(GmailReadError):
    pass


class GmailHistoryExpired(GmailReadError):
    pass


def configuration():
    import auth_encryption
    if not auth_encryption.CRYPTOGRAPHY_AVAILABLE or not os.getenv('EXTERNAL_AUTH_SECRET_KEY'):
        raise GmailReadError('mailbox_encryption_not_configured')
    client = os.getenv('GMAIL_READ_CLIENT_ID') or os.getenv('GOOGLE_CLIENT_ID')
    secret = os.getenv('GMAIL_READ_CLIENT_SECRET') or os.getenv('GOOGLE_CLIENT_SECRET')
    if not client or not secret:
        raise GmailReadError('gmail_oauth_configuration_missing')
    return client, secret, os.getenv('GMAIL_READ_REDIRECT_URI') or os.getenv('GOOGLE_REDIRECT_URI') or CALLBACK


def begin(cursor, sender_id, user_id, scope=None, business=None):
    client, _, redirect = configuration()
    state = 'gmail-read.'+secrets.token_urlsafe(32)
    cursor.execute('''INSERT INTO outreach_mail_oauth_states(state_hash,sender_account_id,user_id,expires_at,return_scope_type,return_business_id)
        VALUES (%s,%s,%s,NOW()+INTERVAL '10 minutes',%s,%s)''',
        (hashlib.sha256(state.encode()).hexdigest(), sender_id, user_id,scope,business))
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + urlencode({
        'response_type':'code','client_id':client,'redirect_uri':redirect,'scope':SCOPE,
        'state':state,'access_type':'offline','prompt':'consent'})


def tokens(data):
    try:
        response = requests.post('https://oauth2.googleapis.com/token', data=data, timeout=(10,30))
    except (requests.Timeout, requests.ConnectionError):
        raise GmailTemporaryReadError('gmail_temporarily_unavailable') from None
    if response.status_code == 429 or response.status_code >= 500:
        raise GmailTemporaryReadError('gmail_temporarily_unavailable')
    if response.status_code != 200:
        try:reason=response.json().get('error')
        except ValueError:reason=None
        safe_reason=reason if isinstance(reason,str) and reason in {'invalid_client','invalid_grant','invalid_scope','unauthorized_client','access_denied'} else 'unknown'
        logging.getLogger(__name__).warning('Gmail token exchange rejected: status=%s reason=%s',response.status_code,safe_reason)
        raise GmailReadError('gmail_authorization_required')
    result = response.json()
    if not result.get('access_token'):
        raise GmailReadError('gmail_authorization_required')
    return result


class GmailReader:
    def __init__(self, token, quota_key=None):
        self.token = token
        self.quota_key = quota_key
        self.calls = 0

    @classmethod
    def connected(cls, connection):
        client, secret, _ = configuration()
        refresh = decrypt_auth_data(connection['token_encrypted'])
        body = tokens({'grant_type':'refresh_token','refresh_token':refresh,'client_id':client,'client_secret':secret})
        return cls(body['access_token'], quota_key=connection.get('mailbox_key'))

    def get(self, resource, params=None):
        for attempt in range(3):
            try:
                return self._get_once(resource, params)
            except GmailTemporaryReadError:
                if attempt == 2:
                    raise
                sleep(2**attempt)

    def _get_once(self, resource, params=None):
        self.calls += 1
        if self.calls > 120:
            raise GmailReadError('gmail_read_budget_exceeded')
        try:
            response = self._request(resource, params)
        except (requests.Timeout, requests.ConnectionError):
            raise GmailTemporaryReadError('gmail_temporarily_unavailable') from None
        if response.status_code in {401,403}:
            reasons=set()
            try:
                error=response.json().get('error')
                if isinstance(error,dict):
                    reasons.update(item.get('reason') for item in error.get('errors') or [] if isinstance(item,dict) and isinstance(item.get('reason'),str))
                    reasons.update(item.get('reason') for item in error.get('details') or [] if isinstance(item,dict) and isinstance(item.get('reason'),str))
            except ValueError:pass
            safe_reasons=sorted(reasons & {'accessNotConfigured','SERVICE_DISABLED','insufficientPermissions','ACCESS_TOKEN_SCOPE_INSUFFICIENT','authError','dailyLimitExceeded','userRateLimitExceeded','rateLimitExceeded','domainPolicy'})
            logging.getLogger(__name__).warning('Gmail read rejected: status=%s reasons=%s',response.status_code,','.join(safe_reasons) or 'unknown')
            if reasons & {'accessNotConfigured','SERVICE_DISABLED'}:raise GmailReadError('gmail_api_not_enabled')
            if reasons & {'rateLimitExceeded','userRateLimitExceeded'}:raise GmailTemporaryReadError('gmail_temporarily_unavailable')
            if 'dailyLimitExceeded' in reasons:raise GmailReadError('gmail_temporarily_unavailable')
            raise GmailReadError('gmail_authorization_required')
        if response.status_code == 429 or response.status_code >= 500:
            raise GmailTemporaryReadError('gmail_temporarily_unavailable')
        if response.status_code == 404 and resource=='history':
            raise GmailHistoryExpired('gmail_history_expired')
        if response.status_code != 200:
            raise GmailReadError('gmail_read_failed')
        return response.json()

    def _request(self, resource, params):
        def read():
            return requests.get(API+'/'+resource, params=params,
                headers={'Authorization':'Bearer '+self.token}, timeout=(10,30))
        if not self.quota_key:
            return read()
        # Share the minute budget across workers and scopes of one mailbox.
        # This connection owns the session lock until close, including errors.
        if resource.startswith('threads/'):
            cost = 40 if (params or {}).get('format') in {'metadata','minimal'} else 120
        elif resource.startswith('messages/'):
            cost = 20 if (params or {}).get('format') in {'metadata','minimal'} else 60
        else:
            cost = 10 if resource=='threads' else 2 if resource=='history' else 1 if resource in {'labels','profile'} else 120
        conn = get_db_connection()
        try:
            conn.cursor().execute('SELECT pg_advisory_lock(hashtextextended(%s,0))',
                ('outreach-gmail-quota:'+self.quota_key,))
            started = monotonic()
            try:
                return read()
            finally:
                sleep(max(0, cost/80.0-(monotonic()-started)))
        finally:
            conn.close()

    def labels(self):
        return self.get('labels').get('labels', [])

    def profile(self):
        return self.get('profile')

    def history(self, history_id, page_token=None):
        params={'startHistoryId':history_id,'maxResults':100}
        if page_token:params['pageToken']=page_token
        return self.get('history',params)

    def threads(self, label_id, page_token=None):
        params={'labelIds':label_id,'maxResults':25,'includeSpamTrash':'true'}
        if page_token: params['pageToken']=page_token
        return self.get('threads', params)

    def thread(self, thread_id, *, metadata=False):
        params={'format':'metadata' if metadata else 'full'}
        if metadata:params['metadataHeaders']=['From','To','Message-ID','Subject','Date','X-Failed-Recipients']
        data = self.get('threads/'+thread_id, params)
        if not metadata:
            for message in data.get('messages') or []:
                payload = message.get('payload') or {}
                headers = {h.get('name','').lower():h.get('value','') for h in payload.get('headers') or []}
                if 'SENT' not in (message.get('labelIds') or []) and (payload.get('mimeType')=='multipart/report' or headers.get('x-failed-recipients')):
                    raw = self.get('messages/'+message['id'], {'format':'raw'})['raw']
                    parsed = BytesParser(policy=policy.default).parsebytes(base64.urlsafe_b64decode(raw+'='*(-len(raw)%4)))
                    message['_delivery_status'] = _delivery_status_details(parsed)
        return data


def finish(cursor, state, code, authorize):
    client, secret, redirect = configuration()
    cursor.execute('''SELECT * FROM outreach_mail_oauth_states WHERE state_hash=%s
        AND used_at IS NULL AND expires_at>NOW() FOR UPDATE''',(hashlib.sha256(state.encode()).hexdigest(),))
    row = cursor.fetchone()
    if not row: raise GmailReadError('gmail_oauth_state_expired')
    row=dict(row)
    sender=authorize(cursor,row['sender_account_id'],row['user_id'])
    token=tokens({'grant_type':'authorization_code','code':code,'client_id':client,'client_secret':secret,'redirect_uri':redirect})
    if SCOPE not in token.get('scope','').split() or not token.get('refresh_token'):
        raise GmailReadError('gmail_read_permission_missing')
    identity=normalize_email(GmailReader(token['access_token']).get('profile').get('emailAddress'))
    if identity != normalize_email(sender.get('sender_identity')):
        raise GmailReadError('gmail_mailbox_identity_mismatch')
    authorize(cursor,row['sender_account_id'],row['user_id'])
    cursor.execute('SELECT sender_account_id FROM outreach_mail_connections WHERE mailbox_key=%s AND sender_account_id<>%s',(identity,row['sender_account_id']))
    if cursor.fetchone():raise GmailReadError('gmail_mailbox_already_connected')
    cursor.execute('''INSERT INTO outreach_mail_connections(sender_account_id,mailbox_key,token_encrypted,read_enabled)
        VALUES (%s,%s,%s,TRUE) ON CONFLICT(sender_account_id) DO UPDATE SET
        mailbox_key=EXCLUDED.mailbox_key,token_encrypted=EXCLUDED.token_encrypted,read_enabled=TRUE,
        version=outreach_mail_connections.version+1,checkpoint_json='{}'::jsonb,updated_at=NOW()''',
        (row['sender_account_id'],identity,encrypt_auth_data(token['refresh_token'])))
    cursor.execute('UPDATE outreach_mail_oauth_states SET used_at=NOW() WHERE state_hash=%s',(row['state_hash'],))
    return row['sender_account_id']


def message_body(payload):
    plain=[];rich=[]
    def walk(part):
        data=(part.get('body') or {}).get('data')
        if data and part.get('mimeType') in {'text/plain','text/html'}:
            value=base64.urlsafe_b64decode(data+'='*(-len(data)%4)).decode('utf-8',errors='replace')
            (plain if part.get('mimeType')=='text/plain' else rich).append(value)
        for child in part.get('parts') or []: walk(child)
    walk(payload)
    return '\n'.join(plain) if plain else html.unescape(re.sub('<[^>]+>',' ', '\n'.join(rich)))


def normalize_message(message, own_email):
    payload=message.get('payload') or {}
    headers={str(x.get('name','')).lower():str(x.get('value','')) for x in payload.get('headers') or []}
    sender=next((normalize_email(x[1]) for x in getaddresses([headers.get('from','')]) if normalize_email(x[1])), '')
    recipients=[normalize_email(x[1]) for x in getaddresses([headers.get('to',''),headers.get('cc','')]) if normalize_email(x[1])]
    labels=message.get('labelIds') or []
    outgoing='SENT' in labels or sender==normalize_email(own_email)
    dsn = {} if outgoing else message.get('_delivery_status') or {}
    failed = [] if outgoing else [normalize_email(a) for _,a in getaddresses([headers.get('x-failed-recipients','')]) if normalize_email(a)]
    return {'provider_message_id':str(message['id']),'rfc_message_id':headers.get('message-id'),
        'direction':'outbound' if outgoing else 'inbound','from_email':sender,'to_emails':[address for address in recipients if address!=normalize_email(own_email)],
        'occurred_at':datetime.fromtimestamp(int(message['internalDate'])/1000,timezone.utc),
        'subject':headers.get('subject',''),'body_text':message_body(payload),
        'auto_submitted':headers.get('auto-submitted',''),'precedence':headers.get('precedence',''),
        'dsn_classification':dsn.get('classification'),'dsn_recipient_emails':dsn.get('recipient_emails') or failed,
        'dsn_original_message_ids':dsn.get('original_message_ids') or [],
        'has_attachments':any(p.get('filename') for p in payload.get('parts') or [])}
