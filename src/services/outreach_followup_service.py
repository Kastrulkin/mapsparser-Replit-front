"""Validated, manually approved continuations of an existing LocalOS email thread.

No state resets, queue writes, provider calls or approvals happen in this module.
The ordinary campaign approval, snapshot, reply-sync and dispatcher still apply.
"""
from datetime import datetime, timedelta, timezone
import hashlib
import json
import re

VERSION = 'localos_email_followup_v1'
RIDERRA_VERSION = 'riderra_email_followup_v1'
# This is a deliberately closed continuation profile.  It is not a general
# second-touch switch and it never shares LocalOSGo's sender permission.
RIDERRA_BUSINESS_ID = 'edbd961a-273f-4f15-836e-33aacc0aa0e3'
RIDERRA_SENDER_ACCOUNT_ID = '5e9ce7db-44d1-49dc-9aed-b35ed7174089'
RIDERRA_SENDER_IDENTITY = 'riderracs@gmail.com'
RIDERRA_PACKAGE_SHA256 = 'e76e8b73ffb10be39fb8de1353832c26aaca7c95b724af05c7a9c6a5e10a68a6'
RIDERRA_PACKAGE_RECORDS_SHA256 = '5f113d2d8cdd60d7ba4a4d171a5b1887929f5d9df2cfa5970fd9ff179ab7b6d5'
RIDERRA_PACKAGE_RECORDS_COUNT = 534
RIDERRA_AUTHORIZATION_REFERENCE = 'codex:01a080aa-f3ca-7fe2-8e8d-d560a9f634b7/2026-11-19-followups534-user-send-v1'
RIDERRA_PERMISSION_KIND = 'riderra_buyer_followup'
RIDERRA_REVIEW_TTL_SECONDS = 300
AVANTI_RECORD_ID = '1dbe84c8-b0c0-4a7d-a542-2fd233d52b78'
AVANTI_OLD_RECIPIENT = 'info@avantidestinations.com'
AVANTI_REPLACEMENT_RECIPIENT = 'requests@avantidestinations.com'
AVANTI_NOTICE_GMAIL_MESSAGE_ID = '1a13ad61d414e6a2'
AVANTI_ROUTE_EVIDENCE_SHA256 = '2016f494bd2bd7efd67a92f72f0a97abdee3ee64681d5df5b53d50a72b1ea2f6'
DOOK_RECORD_ID = '285ddc04-c4c6-40b9-b55e-c967d455b043'
DOOK_LEAD_ID = '1c210ce1-7d97-4616-bb68-78295dee2c35'
DOOK_WORKSTREAM_ID = 'c3763843-aff8-40cd-9baa-e0890c903217'
DOOK_RECIPIENT = 'sales@dooktravels.com'
DOOK_RFC_ID = '<179191241846.34.5529832698925215022@gmail.com>'
DOOK_SUBJECT = 'Ground transport for your Phuket Krabi tour package'
BLOCKED_CLASSIFICATIONS = {'not_interested', 'unsubscribe', 'complaint', 'hard_no', 'not_relevant', 'do_not_contact'}
HARD_OUTCOMES = ('hard_no', 'unsubscribe', 'complaint', 'not_relevant', 'lost', 'converted')
# Riderra's CRM uses `lost` for its automatic no-response closure.  This
# exception is deliberately profile-specific and still requires the current
# workstream to prove `closed_lost/no_reply`; LocalOS retains its old hard stop.
RIDERRA_HARD_OUTCOMES = ('hard_no', 'unsubscribe', 'complaint', 'not_relevant', 'converted')
AUTO_REPLY_CLASSIFICATIONS = {'auto_reply', 'automatic_reply', 'out_of_office', 'out_of_office_reply'}


def _text(value):
    return str(value or '').strip()


def _row(row):
    return dict(row) if row else {}


def _timestamp(value):
    try:
        result = datetime.fromisoformat(str(value).replace('Z', '+00:00'))
        if result.tzinfo is None:
            raise ValueError()
        return result
    except (ValueError, TypeError):
        raise ValueError('followup_history_review_invalid')


def _profile(request):
    """Return one of two explicit lanes; never infer a sender from input."""
    version = request.get('version') if isinstance(request, dict) else None
    if version == VERSION:
        return {
            'version': VERSION, 'workstream_type': 'localos_sales',
            'sender_identity': 'localosgo@gmail.com', 'sender_account_id': None,
            'business_id': None, 'review_ttl_seconds': int(timedelta(hours=48).total_seconds()),
            'requires_provider_receipt': False,
        }
    if version == RIDERRA_VERSION:
        return {
            'version': RIDERRA_VERSION, 'workstream_type': 'client_partnership',
            'sender_identity': RIDERRA_SENDER_IDENTITY,
            'sender_account_id': RIDERRA_SENDER_ACCOUNT_ID,
            'business_id': RIDERRA_BUSINESS_ID, 'review_ttl_seconds': RIDERRA_REVIEW_TTL_SECONDS,
            'requires_provider_receipt': True,
        }
    raise ValueError('followup_contract_required')


def _riderra_manifest_member(cursor, request, source):
    """Read a closed, append-only approval event and bind one exact reply.

    The approval event is created by the protected native enrollment path.  A
    request never supplies its own manifest or permission; it can only name an
    existing active event and a record in that event.
    """
    if (request.get('package_sha256') != RIDERRA_PACKAGE_SHA256
            or request.get('authorization_reference') != RIDERRA_AUTHORIZATION_REFERENCE
            or not request.get('approval_event_id') or not request.get('package_record_id')):
        raise ValueError('riderra_followup_authorization_binding_missing')
    cursor.execute(
        '''SELECT event.id,event.actor_id,event.payload_json,event.created_at,
                  COALESCE(actor.is_active,FALSE) AND COALESCE(actor.is_superadmin,FALSE) AS actor_authorized
             FROM outreach_sender_account_events event
             LEFT JOIN users actor ON actor.id=event.actor_id
            WHERE event.id=%s AND event.sender_account_id=%s
              AND event.event_type='permission_changed'
              AND event.payload_json->>'permission_kind'=%s''',
        (request['approval_event_id'], RIDERRA_SENDER_ACCOUNT_ID, RIDERRA_PERMISSION_KIND),
    )
    event = _row(cursor.fetchone())
    cursor.execute(
        """SELECT 1 FROM outreach_sender_account_events newer
            JOIN outreach_sender_account_events current ON current.id=%s
           WHERE newer.sender_account_id=%s AND newer.event_type='permission_changed'
             AND newer.payload_json->>'permission_kind'=%s
             AND (newer.created_at,newer.id)>(current.created_at,current.id) LIMIT 1""",
        (request['approval_event_id'], RIDERRA_SENDER_ACCOUNT_ID, RIDERRA_PERMISSION_KIND),
    )
    if cursor.fetchone():
        raise ValueError('riderra_followup_authorization_superseded')
    manifest, records = _validated_riderra_manifest(event)
    member = next((item for item in records if isinstance(item, dict)
                   and item.get('record_id') == request['package_record_id']), None)
    if not member:
        raise ValueError('riderra_followup_manifest_membership_required')
    route_recovery = _validated_avanti_route_recovery(
        manifest, member, request, source,
    )
    expected = {
        'lead_id': str(source.get('lead_id') or ''),
        'workstream_id': str(source.get('workstream_id') or ''),
        'contact_point_id': str(route_recovery.get('contact_point_id') or request.get('contact_point_id') or ''),
        'recipient': _text(route_recovery.get('recipient') or source.get('recipient')).lower(),
        'subject': request.get('subject'),
        'body_sha256': request.get('body_sha256'),
        'in_reply_to': (request.get('reply_context') or {}).get('in_reply_to'),
        'references': (request.get('reply_context') or {}).get('references'),
    }
    member_values = {
        'lead_id': member.get('lead_id'), 'workstream_id': member.get('workstream_id'),
        'contact_point_id': (route_recovery.get('contact_point_id')
                             or member.get('selected_contact_point_id', member.get('contact_point_id'))),
        'recipient': member.get('to', member.get('recipient')),
        'subject': member.get('reply_subject', member.get('subject')),
        'body_sha256': member.get('body_sha256'), 'in_reply_to': member.get('in_reply_to'),
        'references': member.get('references'),
    }
    if (
        _text(member_values['lead_id']) != expected['lead_id']
        or _text(member_values['workstream_id']) != expected['workstream_id']
        or _text(member_values['contact_point_id']) != expected['contact_point_id']
        or _text(member_values['recipient']).lower() != expected['recipient']
        or _text(member_values['subject']) != _text(expected['subject'])
        or _text(member_values['body_sha256']).lower() != _text(expected['body_sha256']).lower()
        or _text(member_values['in_reply_to']) != _text(expected['in_reply_to'])
        or _text(member_values['references']) != _text(expected['references'])
    ):
        raise ValueError('riderra_followup_manifest_copy_or_thread_changed')
    if _text(request.get('requested_by')) != _text(event.get('actor_id')):
        raise ValueError('riderra_followup_approval_actor_changed')
    return {'event_id': str(event['id']), 'member': member, 'route_recovery': route_recovery}


def _validated_avanti_route_recovery(manifest, member, request, source):
    """The only authorised recipient replacement in the frozen package.

    The raw 534-record package remains untouched.  The protected permission
    event carries the new CRM contact id and retirement evidence; callers
    cannot use this as a generic route-substitution mechanism.
    """
    if str(member.get('record_id') or '') != AVANTI_RECORD_ID:
        return {}
    resolutions = manifest.get('route_resolutions') if isinstance(manifest.get('route_resolutions'), dict) else {}
    resolution = resolutions.get(AVANTI_RECORD_ID) if isinstance(resolutions.get(AVANTI_RECORD_ID), dict) else {}
    if (
        _text(member.get('previous_recipient')).lower() != AVANTI_OLD_RECIPIENT
        or _text(member.get('to')).lower() != AVANTI_REPLACEMENT_RECIPIENT
        or _text(source.get('recipient')).lower() != AVANTI_OLD_RECIPIENT
        or _text((request.get('reply_context') or {}).get('recipient')).lower() != AVANTI_REPLACEMENT_RECIPIENT
        or resolution.get('kind') != 'company_supplied_retired_mailbox_replacement_v1'
        or _text(resolution.get('old_recipient')).lower() != AVANTI_OLD_RECIPIENT
        or _text(resolution.get('replacement_recipient')).lower() != AVANTI_REPLACEMENT_RECIPIENT
        or resolution.get('notice_gmail_message_id') != AVANTI_NOTICE_GMAIL_MESSAGE_ID
        or resolution.get('route_evidence_sha256') != AVANTI_ROUTE_EVIDENCE_SHA256
        or not _text(resolution.get('contact_point_id'))
        or _text(resolution.get('contact_point_id')) != _text(request.get('contact_point_id'))
        or not _text(resolution.get('old_route_suppression_id'))
    ):
        raise ValueError('riderra_followup_route_recovery_invalid')
    return {'recipient': AVANTI_REPLACEMENT_RECIPIENT, 'contact_point_id': resolution['contact_point_id']}


def _validated_riderra_manifest(event):
    """Validate the immutable whole-package payload before reading one member."""
    payload = event.get('payload_json') or {}
    manifest = payload.get('manifest') if isinstance(payload.get('manifest'), dict) else {}
    records = manifest.get('records') if isinstance(manifest.get('records'), list) else []
    canonical_records_sha256 = hashlib.sha256(json.dumps(
        records, ensure_ascii=False, sort_keys=True, separators=(',', ':')
    ).encode()).hexdigest()
    if (not event or not event.get('actor_authorized')
            or payload.get('permission_kind') != RIDERRA_PERMISSION_KIND
            or payload.get('state') != 'active'
            or payload.get('authorization_reference') != RIDERRA_AUTHORIZATION_REFERENCE
            or manifest.get('package_sha256') != RIDERRA_PACKAGE_SHA256
            or manifest.get('business_id') != RIDERRA_BUSINESS_ID
            or manifest.get('sender_account_id') != RIDERRA_SENDER_ACCOUNT_ID
            or manifest.get('sender_identity') != RIDERRA_SENDER_IDENTITY
            or len(records) != RIDERRA_PACKAGE_RECORDS_COUNT
            or manifest.get('records_sha256') != RIDERRA_PACKAGE_RECORDS_SHA256
            or canonical_records_sha256 != RIDERRA_PACKAGE_RECORDS_SHA256
            or len({item.get('record_id') for item in records if isinstance(item, dict)}) != RIDERRA_PACKAGE_RECORDS_COUNT):
        raise ValueError('riderra_followup_authorization_invalid')
    return manifest, records


def load_riderra_followup_authorization(cursor, authorization_id):
    """Return the exact active package permission, or fail closed.

    This intentionally does not construct a grant.  Creating/revoking package
    permissions remains a separate, audited owner operation.
    """
    cursor.execute(
        '''SELECT event.id,event.actor_id,event.payload_json,
                  COALESCE(actor.is_active,FALSE) AND COALESCE(actor.is_superadmin,FALSE) AS actor_authorized
             FROM outreach_sender_account_events event
             LEFT JOIN users actor ON actor.id=event.actor_id
            WHERE event.id=%s AND event.sender_account_id=%s
              AND event.event_type='permission_changed'
              AND event.payload_json->>'permission_kind'=%s''',
        (authorization_id, RIDERRA_SENDER_ACCOUNT_ID, RIDERRA_PERMISSION_KIND),
    )
    event = _row(cursor.fetchone())
    cursor.execute(
        """SELECT 1 FROM outreach_sender_account_events newer
            JOIN outreach_sender_account_events current ON current.id=%s
           WHERE newer.sender_account_id=%s AND newer.event_type='permission_changed'
             AND newer.payload_json->>'permission_kind'=%s
             AND (newer.created_at,newer.id)>(current.created_at,current.id) LIMIT 1""",
        (authorization_id, RIDERRA_SENDER_ACCOUNT_ID, RIDERRA_PERMISSION_KIND),
    )
    if cursor.fetchone():
        raise ValueError('riderra_followup_authorization_superseded')
    manifest, _ = _validated_riderra_manifest(event)
    return {'id': str(event['id']), 'actor_id': str(event['actor_id']), 'manifest': manifest}


def reviewed_inbound(event, reviewed_ids):
    """Only exactly reviewed, non-negative prior messages can be continued."""
    if _text(event.get('classification')).lower() in BLOCKED_CLASSIFICATIONS:
        return False
    payload = event.get('raw_payload_json') or {}
    identifiers = {_text(event.get('provider_event_id')), _text(payload.get('message_id'))} - {''}
    return bool(identifiers.intersection(reviewed_ids))


def _is_auto_reply(event):
    return _text(event.get('classification')).lower() in AUTO_REPLY_CLASSIFICATIONS


def _riderra_auto_no_reply_lost(event):
    """Only a machine-proven no-response closure may coexist with this lane."""
    payload = event.get('payload_json') or {}
    if _text(event.get('outcome_type')).lower() != 'lost' or not isinstance(payload, dict):
        return False
    reason = _text(payload.get('reason') or payload.get('status_reason')).lower()
    source = _text(payload.get('source')).lower()
    return reason == 'no_reply' and source in {'automatic_no_response', 'native_no_reply_closure'}


def validate_request(request, source, inbound, hard_outcomes, *, now=None, cursor=None):
    now = now or datetime.now(timezone.utc)
    if not isinstance(request, dict):
        raise ValueError('followup_contract_required')
    profile = _profile(request)
    reviewed_at = _timestamp(request.get('reviewed_at'))
    if (reviewed_at > now + timedelta(minutes=1)
            or now - reviewed_at > timedelta(seconds=profile['review_ttl_seconds'])):
        raise ValueError('followup_history_review_stale')
    if not request.get('requested_by') or not request.get('body_sha256') or not request.get('subject'):
        raise ValueError('followup_authority_or_copy_missing')
    if (source.get('workstream_type') != profile['workstream_type']
            or _text(source.get('sender_identity')).lower() != profile['sender_identity']
            or (profile['sender_account_id'] and str(source.get('sender_account_id')) != profile['sender_account_id'])
            or (profile['business_id'] and str(source.get('business_id')) != profile['business_id'])):
        raise ValueError('followup_lane_not_supported')
    if profile['requires_provider_receipt'] and not request.get('previous_receipt_event_id'):
        raise ValueError('riderra_followup_provider_receipt_required')
    if profile['requires_provider_receipt'] and request.get('sender_migration_receipt_id'):
        raise ValueError('riderra_followup_sender_migration_forbidden')
    if source.get('delivery_status') not in {'sent', 'delivered'} or not source.get('provider_message_id') or not source.get('sent_at'):
        raise ValueError('followup_prior_send_unverified')
    if source.get('lifecycle_status') in {'suppressed', 'not_relevant', 'converted'} or source.get('workstream_status') in {'suppressed', 'declined'}:
        raise ValueError('followup_relationship_not_sendable')
    if source.get('workstream_status') == 'paused' and profile['version'] != RIDERRA_VERSION:
        raise ValueError('followup_relationship_not_sendable')
    if source.get('lifecycle_status') == 'closed_lost' and source.get('status_reason') != 'no_reply':
        raise ValueError('followup_closed_relationship')
    if (profile['version'] == RIDERRA_VERSION
            and (source.get('lifecycle_status') != 'closed_lost'
                 or source.get('status_reason') != 'no_reply')):
        raise ValueError('riderra_followup_no_reply_reactivation_required')
    if source.get('do_not_call') or source.get('relationship_status') in {'suppressed', 'do_not_contact', 'pilot', 'active', 'converted'} or (source.get('relationship_status') == 'lost' and source.get('status_reason') != 'no_reply'):
        raise ValueError('followup_relationship_not_sendable')
    if hard_outcomes:
        raise ValueError('followup_negative_or_terminal_outcome')
    reply = request.get('reply_context') or {}
    expected_reply_recipient = (
        AVANTI_REPLACEMENT_RECIPIENT
        if profile['version'] == RIDERRA_VERSION and request.get('package_record_id') == AVANTI_RECORD_ID
        else _text(source.get('recipient')).lower()
    )
    if (reply.get('sender') != source['sender_identity']
            or _text(reply.get('recipient')).lower() != expected_reply_recipient):
        raise ValueError('followup_contact_or_sender_changed')
    ids = request.get('reviewed_inbound_ids')
    if not isinstance(ids, list) or len(ids) > 500 or any(not isinstance(x, str) or not x for x in ids):
        raise ValueError('followup_reviewed_messages_invalid')
    reviewed_ids = set(ids)
    reply_id = _text(reply.get('in_reply_to'))
    references = set(_text(reply.get('references')).split()) | {reply_id}
    if source['provider_message_id'] not in references or (reply_id != source['provider_message_id'] and reply_id not in reviewed_ids):
        raise ValueError('followup_thread_not_linked_to_prior_send')
    if any(not reviewed_inbound(event, reviewed_ids) for event in inbound):
        raise ValueError('followup_unreviewed_or_negative_reply')
    if profile['version'] == RIDERRA_VERSION:
        # The 13 known auto replies are not human consent to continue; all other
        # inbound mail blocks the second touch, even if an upstream classifier
        # failed to set stops_campaign.
        if any(not _is_auto_reply(event) for event in inbound):
            raise ValueError('riderra_followup_human_or_unknown_inbound')
        if cursor is None:
            raise ValueError('riderra_followup_authorization_cursor_required')
        approval = _riderra_manifest_member(cursor=cursor, request=request, source=source)
    else:
        approval = None
    effective_recipient = (approval.get('route_recovery', {}).get('recipient')
                           if approval else source['recipient']) or source['recipient']
    return {**request, 'lead_id': str(source['lead_id']), 'workstream_id': str(source['workstream_id']),
            'sender_account_id': str(source['sender_account_id']), 'recipient': effective_recipient,
            **({'riderra_followup_approval': approval} if approval else {})}



def load_observed_sent_receipt(cursor, workstream_id, receipt_id, request):
    profile = _profile(request)
    cursor.execute('SELECT workstream_id,event_type,payload_json FROM lead_timeline_events WHERE id=%s', (receipt_id,))
    event = _row(cursor.fetchone())
    receipt = event.get('payload_json') or {}
    if (profile['version'] == RIDERRA_VERSION
            and receipt.get('kind') == 'riderra_native_imap_sent_primary_receipt_v1'):
        if (request.get('package_record_id') != DOOK_RECORD_ID
                or str(workstream_id) != DOOK_WORKSTREAM_ID
                or str(event.get('workstream_id')) != DOOK_WORKSTREAM_ID
                or event.get('event_type') != 'history_reconciled'
                or receipt.get('evidence_kind') != 'provider_observed_native_imap'
                or receipt.get('record_id') != DOOK_RECORD_ID
                or receipt.get('lead_id') != DOOK_LEAD_ID
                or receipt.get('sender_account_id') != RIDERRA_SENDER_ACCOUNT_ID
                or _text(receipt.get('sender')).lower() != RIDERRA_SENDER_IDENTITY
                or _text(receipt.get('recipient')).lower() != DOOK_RECIPIENT
                or receipt.get('rfc_message_id') != DOOK_RFC_ID
                or receipt.get('subject') != DOOK_SUBJECT
                or abs((_timestamp(receipt.get('occurred_at')) - _timestamp('2026-10-13T17:26:58+00:00')).total_seconds()) > 12
                or receipt.get('mailbox') != 'sent'
                or not str(receipt.get('mailbox_uidvalidity') or '').isdigit()
                or not str(receipt.get('mailbox_uid') or '').isdigit()):
            raise ValueError('riderra_dook_primary_receipt_changed')
        # A completed claim remains valid evidence after its short scan lease
        # expires; the binding routine rereads the immutable claim record.
        from services.riderra_followup_sync_claim_service import receipt_claim_is_bound
        if not receipt_claim_is_bound(
            cursor, {'claim_id': receipt.get('claim_id'),
                     'record_ids': receipt.get('claim_record_ids'),
                     'history_since': receipt.get('claim_history_since')}, record_id=DOOK_RECORD_ID,
            recipient=DOOK_RECIPIENT, source_message_id=DOOK_RFC_ID,
            source_sent_at=receipt.get('occurred_at')):
            raise ValueError('riderra_dook_primary_receipt_unbound')
        load_riderra_followup_authorization(cursor, request.get('approval_event_id'))
        cursor.execute(
            '''SELECT ws.client_business_id AS business_id,ws.workstream_type,ws.lifecycle_status,
                      ws.status AS workstream_status,ws.status_reason,sender.sender_identity,
                      relationship.do_not_call,relationship.negotiation_stage AS relationship_status
                 FROM lead_workstreams ws JOIN outreach_sender_accounts sender ON sender.id=%s
                 LEFT JOIN lead_relationship_states relationship ON relationship.workstream_id=ws.id
                WHERE ws.id=%s AND ws.lead_id=%s''',
            (RIDERRA_SENDER_ACCOUNT_ID, DOOK_WORKSTREAM_ID, DOOK_LEAD_ID),
        )
        source = _row(cursor.fetchone())
        if (not source or _text(source.get('sender_identity')).lower() != RIDERRA_SENDER_IDENTITY
                or _text(source.get('business_id')) != RIDERRA_BUSINESS_ID):
            raise ValueError('riderra_dook_primary_source_changed')
        return {**source, 'id': None, 'lead_id': DOOK_LEAD_ID, 'workstream_id': DOOK_WORKSTREAM_ID,
                'sender_account_id': RIDERRA_SENDER_ACCOUNT_ID, 'provider_message_id': DOOK_RFC_ID,
                'sent_at': receipt['occurred_at'], 'recipient': DOOK_RECIPIENT,
                'delivery_status': 'sent'}
    if (profile['version'] == RIDERRA_VERSION
            and receipt.get('kind') == 'riderra_gmail_sent_header_receipt_v1'):
        cursor.execute(
            '''SELECT q.lead_id,q.workstream_id,q.sender_account_id,q.provider_message_id,q.sent_at,
                      q.recipient_value,ws.workstream_type,ws.lifecycle_status,
                      ws.status AS workstream_status,ws.status_reason,ws.client_business_id AS business_id,
                      sender.sender_identity,relationship.do_not_call,relationship.negotiation_stage AS relationship_status
                 FROM outreachsendqueue q JOIN lead_workstreams ws ON ws.id=q.workstream_id
                 JOIN outreach_sender_accounts sender ON sender.id=q.sender_account_id
                 LEFT JOIN lead_relationship_states relationship ON relationship.workstream_id=ws.id
                WHERE q.id=%s AND q.workstream_id=%s AND q.channel='email'
                  AND q.delivery_status IN ('sent','delivered')''',
            (receipt.get('prior_queue_id'), workstream_id),
        )
        source = _row(cursor.fetchone())
        if (str(event.get('workstream_id')) != str(workstream_id)
                or event.get('event_type') != 'history_reconciled'
                or receipt.get('evidence_kind') != 'provider_observed'
                or not source
                or _text(source.get('sender_identity')).lower() != profile['sender_identity']
                or _text(receipt.get('sender')).lower() != profile['sender_identity']
                or _text(source.get('recipient_value')).lower() != _text(receipt.get('recipient')).lower()
                or _text(source.get('provider_message_id')) != _text(receipt.get('rfc_message_id'))
                or not re.fullmatch(r'<[^< >\s@]+@[^< >\s@]+>', _text(receipt.get('rfc_message_id')))
                # Gmail's header date and native SMTP queue timestamp differ
                # slightly in the verified historic set.  This tolerance is
                # limited to the Riderra existing-queue receipt; fresh reply
                # history remains the independent 300-second native gate.
                or abs((_timestamp(source.get('sent_at')) - _timestamp(receipt.get('sent_at'))).total_seconds()) > 12
                or receipt.get('source_url') != 'https://mail.google.com/mail/u/?authuser=' + profile['sender_identity'].replace('@', '%40') + '#all/' + str(receipt.get('gmail_message_id'))):
            raise ValueError('riderra_followup_provider_receipt_changed')
        return {**source, 'provider_message_id': receipt['rfc_message_id'],
                'sent_at': receipt['sent_at'], 'recipient': receipt['recipient'],
                'delivery_status': 'sent'}
    if (str(event.get('workstream_id')) != str(workstream_id)
            or event.get('event_type') != 'history_reconciled'
            or receipt.get('kind') != 'gmail_sent_header_receipt_v1'
            or receipt.get('evidence_kind') != 'provider_observed'):
        raise ValueError('followup_provider_receipt_invalid')
    cursor.execute('SELECT workstream_id,event_type,payload_json FROM lead_timeline_events WHERE id=%s', (receipt.get('previous_sent_event_id'),))
    prior = _row(cursor.fetchone()); payload = prior.get('payload_json') or {}
    if (str(prior.get('workstream_id')) != str(workstream_id) or prior.get('event_type') != 'email_sent'
            or payload.get('evidence_kind') != 'provider_observed'
            or (payload.get('provider_message_id') or payload.get('message_id')) != receipt.get('gmail_message_id')
            or _text(payload.get('sender')).lower() != profile['sender_identity']
            or _text(payload.get('recipient') or payload.get('to')).lower() != _text(receipt.get('recipient')).lower()
            or payload.get('subject') != receipt.get('subject')
            or hashlib.sha256(_text(payload.get('body')).encode()).hexdigest() != receipt.get('body_sha256')
            or abs((_timestamp(payload.get('occurred_at') or payload.get('sent_at')) - _timestamp(receipt.get('sent_at'))).total_seconds()) > 2
            or not re.fullmatch(r'<[^<>\s@]+@[^<>\s@]+>', _text(receipt.get('rfc_message_id')))
            or receipt.get('source_url') != 'https://mail.google.com/mail/u/?authuser=' + profile['sender_identity'].replace('@', '%40') + '#all/' + str(receipt.get('gmail_message_id'))):
        raise ValueError('followup_provider_receipt_changed')
    cursor.execute('''SELECT ws.lead_id,ws.id AS workstream_id,ws.workstream_type,ws.lifecycle_status,
        ws.status AS workstream_status,ws.status_reason,ws.client_business_id AS business_id,sender.id AS sender_account_id,sender.sender_identity,
        relationship.do_not_call,relationship.negotiation_stage AS relationship_status
        FROM lead_workstreams ws JOIN outreach_sender_accounts sender ON sender.id=%s
        LEFT JOIN lead_relationship_states relationship ON relationship.workstream_id=ws.id
        WHERE ws.id=%s AND sender.channel='email' ''',
        (receipt.get('sender_account_id'), workstream_id))
    source = _row(cursor.fetchone())
    if not source or _text(source.get('sender_identity')).lower() != profile['sender_identity']:
        raise ValueError('followup_receipt_sender_changed')
    return {**source, 'provider_message_id': receipt['rfc_message_id'], 'sent_at': receipt['sent_at'],
            'recipient': receipt['recipient'], 'delivery_status': 'sent'}


def validate_prior_route_failures(request, source, failures):
    reviewed = set(request.get('reviewed_failure_event_ids') or [])
    if len(reviewed) > 100:
        raise ValueError('followup_failure_review_invalid')
    ignored = []
    for failure in failures:
        payload = failure.get('raw_payload_json') or {}
        recipients = {_text(x).lower() for x in payload.get('dsn_recipient_emails') or []}
        originals = {_text(x).lower() for x in payload.get('dsn_original_message_ids') or []}
        if (str(failure['id']) not in reviewed or not recipients or not originals
                or _text(source['recipient']).lower() in recipients
                or _text(source['provider_message_id']).lower() in originals
                or _timestamp(failure.get('occurred_at')) >= _timestamp(source['sent_at'])):
            raise ValueError('followup_new_or_same_route_failure')
        ignored.append(str(failure['id']))
    if reviewed != set(ignored):
        raise ValueError('followup_failure_evidence_changed')
    return ignored


def _riderra_fresh_history_receipt(cursor, request, source, *, now=None):
    """Require a native, complete mailbox receipt rather than a caller timestamp."""
    now = now or datetime.now(timezone.utc)
    cutoff = _timestamp(request.get('reply_sync_cutoff_at'))
    if cutoff > now + timedelta(seconds=5) or now - cutoff > timedelta(seconds=RIDERRA_REVIEW_TTL_SECONDS):
        raise ValueError('riderra_followup_reply_sync_cutoff_stale')
    from services.outreach_reply_sync_receipt import load_trusted_email_reply_sync_receipt
    required_recipients = [_text(source.get('recipient')).lower()]
    if request.get('package_record_id') == AVANTI_RECORD_ID:
        required_recipients.append(AVANTI_REPLACEMENT_RECIPIENT)
    receipt = load_trusted_email_reply_sync_receipt(
        cursor, RIDERRA_SENDER_ACCOUNT_ID,
        required_recipient_emails=required_recipients,
        required_covered_through=cutoff,
        max_age_seconds=RIDERRA_REVIEW_TTL_SECONDS,
        now=now,
        allow_bootstrap_claim=True,
        required_bootstrap_record_id=request.get('package_record_id'),
    )
    if not receipt:
        raise ValueError('riderra_followup_trusted_history_receipt_missing')
    bootstrap_claim = receipt.get('bootstrap_claim')
    if bootstrap_claim:
        from services.riderra_followup_sync_claim_service import receipt_claim_is_bound
        if not receipt_claim_is_bound(
            cursor,
            bootstrap_claim,
            record_id=request.get('package_record_id'),
            recipient=source.get('recipient'),
            source_message_id=source.get('provider_message_id'),
            source_sent_at=source.get('sent_at'),
        ):
            raise ValueError('riderra_followup_bootstrap_receipt_unbound')
    return {
        'receipt_version': receipt.get('receipt_version'),
        'completed_at': receipt.get('completed_at'),
        'covered_through': receipt.get('covered_through'),
    }


def validate_sender_migration_receipt(request, receipt, event, *, now=None):
    """Validate an explicitly authorized change of sender for one exact copy.

    The prior email remains attributed to its real account. This does not
    fabricate a previous LocalOSGo send or authorize a different recipient.
    The receipt is an internal, actor-bound approval journal entry.
    """
    now = now or datetime.now(timezone.utc)
    payload = event.get('payload_json') or {}
    original_sender = _text(receipt.get('source_sender')).lower()
    target_sender = _text(receipt.get('target_sender')).lower()
    prior_body = _text(payload.get('body'))
    if (receipt.get('kind') != 'gmail_sent_sender_migration_receipt_v1'
            or original_sender != 'riderracs@gmail.com'
            or target_sender != 'localosgo@gmail.com'
            or event.get('event_type') != 'email_sent'
            or payload.get('evidence_kind') != 'provider_observed'
            or payload.get('provider_message_id') != receipt.get('gmail_message_id')
            or payload.get('rfc_message_id') != receipt.get('rfc_message_id')
            or _text(payload.get('sender')).lower() != original_sender
            or _text(payload.get('recipient')).lower() != _text(receipt.get('recipient')).lower()
            or payload.get('subject') != receipt.get('source_subject')
            or hashlib.sha256(prior_body.encode()).hexdigest() != receipt.get('source_body_sha256')
            or abs((_timestamp(payload.get('sent_at'))-_timestamp(receipt.get('sent_at'))).total_seconds()) > 2
            or receipt.get('source_url') != 'https://mail.google.com/mail/u/?authuser=riderracs%40gmail.com#all/' + str(receipt.get('gmail_message_id'))
            or not re.fullmatch(r'<[^<>\s@]+@[^<>\s@]+>', _text(receipt.get('rfc_message_id')))
            or receipt.get('approved_by') != request.get('requested_by')
            or receipt.get('approved_body_sha256') != request.get('body_sha256')
            or receipt.get('approved_subject') != request.get('subject')
            or not receipt.get('authority_reference')
            or _timestamp(receipt.get('expires_at')) <= now
            or _timestamp(receipt.get('approved_at')) > now + timedelta(minutes=1)
            or now-_timestamp(receipt.get('approved_at')) > timedelta(hours=48)):
        raise ValueError('followup_sender_migration_receipt_invalid')
    return True


def load_sender_migration_receipt(cursor, workstream_id, request):
    cursor.execute("SELECT actor_id,payload_json FROM lead_timeline_events WHERE id=%s AND workstream_id=%s AND event_type='sender_migration_authorized'", (request.get('sender_migration_receipt_id'),workstream_id))
    row=_row(cursor.fetchone());receipt=row.get('payload_json') or {}
    if str(row.get('actor_id') or '') != _text(request.get('requested_by')):
        raise ValueError('followup_sender_migration_actor_changed')
    cursor.execute("SELECT event_type,payload_json FROM lead_timeline_events WHERE id=%s AND workstream_id=%s",(receipt.get('previous_sent_event_id'),workstream_id))
    event=_row(cursor.fetchone())
    validate_sender_migration_receipt(request,receipt,event)
    cursor.execute("""SELECT ws.lead_id,ws.id AS workstream_id,ws.workstream_type,ws.lifecycle_status,
        ws.status AS workstream_status,ws.status_reason,sender.id AS sender_account_id,sender.sender_identity,
        relationship.do_not_call,relationship.negotiation_stage AS relationship_status
        FROM lead_workstreams ws JOIN outreach_sender_accounts sender ON sender.id=%s
        LEFT JOIN lead_relationship_states relationship ON relationship.workstream_id=ws.id
        WHERE ws.id=%s AND sender.channel='email' AND sender.scope_type='platform' """,(receipt.get('target_sender_account_id'),workstream_id))
    source=_row(cursor.fetchone())
    if source.get('sender_identity') != 'localosgo@gmail.com':
        raise ValueError('followup_sender_migration_target_changed')
    return {**source,'provider_message_id':receipt['rfc_message_id'],'sent_at':receipt['sent_at'],
            'recipient':receipt['recipient'],'delivery_status':'sent',
            'provider_source_url':receipt['source_url'],'source_sender_identity':receipt['source_sender']}


def load_followup_context(cursor, workstream_id, request, *, current_campaign_id=None):
    if not isinstance(request, dict):
        raise ValueError('followup_contract_required')
    cursor.execute('''SELECT q.id,q.lead_id,q.workstream_id,q.sender_account_id,q.delivery_status,
               q.provider_message_id,q.sent_at,q.recipient_value AS recipient,
               ws.workstream_type,ws.lifecycle_status,ws.status AS workstream_status,ws.status_reason,ws.client_business_id AS business_id,
               sender.sender_identity,relationship.do_not_call,relationship.negotiation_stage AS relationship_status
        FROM outreachsendqueue q JOIN lead_workstreams ws ON ws.id=q.workstream_id
        JOIN outreach_sender_accounts sender ON sender.id=q.sender_account_id
        LEFT JOIN lead_relationship_states relationship ON relationship.workstream_id=ws.id
        WHERE q.id=%s AND q.workstream_id=%s AND q.channel='email' ''',
        (request.get('previous_queue_id'), workstream_id))
    source = _row(cursor.fetchone())
    if request.get('sender_migration_receipt_id'):
        source = load_sender_migration_receipt(cursor, workstream_id, request)
    elif request.get('previous_receipt_event_id'):
        source = load_observed_sent_receipt(cursor, workstream_id, request['previous_receipt_event_id'], request)
    if not source:
        raise ValueError('followup_prior_send_not_found')
    profile = _profile(request)
    trusted_history_receipt = (
        _riderra_fresh_history_receipt(cursor, request, source)
        if profile['version'] == RIDERRA_VERSION else None
    )
    room_history_cutoff = (trusted_history_receipt.get('covered_through')
                           if trusted_history_receipt else request.get('reviewed_at'))
    # A second touch is never allowed to race an unknown/active send.  This is
    # checked on every preview and approval, not only when the package is made.
    # Queue primary keys in the deployed schema are text, whereas campaign
    # identifiers are UUIDs.  Keep both comparisons on their explicit text
    # representations: PostgreSQL otherwise tries to apply ``text <> uuid``
    # before it can evaluate the Riderra-only exclusion branch.
    exclude_current_campaign = (
        str(current_campaign_id) if current_campaign_id and profile['version'] in {VERSION, RIDERRA_VERSION}
        else None
    )
    cursor.execute(
        '''SELECT 1
             FROM outreachsendqueue q
             JOIN outreach_campaign_touches t ON t.id=q.campaign_touch_id
             JOIN outreach_campaigns c ON c.id=t.campaign_id
            WHERE c.lead_id=%s AND q.channel='email'
              AND q.id <> COALESCE(%s::uuid, '00000000-0000-0000-0000-000000000000'::uuid)::text
              -- During native follow-up dispatch, this is the already-approved
              -- follow-up's own queue.  Exclude only that exact campaign;
              -- every other active/unknown send remains a hard stop.
              AND (%s::uuid IS NULL OR c.id::text <> %s::uuid::text
                   OR (%s AND (q.delivery_status='unknown'
                       OR lower(COALESCE(q.error_text,'')) LIKE '%%send_uncertain%%')))
              AND (q.delivery_status IN ('queued','reserved','sending','unknown')
                   OR lower(COALESCE(q.error_text,'')) LIKE '%%send_uncertain%%')
            LIMIT 1''',
        (source['lead_id'], request.get('previous_queue_id'), exclude_current_campaign, exclude_current_campaign, profile['version'] == VERSION),
    )
    if cursor.fetchone():
        raise ValueError('followup_active_or_uncertain_queue')
    cursor.execute(
        '''SELECT 1 FROM outreach_suppressions
            WHERE (expires_at IS NULL OR expires_at > NOW())
              AND lead_id=%s
              AND (scope_type='platform_safety'
                   OR (scope_type='business' AND COALESCE(business_id::text,'')=COALESCE(%s,'')))
            LIMIT 1''',
        (source['lead_id'], profile['business_id']),
    )
    if cursor.fetchone():
        raise ValueError('followup_recipient_suppressed')
    cursor.execute('''SELECT classification,provider_event_id,raw_payload_json,occurred_at
        FROM outreach_inbound_events
        WHERE lead_id=%s AND channel='email' AND occurred_at >= %s''',
        (source['lead_id'], source['sent_at']))
    inbound = [_row(row) for row in cursor.fetchall()]
    outcome_types = (RIDERRA_HARD_OUTCOMES + ('lost',)
                     if profile['version'] == RIDERRA_VERSION else HARD_OUTCOMES)
    outcome_placeholders = ','.join(['%s'] * len(outcome_types))
    cursor.execute(f'''SELECT event.outcome_type,event.payload_json FROM outreach_learning_events event
        JOIN outreach_campaigns campaign ON campaign.id=event.campaign_id
        WHERE campaign.lead_id=%s AND event.outcome_type IN ({outcome_placeholders})''',
        (source['lead_id'], *outcome_types))
    all_outcomes = [_row(row) for row in cursor.fetchall()]
    hard = ([event for event in all_outcomes if not _riderra_auto_no_reply_lost(event)]
            if profile['version'] == RIDERRA_VERSION else all_outcomes)
    cursor.execute('''SELECT message.id FROM sales_rooms room
        JOIN sales_room_messages message ON message.room_id=room.id
        WHERE room.lead_id=%s AND (room.workstream_id=%s OR room.workstream_id IS NULL)
          AND (message.direction='inbound' OR message.author_type IN ('visitor','partner','recipient'))
          AND NULLIF(BTRIM(COALESCE(message.body_text,'')), '') IS NOT NULL
          AND (COALESCE(message.source_channel,'digital_room') <> 'email'
               OR COALESCE(message.occurred_at,message.created_at) > %s) LIMIT 1''',
        (source['lead_id'], workstream_id, room_history_cutoff))
    if cursor.fetchone():
        raise ValueError('followup_unreviewed_room_conversation')
    cursor.execute('''SELECT id,raw_payload_json,occurred_at FROM outreach_inbound_events
        WHERE lead_id=%s AND channel='email' AND classification IN ('permanent_delivery_failure','bounce')''', (source['lead_id'],))
    ignored = validate_prior_route_failures(request, source, [_row(row) for row in cursor.fetchall()])
    result = validate_request(request, source, inbound, hard, cursor=cursor)
    if trusted_history_receipt:
        result['trusted_history_receipt'] = trusted_history_receipt
    result['ignored_failure_event_ids'] = ignored
    result.pop('source_sender_identity',None)
    result.pop('provider_source_url',None)
    if source.get('source_sender_identity'):
        result['source_sender_identity']=source['source_sender_identity']
        result['provider_source_url']=source['provider_source_url']
    return result


def validate_campaign_followup(cursor, campaign, touches, *, approving_user_id=None):
    request = (campaign.get('policy_json') or {}).get('followup_context')
    if not request:
        return None
    context = load_followup_context(
        cursor, str(campaign['workstream_id']), request,
        current_campaign_id=str(campaign.get('id') or ''),
    )
    approver = _text(approving_user_id or campaign.get('approved_by'))
    if not approver or approver != _text(context.get('requested_by')):
        raise ValueError('followup_approval_actor_changed')
    if len(touches) != 1:
        raise ValueError('followup_requires_one_email')
    touch = touches[0]
    if touch.get('channel') != 'email' or str(touch.get('sender_account_id')) != context['sender_account_id']:
        raise ValueError('followup_channel_or_sender_changed')
    if hashlib.sha256(_text(touch.get('generated_text')).encode()).hexdigest() != context['body_sha256'] or touch.get('subject') != context['subject']:
        raise ValueError('followup_approved_copy_changed')
    cursor.execute('SELECT normalized_value,verification_status FROM lead_contact_points WHERE id=%s', (touch.get('contact_point_id'),))
    contact = _row(cursor.fetchone())
    is_riderra_followup = context.get('version') == RIDERRA_VERSION
    if (_text(contact.get('normalized_value')).lower() != _text(context['recipient']).lower()
            or contact.get('verification_status') in {'invalid', 'stale'}
            or (is_riderra_followup and contact.get('verification_status') != 'confirmed_source')):
        raise ValueError('followup_contact_changed')
    if (touch.get('message_brief_json') or {}).get('email_reply_context') != context['reply_context']:
        raise ValueError('followup_reply_headers_changed')
    return context


def reapprove_existing_followup(cursor, campaign_id, request, *, user_id):
    """Bind reviewed history to the same unsent queue; retain copy and quality gate."""
    from psycopg2.extras import Json
    from services.outreach_safety_service import approval_snapshot_hash
    from services.outreach_campaign_service import record_campaign_event
    cursor.execute('SELECT * FROM outreach_campaigns WHERE id=%s FOR UPDATE', (campaign_id,))
    campaign = _row(cursor.fetchone())
    if campaign.get('status') != 'approved' or str(campaign.get('approved_by')) != str(user_id):
        raise ValueError('followup_existing_approval_required')
    cursor.execute('SELECT * FROM outreach_campaign_touches WHERE campaign_id=%s ORDER BY sequence_index', (campaign_id,))
    touches = [_row(row) for row in cursor.fetchall()]
    if approval_snapshot_hash(campaign, touches) != campaign.get('approved_snapshot_hash'):
        raise ValueError('approval_version_changed')
    if len(touches) != 1 or not (touches[0].get('quality_gate_json') or {}).get('passed'):
        raise ValueError('followup_existing_quality_required')
    cursor.execute('SELECT id,delivery_status,dispatch_started_at,sent_at FROM outreachsendqueue WHERE campaign_touch_id=%s FOR UPDATE', (touches[0]['id'],))
    queue = _row(cursor.fetchone())
    if queue.get('delivery_status') != 'queued' or queue.get('dispatch_started_at') or queue.get('sent_at'):
        raise ValueError('followup_existing_queue_not_unsent')
    context = load_followup_context(
        cursor, str(campaign['workstream_id']), request,
        current_campaign_id=str(campaign_id),
    )
    campaign['policy_json'] = {**(campaign.get('policy_json') or {}), 'followup_context': context}
    touches[0]['message_brief_json'] = {**(touches[0].get('message_brief_json') or {}), 'email_reply_context': context['reply_context']}
    validate_campaign_followup(cursor, campaign, touches, approving_user_id=user_id)
    snapshot = approval_snapshot_hash(campaign, touches)
    cursor.execute('UPDATE outreach_campaign_touches SET message_brief_json=%s,updated_at=NOW() WHERE id=%s', (Json(touches[0]['message_brief_json']), touches[0]['id']))
    cursor.execute('UPDATE outreach_campaigns SET policy_json=%s,approved_snapshot_hash=%s,approved_at=NOW(),updated_at=NOW() WHERE id=%s', (Json(campaign['policy_json']), snapshot, campaign_id))
    record_campaign_event(cursor, campaign_id, 'campaign_followup_authorized', actor_id=user_id,
        payload={'queue_id': str(queue['id']), 'contract_version': VERSION, 'copy_unchanged': True})
    return {'campaign_id': str(campaign_id), 'queue_id': str(queue['id']), 'copy_unchanged': True}


def recover_paused_riderra_followup(cursor, campaign_id, request, *, user_id):
    """Resume one never-dispatched Riderra row after fresh native history.

    This is deliberately not a new campaign or a copy regeneration path.
    Anything with a dispatch attempt, sent timestamp, unknown result, changed
    approval, or changed bytes remains stopped for investigation.
    """
    from psycopg2.extras import Json
    from services.outreach_safety_service import approval_snapshot_hash
    from services.outreach_campaign_service import record_campaign_event
    cursor.execute('SELECT * FROM outreach_campaigns WHERE id=%s FOR UPDATE', (campaign_id,))
    campaign = _row(cursor.fetchone())
    policy = campaign.get('policy_json') or {}
    if (campaign.get('status') != 'paused'
            or policy.get('approval_mode') != 'riderra_followup'
            or str(campaign.get('approved_by') or '') != str(user_id)):
        raise ValueError('riderra_followup_paused_recovery_scope_invalid')
    cursor.execute('SELECT * FROM outreach_campaign_touches WHERE campaign_id=%s ORDER BY sequence_index FOR UPDATE', (campaign_id,))
    touches = [_row(row) for row in cursor.fetchall()]
    if len(touches) != 1 or touches[0].get('status') != 'paused':
        raise ValueError('riderra_followup_paused_recovery_touch_invalid')
    cursor.execute('SELECT * FROM outreachsendqueue WHERE campaign_touch_id=%s FOR UPDATE', (touches[0]['id'],))
    queue = _row(cursor.fetchone())
    recoverable_preflight_reasons = {
        'riderra_reply_preflight_unverified',
        'riderra_followup_daily_capacity_reached',
        'riderra_followup_reply_sync_cutoff_stale',
        'riderra_followup_capacity_snapshot_stale',
    }
    if (queue.get('delivery_status') != 'paused'
            or queue.get('error_text') not in recoverable_preflight_reasons
            # Native dispatch marks the queue claimed before it runs
            # preflight.  A non-null claim timestamp is not SMTP evidence;
            # require the corresponding durable preflight-blocked event below.
            or queue.get('dispatch_started_at') is None
            or queue.get('preflight_at') is None
            or queue.get('preflight_at') < queue.get('dispatch_started_at')
            or queue.get('sent_at') is not None
            or queue.get('provider_message_id')
            or 'unknown' in str(queue.get('error_text') or '').lower()):
        raise ValueError('riderra_followup_paused_recovery_delivery_invalid')
    cursor.execute(
        '''SELECT 1 FROM outreach_campaign_events
            WHERE campaign_id=%s AND touch_id=%s
              AND event_type='touch_preflight_blocked'
              AND reason_code=%s
              AND created_at >= %s
            LIMIT 1''',
        (campaign_id, touches[0]['id'], queue['error_text'], queue['dispatch_started_at']),
    )
    if not cursor.fetchone():
        raise ValueError('riderra_followup_paused_recovery_preflight_proof_missing')
    # The original approval hash must be intact before fresh reply-sync facts
    # replace its time-bound follow-up context.  The new context will receive
    # its own audited snapshot below; comparing it to the old snapshot would
    # reject every legitimate recovery solely because `reviewed_at` changed.
    old_snapshot = approval_snapshot_hash(campaign, touches)
    if old_snapshot != campaign.get('approved_snapshot_hash'):
        raise ValueError('riderra_followup_paused_recovery_copy_changed')
    # Fresh context reload performs complete native receipt, reply, bounce,
    # suppression, authorization and immutable body/header verification.
    context = load_followup_context(
        cursor, str(campaign['workstream_id']), request,
        current_campaign_id=str(campaign_id),
    )
    campaign['policy_json'] = {**policy, 'followup_context': context}
    touches[0]['message_brief_json'] = {**(touches[0].get('message_brief_json') or {}),
                                        'email_reply_context': context['reply_context']}
    validate_campaign_followup(cursor, campaign, touches, approving_user_id=user_id)
    refreshed_snapshot = approval_snapshot_hash(campaign, touches)
    cursor.execute('UPDATE outreach_campaign_touches SET status=%s,message_brief_json=%s,updated_at=NOW() WHERE id=%s',
                   ('queued', Json(touches[0]['message_brief_json']), touches[0]['id']))
    cursor.execute('''UPDATE outreachsendqueue SET delivery_status='queued',preflight_reason=NULL,error_text=NULL,
                      next_retry_at=NULL,updated_at=NOW() WHERE id=%s''', (queue['id'],))
    cursor.execute('''UPDATE outreach_campaigns SET status='approved',stop_reason=NULL,needs_attention_reason=NULL,
                      policy_json=%s,approved_snapshot_hash=%s,approved_at=NOW(),updated_at=NOW() WHERE id=%s''',
                   (Json(campaign['policy_json']), refreshed_snapshot, campaign_id))
    record_campaign_event(cursor, campaign_id, 'riderra_followup_paused_recovered', actor_id=user_id,
        payload={'queue_id': str(queue['id']), 'copy_unchanged': True, 'fresh_history': True,
                 'prior_approval_snapshot_hash': old_snapshot,
                 'refreshed_approval_snapshot_hash': refreshed_snapshot})
    return {'campaign_id': str(campaign_id), 'queue_id': str(queue['id']), 'copy_unchanged': True}
