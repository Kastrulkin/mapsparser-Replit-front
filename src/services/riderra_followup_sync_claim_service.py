"""Native-only pre-queue IMAP scope for at most five approved Riderra replies.

This is deliberately *not* an approval or a queue.  It gives the one native
reply-sync worker a short-lived, manifest-bound reason to inspect the complete
history of an old existing thread before an ordinary follow-up approval may be
created.
"""
from datetime import datetime, timedelta, timezone
import uuid

from psycopg2.extras import Json
from services.outreach_followup_service import (
    RIDERRA_AUTHORIZATION_REFERENCE, RIDERRA_BUSINESS_ID,
    RIDERRA_PACKAGE_SHA256, RIDERRA_SENDER_ACCOUNT_ID,
    RIDERRA_SENDER_IDENTITY, _validated_riderra_manifest,
)

CLAIM_EVENT = 'riderra_followup_sync_claim_v1'
CLAIM_TTL_SECONDS = 300

def _row(row):
    return dict(row) if row else {}


def _timestamp(value):
    if isinstance(value, datetime):
        parsed = value
    elif isinstance(value, str):
        try:
            parsed = datetime.fromisoformat(value.replace('Z', '+00:00'))
        except ValueError:
            return None
    else:
        return None
    if parsed.tzinfo is None:
        return None
    return parsed.astimezone(timezone.utc)

def create_sync_claim(cursor, *, actor_id, authorization_event_id, record_ids):
    """Create an expiring IMAP-only claim; it neither queues nor sends."""
    ids = [str(x) for x in record_ids]
    if not ids or len(ids) > 5 or len(set(ids)) != len(ids):
        raise ValueError('riderra_followup_sync_claim_size_invalid')
    cursor.execute("SELECT event.id,event.actor_id,event.payload_json,COALESCE(u.is_active,FALSE) AND COALESCE(u.is_superadmin,FALSE) AS actor_authorized FROM outreach_sender_account_events event LEFT JOIN users u ON u.id=event.actor_id WHERE event.id=%s AND event.sender_account_id=%s AND event.event_type='permission_changed'", (authorization_event_id, RIDERRA_SENDER_ACCOUNT_ID))
    authorization = _row(cursor.fetchone())
    manifest, records = _validated_riderra_manifest(authorization)
    if str(authorization.get('actor_id')) != str(actor_id):
        raise PermissionError('riderra_followup_sync_claim_actor_changed')
    members = [next((r for r in records if r.get('record_id') == rid), None) for rid in ids]
    if any(not m for m in members): raise ValueError('riderra_followup_sync_claim_membership_invalid')
    histories = [_timestamp(member.get('original_sent_at')) for member in members]
    if not all(histories):
        raise ValueError('riderra_followup_sync_claim_history_invalid')
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f'riderra-followup-sync:{RIDERRA_SENDER_ACCOUNT_ID}',))
    cursor.execute("SELECT 1 FROM outreach_sender_account_events WHERE sender_account_id=%s AND event_type=%s AND payload_json->>'state'='active' AND (payload_json->>'expires_at')::timestamptz > NOW() LIMIT 1", (RIDERRA_SENDER_ACCOUNT_ID, CLAIM_EVENT))
    if cursor.fetchone(): raise ValueError('riderra_followup_sync_claim_already_active')
    recipient_scopes = []
    for member in members:
        # Avanti's user-approved recovery keeps the historic (now retired)
        # route for reply/bounce history and separately checks the verified
        # replacement address.  Every other record has exactly one address.
        values = [str(member.get('to') or '').strip().lower()]
        old = str(member.get('previous_recipient') or '').strip().lower()
        if str(member.get('record_id')) == '1dbe84c8-b0c0-4a7d-a542-2fd233d52b78' and old and old not in values:
            values.insert(0, old)
        if not all('@' in value for value in values):
            raise ValueError('riderra_followup_sync_claim_recipient_invalid')
        recipient_scopes.append(values)
    payload = {
        'state': 'active',
        'source': 'native_followup_sync_claim',
        'authorization_id': str(authorization_event_id),
        'authorization_reference': RIDERRA_AUTHORIZATION_REFERENCE,
        'package_sha256': RIDERRA_PACKAGE_SHA256,
        'business_id': RIDERRA_BUSINESS_ID,
        'sender_account_id': RIDERRA_SENDER_ACCOUNT_ID,
        'sender_identity': RIDERRA_SENDER_IDENTITY,
        'record_ids': ids,
        'recipient_scopes': recipient_scopes,
        'recipients': list(dict.fromkeys(value for scope in recipient_scopes for value in scope)),
        'prior_rfc_message_ids': [m['in_reply_to'] for m in members],
        # This is a lower bound for the IMAP history query, never a fabricated
        # freshness timestamp.  The worker must still write a new receipt.
        'history_since': min(histories).isoformat(),
        'expires_at': (datetime.now(timezone.utc) + timedelta(seconds=CLAIM_TTL_SECONDS)).isoformat(),
    }
    event_id=str(uuid.uuid4())
    cursor.execute("INSERT INTO outreach_sender_account_events(id,sender_account_id,event_type,actor_id,payload_json,created_at) VALUES(%s,%s,%s,%s,%s,NOW())", (event_id,RIDERRA_SENDER_ACCOUNT_ID,CLAIM_EVENT,actor_id,Json(payload)))
    return {'id':event_id,'recipients':payload['recipients'],'record_ids':ids}

def active_sync_claim(cursor, sender_account_id):
    """Return a verified active claim, or ``None``.  Expired claims fail closed."""
    if str(sender_account_id) != RIDERRA_SENDER_ACCOUNT_ID:
        return None
    cursor.execute("SELECT id,payload_json FROM outreach_sender_account_events WHERE sender_account_id=%s AND event_type=%s AND payload_json->>'state'='active' AND (payload_json->>'expires_at')::timestamptz > NOW() ORDER BY created_at DESC LIMIT 1", (RIDERRA_SENDER_ACCOUNT_ID, CLAIM_EVENT))
    row = _row(cursor.fetchone())
    payload = row.get('payload_json') or {}
    if not isinstance(payload, dict):
        return None
    if any(payload.get(key) != expected for key, expected in {
        'authorization_reference': RIDERRA_AUTHORIZATION_REFERENCE,
        'package_sha256': RIDERRA_PACKAGE_SHA256,
        'business_id': RIDERRA_BUSINESS_ID,
        'sender_account_id': RIDERRA_SENDER_ACCOUNT_ID,
        'sender_identity': RIDERRA_SENDER_IDENTITY,
    }.items()):
        return None
    recipients = payload.get('recipients')
    recipient_scopes = payload.get('recipient_scopes')
    record_ids = payload.get('record_ids')
    histories = _timestamp(payload.get('history_since'))
    prior_rfc_message_ids = payload.get('prior_rfc_message_ids')
    if (not isinstance(recipients, list) or not isinstance(recipient_scopes, list) or not isinstance(record_ids, list)
            or not isinstance(prior_rfc_message_ids, list)
            or not recipients or len(recipients) > 6
            or len(recipient_scopes) != len(record_ids)
            or len(prior_rfc_message_ids) != len(record_ids) or not histories):
        return None
    # Re-read the protected permission event.  A claim alone is never enough.
    cursor.execute("SELECT event.id,event.actor_id,event.payload_json,COALESCE(u.is_active,FALSE) AND COALESCE(u.is_superadmin,FALSE) AS actor_authorized FROM outreach_sender_account_events event LEFT JOIN users u ON u.id=event.actor_id WHERE event.id=%s AND event.sender_account_id=%s AND event.event_type='permission_changed'", (payload.get('authorization_id'), RIDERRA_SENDER_ACCOUNT_ID))
    authorization = _row(cursor.fetchone())
    try:
        # A later permission event (including a revocation) invalidates this
        # short-lived claim before it can widen a mailbox scan.
        from services.outreach_followup_service import load_riderra_followup_authorization
        load_riderra_followup_authorization(cursor, payload.get('authorization_id'))
        _, records = _validated_riderra_manifest(authorization)
    except (PermissionError, ValueError, TypeError):
        return None
    by_id = {str(record.get('record_id')): record for record in records}
    if any(str(record_id) not in by_id for record_id in record_ids):
        return None
    expected_scopes = []
    for record_id in record_ids:
        member = by_id[str(record_id)]
        scope = [str(member.get('to') or '').strip().lower()]
        old = str(member.get('previous_recipient') or '').strip().lower()
        if str(record_id) == '1dbe84c8-b0c0-4a7d-a542-2fd233d52b78' and old and old not in scope:
            scope.insert(0, old)
        expected_scopes.append(scope)
    if expected_scopes != [[str(value).strip().lower() for value in scope] for scope in recipient_scopes]:
        return None
    if list(dict.fromkeys(value for scope in expected_scopes for value in scope)) != [str(value).strip().lower() for value in recipients]:
        return None
    if [str(by_id[str(record_id)].get('in_reply_to') or '').strip() for record_id in record_ids] != [str(value).strip() for value in prior_rfc_message_ids]:
        return None
    return {
        'id': str(row.get('id') or ''),
        'authorization_id': str(payload.get('authorization_id') or ''),
        'record_ids': [str(value) for value in record_ids],
        'recipients': [str(value).strip().lower() for value in recipients],
        'recipient_scopes': expected_scopes,
        'prior_rfc_message_ids': [str(value).strip() for value in payload.get('prior_rfc_message_ids', [])],
        'history_since': histories,
    }


def active_sync_claim_recipients(cursor, sender_account_id):
    claim = active_sync_claim(cursor, sender_account_id)
    return claim['recipients'] if claim else []


def receipt_claim_is_bound(cursor, claim_receipt, *, record_id, recipient, source_message_id, source_sent_at):
    """Validate an already completed bootstrap receipt after its claim expired.

    Expiry prevents a stale claim from widening a later mailbox scan; it must
    not erase proof from a receipt that completed while the claim was active.
    """
    if not isinstance(claim_receipt, dict):
        return False
    claim_id = str(claim_receipt.get('claim_id') or '')
    if not claim_id:
        return False
    cursor.execute("SELECT payload_json,created_at FROM outreach_sender_account_events WHERE id=%s AND sender_account_id=%s AND event_type=%s", (claim_id, RIDERRA_SENDER_ACCOUNT_ID, CLAIM_EVENT))
    row = _row(cursor.fetchone())
    payload = row.get('payload_json') or {}
    if not isinstance(payload, dict):
        return False
    if payload.get('authorization_reference') != RIDERRA_AUTHORIZATION_REFERENCE or payload.get('package_sha256') != RIDERRA_PACKAGE_SHA256:
        return False
    if claim_receipt.get('record_ids') != payload.get('record_ids') or claim_receipt.get('history_since') != payload.get('history_since'):
        return False
    ids = payload.get('record_ids') or []
    recipients = payload.get('recipient_scopes') or []
    priors = payload.get('prior_rfc_message_ids') or []
    try:
        index = [str(value) for value in ids].index(str(record_id))
    except ValueError:
        return False
    if (index >= len(recipients) or index >= len(priors)
            or not isinstance(recipients[index], list)
            or str(recipient).strip().lower() not in {str(value).strip().lower() for value in recipients[index]}
            or str(priors[index]).strip() != str(source_message_id).strip()):
        return False
    history_since = _timestamp(payload.get('history_since'))
    sent_at = _timestamp(source_sent_at)
    return bool(history_since and sent_at and history_since <= sent_at)
