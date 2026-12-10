"""Scoped mail history on the existing outreach workstreams. Never sends mail."""
import hashlib
import logging
import json
import uuid
import time
from datetime import datetime, timezone
from urllib.parse import quote

from psycopg2.extras import Json
from pg_db_utils import get_db_connection
from services.outreach_gmail_reader import GmailReader, GmailReadError, GmailHistoryExpired, normalize_message


def scope_key(scope, business):
    if scope not in {'business','platform'} or (scope=='business' and not business) or (scope=='platform' and business):
        raise ValueError('mail_scope_invalid')
    return scope+':'+str(business or '')


def authorize_scope(cursor, user_id, scope, business, write=False):
    scope_key(scope,business)
    cursor.execute('SELECT id,is_active,is_superadmin FROM users WHERE id=%s',(user_id,))
    user=dict(cursor.fetchone() or {})
    if not user.get('is_active'):raise PermissionError('Аккаунт недоступен')
    if scope=='platform':
        if not user.get('is_superadmin'):raise PermissionError('Нет доступа к аутричу LocalOS')
    else:
        from services.operator_audio import authorize_actor
        authorize_actor(cursor,user_id,business,check_subscription=False,require_write=write)
    return user


def authorize_sender(cursor, sender_id, user_id):
    cursor.execute('SELECT * FROM outreach_sender_accounts WHERE id=%s AND channel=\'email\'',(sender_id,))
    sender=dict(cursor.fetchone() or {})
    if not sender:raise PermissionError('Ящик недоступен')
    user=authorize_scope(cursor,user_id,sender['scope_type'],sender.get('business_id'),write=True)
    # Routing a shared account is a platform administration operation.
    if sender['scope_type']=='platform' and not user.get('is_superadmin'):
        raise PermissionError('Настройки общего ящика доступны администратору')
    if sender.get('status')!='connected':raise ValueError('mailbox_not_connected')
    return sender


def conversation_state(last_inbound, last_outbound, complete=True, terminal=False):
    if terminal:return 'closed'
    if not complete:return 'history_unknown'
    if last_inbound and (not last_outbound or last_inbound>last_outbound):return 'needs_reply'
    if last_outbound:return 'waiting_partner'
    return 'history_unknown'


def routing_decision(label_ids, routes, previous=None):
    targets={(r['scope_type'],r.get('business_id')) for r in routes if r['active'] and r['label_id'] in label_ids}
    if len(targets)>1:
        old=(previous['scope_type'],previous.get('business_id')) if previous and previous.get('manual_scope') else None
        if old in targets:return old,None
        return None,'multiple_client_labels'
    target=next(iter(targets),None)
    old=(previous['scope_type'],previous.get('business_id')) if previous and previous.get('scope_type') else None
    if old and target and old!=target:return None,'existing_thread_scope_mismatch'
    return target or old,None


def previous_mail_binding(cursor, sender_id, scope, business, messages):
    """Prefer recorded communication evidence over a changed/ambiguous contact."""
    rfcs=sorted({str(rfc or '').strip().lower() for m in messages for rfc in [m.get('rfc_message_id'),*(m.get('dsn_original_message_ids') or [])]}-{''})
    cursor.execute("""WITH recorded AS (
        SELECT workstream_id FROM outreach_thread_bindings WHERE sender_account_id=%s
          AND channel='email' AND status='active' AND LOWER(BTRIM(external_thread_id))=ANY(%s)
        UNION SELECT workstream_id FROM outreachsendqueue WHERE sender_account_id=%s
          AND channel='email' AND LOWER(BTRIM(provider_message_id))=ANY(%s)
        UNION SELECT workstream_id FROM outreach_inbound_events WHERE sender_account_id=%s
          AND channel='email' AND LOWER(BTRIM(raw_payload_json->>'message_id'))=ANY(%s)
        ) SELECT DISTINCT w.id,w.lead_id,w.client_business_id,w.workstream_type
        FROM recorded r JOIN lead_workstreams w ON w.id=r.workstream_id
        WHERE w.workstream_type IN ('client_partnership','localos_sales')""",
        (sender_id,rfcs,sender_id,rfcs,sender_id,rfcs))
    rows=[dict(row) for row in cursor.fetchall()]
    foreign=[row for row in rows if ('business' if row['client_business_id'] else 'platform',row['client_business_id'])!=(scope,business)]
    if foreign:
        scopes={(row['client_business_id']) for row in rows}
        return None,'existing_native_scope_mismatch' if len(scopes)==1 else 'multiple_existing_scopes',foreign[0] if len(scopes)==1 else None
    if rows:return rows[0] if len(rows)==1 else None,None,None
    peers=set()
    for message in messages:
        peers.update((message.get('dsn_recipient_emails') or [message['from_email']]) if message['direction']=='inbound' else message['to_emails'])
    peers.discard('')
    cursor.execute("""SELECT DISTINCT w.id,w.lead_id FROM outreach_thread_bindings b
        JOIN lead_workstreams w ON w.id=b.workstream_id
        WHERE b.sender_account_id=%s AND b.channel='email' AND b.status='active'
          AND LOWER(BTRIM(b.external_peer_id))=ANY(%s)
          AND ((%s='business' AND w.workstream_type='client_partnership' AND w.client_business_id=%s)
            OR (%s='platform' AND w.workstream_type='localos_sales' AND w.client_business_id IS NULL))""",
        (sender_id,sorted(peers),scope,business,scope))
    rows=[dict(row) for row in cursor.fetchall()]
    if rows:return rows[0] if len(rows)==1 else None,None,None
    return find_workstream(cursor,scope,business,messages),None,None


def quarantine_mail_thread(cursor, sender_id, provider_id, reason, prior=None):
    prior=prior or {};business=prior.get('client_business_id')
    cursor.execute("""INSERT INTO outreach_mail_threads(id,sender_account_id,provider_thread_id,status,conflict_reason,
        scope_type,business_id,workstream_id,lead_id) VALUES (%s,%s,%s,'conflict',%s,%s,%s,%s,%s)
        ON CONFLICT(sender_account_id,provider_thread_id) DO UPDATE SET status='conflict',
        conflict_reason=EXCLUDED.conflict_reason,history_complete=FALSE,updated_at=NOW()""",
        (str(uuid.uuid4()),sender_id,provider_id,reason,('business' if business else 'platform') if prior else None,
         business,prior.get('id'),prior.get('lead_id')))
    return {'threads':0,'messages':0,'conflicts':1}


def find_workstream(cursor, scope, business, messages):
    peers=set()
    for message in messages:
        if message['direction']=='inbound':peers.update(message.get('dsn_recipient_emails') or [message['from_email']])
        else:peers.update(message['to_emails'])
    peers.discard('')
    if not peers:return None
    cursor.execute('''SELECT DISTINCT w.id,w.lead_id FROM lead_workstreams w
        JOIN prospectingleads l ON l.id=w.lead_id LEFT JOIN lead_contact_points p ON p.lead_id=w.lead_id
        WHERE ((%s='platform' AND w.workstream_type='localos_sales' AND w.client_business_id IS NULL)
            OR (%s='business' AND w.client_business_id=%s AND w.workstream_type='client_partnership'))
          AND ((p.contact_type='email' AND p.verification_status IN ('confirmed_source','verified')
                AND LOWER(BTRIM(p.normalized_value))=ANY(%s)) OR LOWER(BTRIM(l.email))=ANY(%s))''',
        (scope,scope,business,list(peers),list(peers)))
    rows=[dict(row) for row in cursor.fetchall()]
    return rows[0] if len(rows)==1 else None


def stop_cold_touches(cursor, workstream_id, classification):
    if not workstream_id:return
    cursor.execute('''UPDATE outreach_campaigns SET status='stopped',stop_reason=%s,updated_at=NOW()
        WHERE workstream_id=%s AND status IN ('approved','active','paused')
          AND (%s OR (COALESCE(policy_json->>'approval_mode','') <> 'riderra_followup'
          AND COALESCE(policy_json->>'campaign_kind','') <> 'conversation_followup'
          AND NOT (policy_json ? 'followup_context')))
        RETURNING id''',('reply:'+classification,workstream_id,classification in {'unsubscribe','not_interested','complaint'}))
    ids=[str(row['id']) for row in cursor.fetchall()]
    if not ids:return
    cursor.execute('''UPDATE outreach_campaign_touches SET status='cancelled',preflight_reason='reply_received',updated_at=NOW()
        WHERE campaign_id::text=ANY(%s) AND status IN ('approved','scheduled','queued','paused','awaiting_manual_send')''',(ids,))
    cursor.execute('''UPDATE outreachsendqueue SET delivery_status='cancelled',preflight_reason='reply_received',updated_at=NOW()
        WHERE campaign_touch_id IN (SELECT id FROM outreach_campaign_touches WHERE campaign_id::text=ANY(%s))
          AND delivery_status IN ('queued','retry','paused')''',(ids,))


def project_message(cursor, thread, message, classification):
    if not thread.get('workstream_id') or message['direction']!='inbound':return
    provider='gmail:'+str(thread['sender_account_id'])+':'+message['provider_message_id']
    if message.get('rfc_message_id'):
        cursor.execute('SELECT pg_advisory_xact_lock(hashtext(%s))',('email-inbound:'+str(thread['sender_account_id'])+':'+message['rfc_message_id'].strip().lower(),))
    cursor.execute('''INSERT INTO outreach_inbound_events(id,lead_id,workstream_id,sender_account_id,channel,
        provider_event_id,event_type,classification,is_human,stops_campaign,confidence,raw_payload_json,classified_by,occurred_at)
        SELECT %s,%s,%s,%s,'email',%s,'reply',%s,%s,%s,%s,%s,'gmail_history',%s
        WHERE NOT EXISTS (SELECT 1 FROM outreach_inbound_events WHERE sender_account_id=%s
          AND channel='email' AND ((%s IS NOT NULL AND LOWER(raw_payload_json->>'message_id')=LOWER(%s)) OR provider_event_id=%s))
        ON CONFLICT DO NOTHING''',
        (str(uuid.uuid4()),thread['lead_id'],thread['workstream_id'],thread['sender_account_id'],provider,
         classification['classification'],classification['is_human'],classification['stops_campaign'],classification.get('confidence',1),
         Json({'raw_reply':message['body_text'],'message_id':message.get('rfc_message_id'),
               'gmail_thread_id':thread['provider_thread_id'],'gmail_message_id':message['provider_message_id'],
               'subject':message['subject'],'from_email':message['from_email']}),message['occurred_at'],
         thread['sender_account_id'],message.get('rfc_message_id'),message.get('rfc_message_id'),provider))
    inserted=cursor.rowcount>0
    if message.get('dsn_classification'):
        cursor.execute('''UPDATE outreach_inbound_events SET classification=%s,is_human=FALSE,stops_campaign=%s,confidence=%s
            WHERE sender_account_id=%s AND workstream_id=%s AND
              ((provider_event_id=%s AND classified_by='gmail_history') OR
               (classified_by='reply_tracking_v1' AND LOWER(BTRIM(raw_payload_json->>'message_id'))=LOWER(%s)
                AND classification IN ('out_of_office','system_acknowledgement','temporary_delivery_failure','permanent_delivery_failure','bounce')))''',
            (classification['classification'],classification['stops_campaign'],classification.get('confidence',1),
             thread['sender_account_id'],thread['workstream_id'],provider,message.get('rfc_message_id')))
    if classification['is_human'] and inserted:
        stop_cold_touches(cursor,thread['workstream_id'],classification['classification'])
        if classification['classification'] in {'unsubscribe','not_interested','complaint'}:
            from services.outreach_safety_service import recipient_key
            cursor.execute('''INSERT INTO outreach_suppressions(id,lead_id,workstream_id,scope_type,business_id,
                recipient_key,reason_code,source,created_at,updated_at)
                SELECT %s,%s,%s,%s,%s,%s,%s,'gmail_history',NOW(),NOW()
                WHERE NOT EXISTS (SELECT 1 FROM outreach_suppressions WHERE workstream_id=%s AND reason_code=%s)''',
                (str(uuid.uuid4()),thread['lead_id'],thread['workstream_id'],thread['scope_type'],thread['business_id'],
                 recipient_key(thread['lead_id']),classification['classification'],thread['workstream_id'],classification['classification']))


def save_thread(cursor, sender_id, data, routes, own_email, expected_scope):
    from services.outreach_safety_service import classify_inbound_event
    thread_id=str(data['id'])
    labels=set(x for m in data.get('messages') or [] for x in m.get('labelIds') or [])
    cursor.execute('SELECT * FROM outreach_mail_threads WHERE sender_account_id=%s AND provider_thread_id=%s FOR UPDATE',(sender_id,thread_id))
    old=dict(cursor.fetchone() or {})
    target,conflict=routing_decision(labels,routes,old)
    if target and target!=expected_scope:
        # Discovery may overmatch; a scoped job never imports another client's data.
        return {'threads':0,'messages':0,'conflicts':0}
    if not target and not conflict:return {'threads':0,'messages':0,'conflicts':0}
    if conflict:return quarantine_mail_thread(cursor,sender_id,thread_id,conflict)
    scope,business=target
    messages=sorted([normalize_message(m,own_email) for m in data.get('messages') or [] if 'DRAFT' not in (m.get('labelIds') or [])],key=lambda m:(m['occurred_at'],m['provider_message_id']))
    if not messages:return {'threads':0,'messages':0,'conflicts':0}
    recorded,conflict,prior=previous_mail_binding(cursor,sender_id,scope,business,messages)
    if conflict:return quarantine_mail_thread(cursor,sender_id,thread_id,conflict,prior)
    binding={'id':old.get('workstream_id'),'lead_id':old.get('lead_id')} if old.get('workstream_id') else recorded
    identifier=str(old.get('id') or uuid.uuid4())
    cursor.execute('''INSERT INTO outreach_mail_threads(id,sender_account_id,provider_thread_id,scope_type,business_id,
        workstream_id,lead_id,status,subject,labels_json,history_complete)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,TRUE)
        ON CONFLICT(sender_account_id,provider_thread_id) DO UPDATE SET scope_type=EXCLUDED.scope_type,business_id=EXCLUDED.business_id,workstream_id=EXCLUDED.workstream_id,
        lead_id=EXCLUDED.lead_id,status=EXCLUDED.status,subject=EXCLUDED.subject,labels_json=EXCLUDED.labels_json,
        conflict_reason=NULL,history_complete=TRUE,updated_at=NOW() RETURNING *''',
        (identifier,sender_id,thread_id,scope,business,binding.get('id') if binding else None,binding.get('lead_id') if binding else None,
         'active' if binding else 'unlinked',messages[-1]['subject'] if messages else '',Json(sorted(labels))))
    thread=dict(cursor.fetchone());added=0
    for message in messages:
        reviewed=None
        if message['direction']=='inbound' and thread.get('workstream_id') and message.get('rfc_message_id') and not message.get('dsn_classification'):
            cursor.execute('''SELECT classification FROM outreach_inbound_events
                WHERE sender_account_id=%s AND workstream_id=%s AND classified_by='manual_review'
                  AND LOWER(BTRIM(raw_payload_json->>'message_id'))=LOWER(%s)
                ORDER BY occurred_at DESC,id LIMIT 1''',
                (sender_id,thread['workstream_id'],message['rfc_message_id']))
            review=cursor.fetchone()
            if review:reviewed=review['classification']
        classification=classify_inbound_event({'subject':message['subject'],'body':message['body_text'],
            'auto_submitted':message['auto_submitted'],'precedence':message['precedence'],
            'classification':message.get('dsn_classification') or reviewed})
        cursor.execute('''INSERT INTO outreach_mail_messages(id,thread_id,sender_account_id,provider_message_id,rfc_message_id,
            direction,occurred_at,from_email,to_emails,subject,body_text,classification,is_human,has_attachments)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) ON CONFLICT(sender_account_id,provider_message_id)
            DO UPDATE SET body_text=EXCLUDED.body_text,subject=EXCLUDED.subject,classification=EXCLUDED.classification,is_human=EXCLUDED.is_human
            RETURNING (xmax=0) inserted''',
            (str(uuid.uuid4()),thread['id'],sender_id,message['provider_message_id'],message.get('rfc_message_id'),
             message['direction'],message['occurred_at'],message['from_email'],Json(message['to_emails']),message['subject'],
             message['body_text'],classification['classification'],classification['is_human'] if message['direction']=='inbound' else False,message['has_attachments']))
        added+=int(cursor.fetchone()['inserted'])
        project_message(cursor,thread,message,classification)
    cursor.execute('''UPDATE outreach_mail_threads SET
        last_inbound_classification=(SELECT classification FROM outreach_mail_messages WHERE thread_id=%s AND direction='inbound' AND is_human ORDER BY occurred_at DESC,provider_message_id DESC LIMIT 1),
        last_inbound_at=(SELECT MAX(occurred_at) FROM outreach_mail_messages WHERE thread_id=%s AND direction='inbound' AND is_human),
        last_outbound_at=(SELECT MAX(occurred_at) FROM outreach_mail_messages WHERE thread_id=%s AND direction='outbound'),
        last_message_at=(SELECT MAX(occurred_at) FROM outreach_mail_messages WHERE thread_id=%s),updated_at=NOW() WHERE id=%s''',
        (thread['id'],thread['id'],thread['id'],thread['id'],thread['id']))
    return {'threads':int(not old),'messages':added,'conflicts':0}


def _full_checkpoint(reader):
    checkpoint={'route':0,'page':None,'pending':[],'watch':None,'stage':'discover',
                'counts':{'threads':0,'messages':0,'conflicts':0}}
    if callable(getattr(reader,'profile',None)):
        checkpoint['baseline_history_id']=reader.profile()['historyId']
    return checkpoint


def _history_threads(response, relevant_labels=None, tracked=None):
    identifiers=[];relevant=set(tracked or [])
    for event in response.get('history') or []:
        messages=list(event.get('messages') or [])
        for kind in ['messagesAdded','messagesDeleted','labelsAdded','labelsRemoved']:
            for item in event.get(kind) or []:
                message=item.get('message') or {};messages.append(message)
                if relevant_labels is not None and relevant_labels.intersection(set(message.get('labelIds') or []) | set(item.get('labelIds') or [])):
                    relevant.add(message.get('threadId'))
        if relevant_labels is not None:
            relevant.update(m.get('threadId') for m in messages if relevant_labels.intersection(m.get('labelIds') or []))
        identifiers.extend(m['threadId'] for m in messages if m.get('threadId'))
    return [identifier for identifier in dict.fromkeys(identifiers) if relevant_labels is None or identifier in relevant]


def _verify_sync_write(cursor,sender_id,version,guard):
    if guard:guard()
    cursor.execute('SELECT version,read_enabled FROM outreach_mail_connections WHERE sender_account_id=%s FOR UPDATE',(sender_id,))
    current=cursor.fetchone()
    if not current or not current['read_enabled'] or current['version']!=version:
        raise GmailReadError('gmail_configuration_changed')


def _read_sync_thread(cursor,reader,sender_id,external_id,routes,connection,scope,business,guard):
    """Gmail message contents are immutable; compare cached membership before reading bodies."""
    cursor.execute('SELECT * FROM outreach_mail_threads WHERE sender_account_id=%s AND provider_thread_id=%s',
                   (sender_id,external_id))
    old=dict(cursor.fetchone() or {})
    if old and callable(getattr(reader,'profile',None)):
        data=reader.thread(external_id,metadata=True)
        _verify_sync_write(cursor,sender_id,connection['version'],guard)
        labels={label for m in data.get('messages') or [] for label in m.get('labelIds') or []}
        target,conflict=routing_decision(labels,routes,old)
        if conflict:return quarantine_mail_thread(cursor,sender_id,external_id,conflict)
        if target!=(scope,business):return {'threads':0,'messages':0,'conflicts':0}
        if old.get('status')=='active' and old.get('history_complete') and old.get('workstream_id'):
            cursor.execute('SELECT provider_message_id FROM outreach_mail_messages WHERE thread_id=%s',(old['id'],))
            cached={r['provider_message_id'] for r in cursor.fetchall()}
            current={m['id'] for m in data.get('messages') or [] if 'DRAFT' not in (m.get('labelIds') or [])}
            if cached==current:
                cursor.execute('''UPDATE outreach_mail_threads SET labels_json=%s,last_checked_at=NOW(),
                    checked_version=%s,updated_at=NOW() WHERE id=%s''',(Json(sorted(labels)),connection['version'],old['id']))
                return {'threads':0,'messages':0,'conflicts':0}
    data=reader.thread(external_id)
    _verify_sync_write(cursor,sender_id,connection['version'],guard)
    counts=save_thread(cursor,sender_id,data,routes,connection['mailbox_key'],(scope,business))
    cursor.execute('''UPDATE outreach_mail_threads SET last_checked_at=NOW(),checked_version=%s
        WHERE sender_account_id=%s AND provider_thread_id=%s AND scope_type=%s
          AND business_id IS NOT DISTINCT FROM %s AND status IN ('active','unlinked')''',
        (connection['version'],sender_id,external_id,scope,business))
    return counts


def sync_connection(sender_id, scope, business, reader=None, thread_limit=20, guard=None):
    key=scope_key(scope,business);conn=get_db_connection();cursor=conn.cursor();locked=False
    try:
        cursor.execute('SELECT pg_try_advisory_lock(hashtextextended(%s,0)) locked',('outreach-mail:'+sender_id,))
        locked=cursor.fetchone()['locked']
        if not locked:return {'status':'busy'}
        cursor.execute('SELECT * FROM outreach_mail_connections WHERE sender_account_id=%s AND read_enabled=TRUE',(sender_id,))
        connection=dict(cursor.fetchone() or {})
        if not connection:raise GmailReadError('gmail_authorization_required')
        version=connection['version']
        cursor.execute('SELECT * FROM outreach_mail_routes WHERE sender_account_id=%s AND active=TRUE ORDER BY label_id',(sender_id,))
        routes=[dict(r) for r in cursor.fetchall()];selected=[r for r in routes if r.get('import_enabled') and (r['scope_type'],r.get('business_id'))==(scope,business)]
        if not selected:raise ValueError('mail_scope_not_configured')
        if guard:guard()
        reader=reader or GmailReader.connected(connection)
        states=connection['checkpoint_json'] or {};checkpoint=states.get(key)
        previous=(connection['result_json'] or {}).get(key) or {}
        incremental=callable(getattr(reader,'history',None))
        if not checkpoint:
            if incremental and previous.get('history_id') and previous.get('version')==version:
                checkpoint={'stage':'history','history_id':previous['history_id'],'page':None,'pending':[],
                            'counts':{'threads':0,'messages':0,'conflicts':0}}
            else:checkpoint=_full_checkpoint(reader)
        elif incremental and checkpoint['stage']!='history' and not checkpoint.get('baseline_history_id'):
            # An upgraded in-progress scan has no trustworthy change-stream boundary.
            checkpoint=_full_checkpoint(reader)
        result=checkpoint['counts'];cursor.execute('UPDATE outreach_mail_connections SET last_attempt_at=NOW() WHERE sender_account_id=%s',(sender_id,));conn.commit()
        processed=0;complete=False;deadline=time.monotonic()+80
        while processed<thread_limit and time.monotonic()<deadline:
            if guard:guard()
            cursor.execute('''SELECT c.version,c.read_enabled FROM outreach_mail_connections c
                JOIN outreach_sender_accounts s ON s.id=c.sender_account_id
                WHERE c.sender_account_id=%s AND s.status='connected' ''',(sender_id,))
            allowed=cursor.fetchone()
            if not allowed or not allowed['read_enabled'] or allowed['version']!=version:raise GmailReadError('gmail_configuration_changed')
            if checkpoint['stage']=='history':
                if checkpoint.get('pending') and not checkpoint.get('scoped_history'):
                    # Re-read the same durable page when upgrading an older,
                    # unfiltered checkpoint. Saved messages remain idempotent.
                    checkpoint['pending']=[]
                if not checkpoint['pending']:
                    try:response=reader.history(checkpoint['history_id'],checkpoint.get('page'))
                    except GmailHistoryExpired:
                        checkpoint=_full_checkpoint(reader);states[key]=checkpoint
                        break
                    candidates=_history_threads(response)
                    cursor.execute('''SELECT provider_thread_id FROM outreach_mail_threads WHERE sender_account_id=%s
                        AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s AND provider_thread_id=ANY(%s)''',
                        (sender_id,scope,business,candidates))
                    tracked={row['provider_thread_id'] for row in cursor.fetchall()}
                    checkpoint['pending']=_history_threads(response,{route['label_id'] for route in selected},tracked)
                    checkpoint['scoped_history']=True
                    checkpoint['next_page']=response.get('nextPageToken')
                    checkpoint['latest_history_id']=response['historyId']
                    if not checkpoint['pending']:
                        if checkpoint['next_page']:checkpoint['page']=checkpoint['next_page'];continue
                        complete=True;break
                external_id=checkpoint['pending'][0]
            elif checkpoint['stage']=='discover':
                if checkpoint['route']>=len(selected):checkpoint.update(stage='watch',watch=None);continue
                if not checkpoint['pending']:
                    response=reader.threads(selected[checkpoint['route']]['label_id'],checkpoint.get('page'))
                    checkpoint['pending']=[x['id'] for x in response.get('threads') or []]
                    checkpoint['next_page']=response.get('nextPageToken')
                    if not checkpoint['pending']:
                        if checkpoint['next_page']:checkpoint['page']=checkpoint['next_page']
                        else:checkpoint.update(route=checkpoint['route']+1,page=None)
                        continue
                external_id=checkpoint['pending'][0]
            else:
                cursor.execute('''SELECT id,provider_thread_id FROM outreach_mail_threads WHERE sender_account_id=%s
                    AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s AND status<>'paused'
                    AND (%s IS NULL OR id::text>%s) AND NOT (provider_thread_id=ANY(%s)) ORDER BY id LIMIT 1''',
                    (sender_id,scope,business,checkpoint.get('watch'),checkpoint.get('watch'),checkpoint.get('seen',[])))
                watch=cursor.fetchone()
                if not watch:
                    if incremental and checkpoint.get('baseline_history_id'):
                        checkpoint.update(stage='history',history_id=checkpoint['baseline_history_id'],page=None,pending=[])
                        continue
                    complete=True;break
                external_id=watch['provider_thread_id']
            if guard:guard()
            counts=_read_sync_thread(cursor,reader,sender_id,external_id,routes,connection,scope,business,guard)
            if guard:guard()
            for name in result:result[name]+=counts[name]
            if checkpoint['stage']=='history':
                checkpoint['pending'].pop(0)
                if not checkpoint['pending']:
                    if checkpoint.get('next_page'):checkpoint['page']=checkpoint['next_page']
                    else:complete=True
            elif checkpoint['stage']=='discover':
                checkpoint.setdefault('seen',[]).append(external_id)
                checkpoint['pending'].pop(0)
                if not checkpoint['pending']:
                    if checkpoint.get('next_page'):checkpoint['page']=checkpoint['next_page']
                    else:checkpoint.update(route=checkpoint['route']+1,page=None)
            else:checkpoint['watch']=str(watch['id'])
            states[key]=checkpoint
            cursor.execute('UPDATE outreach_mail_connections SET checkpoint_json=%s,error_code=NULL,updated_at=NOW() WHERE sender_account_id=%s',(Json(states),sender_id))
            conn.commit();processed+=1
            if complete:break
        if complete:states.pop(key,None)
        summary={**result,'status':'checked' if complete else 'partial','complete':complete,'version':version,'attempted_at':datetime.now(timezone.utc).isoformat(),
                 'checked_at':datetime.now(timezone.utc).isoformat() if complete else ((connection['result_json'] or {}).get(key) or {}).get('checked_at')}
        if complete and checkpoint.get('latest_history_id'):summary['history_id']=checkpoint['latest_history_id']
        cursor.execute('''UPDATE outreach_mail_connections SET checkpoint_json=%s,
            last_success_at=CASE WHEN %s THEN NOW() ELSE last_success_at END,
            completed_version=CASE WHEN %s THEN version ELSE completed_version END,
            result_json=jsonb_set(result_json,ARRAY[%s],%s),error_code=NULL,updated_at=NOW() WHERE sender_account_id=%s''',
            (Json(states),complete,complete,key,Json(summary),sender_id));conn.commit();return summary
    except Exception as exc:
        conn.rollback();code=str(exc) if isinstance(exc,GmailReadError) else 'gmail_sync_failed'
        if not isinstance(exc,GmailReadError):
            logging.getLogger(__name__).warning('Gmail history failed: type=%s constraint=%s',type(exc).__name__,getattr(getattr(exc,'diag',None),'constraint_name',None) or 'none')
        cursor.execute('''UPDATE outreach_mail_connections SET error_code=%s,updated_at=NOW(),
            result_json=jsonb_set(result_json,ARRAY[%s],COALESCE(result_json->%s,'{}'::jsonb)||%s)
            WHERE sender_account_id=%s''',(code,key,key,Json({'attempted_at':datetime.now(timezone.utc).isoformat(),'complete':False}),sender_id));conn.commit()
        raise GmailReadError(code) from None
    finally:
        if locked:
            cursor.execute('SELECT pg_advisory_unlock(hashtextextended(%s,0))',('outreach-mail:'+sender_id,));conn.commit()
        conn.close()


def sync_due_connection():
    conn=get_db_connection()
    try:
        cursor=conn.cursor()
        cursor.execute("SELECT to_regclass('public.outreach_mail_connections') present")
        if not cursor.fetchone()['present']:return {'status':'not_configured'}
        cursor.execute('''SELECT r.sender_account_id,r.scope_type,r.business_id,c.result_json FROM outreach_mail_connections c
            JOIN outreach_mail_routes r ON r.sender_account_id=c.sender_account_id AND r.active=TRUE AND r.import_enabled=TRUE
            WHERE c.read_enabled=TRUE AND c.auto_sync_enabled=TRUE
              AND NOT EXISTS (SELECT 1 FROM operator_async_jobs j WHERE j.kind='outreach_mail_sync'
                AND j.status IN ('queued','running') AND j.business_id IS NOT DISTINCT FROM r.business_id
                AND j.payload_json->>'scope_type'=r.scope_type
                AND j.payload_json @> jsonb_build_object('sender_account_id',r.sender_account_id))
            GROUP BY r.sender_account_id,r.scope_type,r.business_id,c.result_json''')
        rows=[dict(r) for r in cursor.fetchall()]
    finally:conn.close()
    if not rows:return {'status':'not_configured'}
    row=min(rows,key=lambda r:((r['result_json'].get(scope_key(r['scope_type'],r.get('business_id'))) or {}).get('attempted_at') or ''))
    return sync_connection(str(row['sender_account_id']),row['scope_type'],row.get('business_id'))


def thread_public(row):
    item=dict(row);item['id']=str(item['id'])
    result=item.get('sync_result') or {}
    checked=result.get('checked_at')
    fresh=bool(item.get('read_enabled') and checked and result.get('complete') and not item.get('error_code')
        and result.get('version')==item.get('connection_version'))
    if fresh:
        fresh=(datetime.now(timezone.utc)-datetime.fromisoformat(checked)).total_seconds()<=300
    verified=item.get('last_checked_at')
    if verified and item.get('checked_version')==item.get('connection_version') and item.get('read_enabled') and not item.get('error_code'):
        fresh=fresh or (datetime.now(timezone.utc)-verified).total_seconds()<=300
    item['state']=conversation_state(item.get('last_inbound_at'),item.get('last_outbound_at'),item.get('history_complete',True) and fresh,
        item.get('lifecycle_status') in {'closed_lost','suppressed','disqualified','not_relevant','closed'}
        or item.get('workstream_status') in {'closed_lost','suppressed','disqualified','not_relevant','closed'} or item.get('last_inbound_classification') in {'not_interested','unsubscribe','complaint'})
    if item.get('workstream_status')=='paused' and item.get('lifecycle_status')!='closed_lost' and item.get('last_inbound_classification') not in {'not_interested','unsubscribe','complaint'}:
        item['state']='paused'
    item['original_url']='https://mail.google.com/mail/u/?authuser='+quote(item.get('mailbox_key') or '')+'#all/'+item['provider_thread_id']
    return item


def _list_gmail_threads(cursor, scope, business, workstream_id=None, limit=50, offset=0):
    cursor.execute('''SELECT t.id,t.sender_account_id,t.provider_thread_id,t.workstream_id,t.lead_id,t.status,t.subject,
        t.history_complete,t.last_checked_at,t.checked_version,t.last_inbound_at,t.last_inbound_classification,t.last_outbound_at,t.last_message_at,l.name lead_name,
        w.lifecycle_status,w.status workstream_status,w.next_step,w.next_action_at,c.mailbox_key,c.error_code,c.version connection_version,c.read_enabled,
        c.result_json->%s sync_result,COUNT(*) OVER() total
        FROM outreach_mail_threads t JOIN outreach_mail_connections c ON c.sender_account_id=t.sender_account_id
        LEFT JOIN prospectingleads l ON l.id=t.lead_id LEFT JOIN lead_workstreams w ON w.id=t.workstream_id
        WHERE t.scope_type=%s AND t.business_id IS NOT DISTINCT FROM %s AND t.status IN ('active','unlinked')
          AND (%s IS NULL OR t.workstream_id::text=%s)
        ORDER BY t.last_message_at DESC NULLS LAST,t.id LIMIT %s OFFSET %s''',
        (scope_key(scope,business),scope,business,workstream_id,workstream_id,limit,offset))
    rows=[thread_public(row) for row in cursor.fetchall()]
    return {'items':rows,'total':rows[0]['total'] if rows else 0}


def _gmail_thread_detail(cursor, identifier, scope, business):
    cursor.execute('''SELECT t.*,c.mailbox_key,c.error_code,c.version connection_version,c.read_enabled,c.result_json->%s sync_result,l.name lead_name,
        w.lifecycle_status,w.status workstream_status,w.next_step,w.next_action_at
        FROM outreach_mail_threads t JOIN outreach_mail_connections c ON c.sender_account_id=t.sender_account_id
        LEFT JOIN prospectingleads l ON l.id=t.lead_id LEFT JOIN lead_workstreams w ON w.id=t.workstream_id
        WHERE t.id=%s AND t.scope_type=%s AND t.business_id IS NOT DISTINCT FROM %s AND t.status IN ('active','unlinked')''',
        (scope_key(scope,business),identifier,scope,business))
    row=cursor.fetchone()
    if not row:raise PermissionError('Переписка недоступна')
    item=thread_public(row)
    cursor.execute('SELECT * FROM outreach_mail_messages WHERE thread_id=%s ORDER BY occurred_at,provider_message_id',(identifier,))
    original='https://mail.google.com/mail/u/?authuser='+quote(row.get('mailbox_key') or '')+'#all/'
    item['messages']=[{**dict(r),'original_url':original+r['provider_message_id']} for r in cursor.fetchall()]
    cursor.execute('''SELECT external_url,status,metadata_json->>'external_type' external_type,
        (metadata_json->>'provider_task_completed')='true' completed
        FROM outreach_external_task_bindings WHERE workstream_id=%s AND status='active' ''',(item.get('workstream_id'),))
    item['tasks']=[dict(r) for r in cursor.fetchall()]
    cursor.execute('''SELECT t.id,t.subject,t.channel,t.scheduled_at,t.status,t.preflight_reason,
        COALESCE(t.approved_text,t.generated_text) message_text,c.status campaign_status
        FROM outreach_campaign_touches t JOIN outreach_campaigns c ON c.id=t.campaign_id
        WHERE c.workstream_id=%s AND t.status IN ('approved','scheduled','queued','paused','awaiting_manual_send')
        ORDER BY t.scheduled_at NULLS LAST,t.id''',(item.get('workstream_id'),))
    item['future_touches']=[dict(r) for r in cursor.fetchall()]
    return item


def list_sources(cursor, scope, business, admin=False, can_write=False, actor_id=None):
    cursor.execute('''SELECT s.id,s.display_name,s.sender_identity,s.scope_type,s.business_id,
        s.last_reply_sync_at native_last_success,s.reply_sync_error native_error,
        c.read_enabled,c.version,c.last_attempt_at,c.error_code,c.result_json->%s sync_result,
        EXISTS(SELECT 1 FROM outreach_mail_routes r WHERE r.sender_account_id=s.id AND r.active=TRUE
          AND r.scope_type=%s AND r.business_id IS NOT DISTINCT FROM %s) routed
        FROM outreach_sender_accounts s LEFT JOIN outreach_mail_connections c ON c.sender_account_id=s.id
        WHERE s.channel='email' AND s.status='connected' AND ((%s AND (s.scope_type='platform' OR s.business_id=%s)) OR (s.scope_type='business' AND s.business_id=%s)
          OR EXISTS(SELECT 1 FROM outreach_mail_routes r WHERE r.sender_account_id=s.id AND r.active=TRUE
            AND r.scope_type=%s AND r.business_id IS NOT DISTINCT FROM %s)) ORDER BY s.created_at''',
        (scope_key(scope,business),scope,business,admin,business,business,scope,business))
    sources=[dict(r) for r in cursor.fetchall()]
    for source in sources:
        source['id']=str(source['id'])
        source['native_applicable']=bool(source['routed'] or
            (source['scope_type']==scope and source.get('business_id')==business))
        if not source['native_applicable']:
            source['native_error']=None
            source['native_last_success']=None
        from services.outreach_mail_preview import latest
        source['preview']=latest(cursor,source['id'],scope,business,source.get('version'),actor_id) if source.get('version') else None
        source['can_sync']=can_write
        source['can_configure']=can_write and (admin or (source['scope_type']=='business' and source['business_id']==business))
        # A scoped viewer never sees another client's routes or counters.
        cursor.execute('''SELECT label_id,label_name,import_enabled FROM outreach_mail_routes WHERE sender_account_id=%s
            AND active=TRUE AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s''',(source['id'],scope,business))
        source['routes']=[dict(r) for r in cursor.fetchall()]
        cursor.execute('''SELECT COUNT(*) FILTER(WHERE status='unlinked') unlinked,
            COUNT(*) FILTER(WHERE status='active') threads FROM outreach_mail_threads
            WHERE sender_account_id=%s AND scope_type=%s AND business_id IS NOT DISTINCT FROM %s''',(source['id'],scope,business))
        source['counts']=dict(cursor.fetchone())
        if admin:
            cursor.execute("SELECT id,provider_thread_id,conflict_reason,updated_at FROM outreach_mail_threads WHERE sender_account_id=%s AND status='conflict' ORDER BY updated_at DESC LIMIT 50",(source['id'],))
            source['conflicts']=[{**dict(r),'updated_at':r['updated_at'].isoformat()} for r in cursor.fetchall()]
    return {'sources':sources,'can_configure':admin}


def process_sync_job(job):
    payload=job['payload_json'];conn=get_db_connection()
    try:
        cursor=conn.cursor();authorize_scope(cursor,job['user_id'],payload['scope_type'],payload.get('business_id'),write=True)
        cursor.execute('''SELECT 1 FROM outreach_mail_routes WHERE sender_account_id=%s AND scope_type=%s
            AND business_id IS NOT DISTINCT FROM %s AND active=TRUE''',
            (payload['sender_account_id'],payload['scope_type'],payload.get('business_id')))
        if not cursor.fetchone():raise PermissionError('Почтовая привязка отозвана')
    finally:conn.close()
    def guard():
        check=get_db_connection()
        try:
            cursor=check.cursor();authorize_scope(cursor,job['user_id'],payload['scope_type'],payload.get('business_id'),write=True)
            cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running'",(job['id'],job.get('lease_token')))
            if not cursor.fetchone():raise PermissionError('mail_sync_lease_lost')
        finally:check.close()
    return sync_connection(payload['sender_account_id'],payload['scope_type'],payload.get('business_id'),guard=guard)


def gmail_preflight(cursor, sender_id, scope, business, recipient=None, allow_conversation=False):
    if scope not in {'platform','business'} or (scope=='business' and not business):return None
    cursor.execute("SELECT to_regclass('outreach_mail_connections') present")
    if not dict(cursor.fetchone() or {}).get('present'):return None
    cursor.execute('''SELECT c.read_enabled,c.version,c.error_code,c.result_json->%s result
        FROM outreach_mail_connections c WHERE c.sender_account_id=%s AND EXISTS(SELECT 1 FROM outreach_mail_routes r
        WHERE r.sender_account_id=c.sender_account_id AND r.active=TRUE AND r.scope_type=%s
          AND r.business_id IS NOT DISTINCT FROM %s)''',(scope_key(scope,business),sender_id,scope,business))
    source=cursor.fetchone()
    if not source:return None
    result=source['result'] or {};checked=result.get('checked_at')
    if not source['read_enabled'] or source['error_code'] or not result.get('complete') or result.get('version')!=source['version'] or not checked:
        return 'gmail_reply_check_required'
    if (datetime.now(timezone.utc)-datetime.fromisoformat(checked)).total_seconds()>300:return 'gmail_reply_check_stale'
    if result.get('conflicts'):return 'gmail_route_conflict'
    cursor.execute('''SELECT 1 FROM outreach_mail_threads WHERE sender_account_id=%s AND status='conflict'
        AND ((scope_type=%s AND business_id IS NOT DISTINCT FROM %s) OR scope_type IS NULL) LIMIT 1''',
        (sender_id,scope,business))
    if cursor.fetchone():return 'gmail_route_conflict'
    if recipient:
        cursor.execute('''SELECT 1 FROM outreach_mail_threads t JOIN outreach_mail_messages m ON m.thread_id=t.id
            WHERE t.sender_account_id=%s AND t.scope_type=%s AND t.business_id IS NOT DISTINCT FROM %s
              AND t.status IN ('unlinked','active') AND m.is_human=TRUE AND LOWER(m.from_email)=LOWER(%s)
              AND (NOT %s OR m.classification IN ('unsubscribe','not_interested','complaint')) LIMIT 1''',
            (sender_id,scope,business,recipient,allow_conversation))
        if cursor.fetchone():return 'gmail_reply_needs_binding'
    return None




def list_threads(cursor, scope, business, workstream_id=None, limit=50, offset=0):
    gmail=_list_gmail_threads(cursor,scope,business,workstream_id,limit+offset,0)
    cursor.execute('''WITH replies AS (
        SELECT DISTINCT ON (e.workstream_id) e.*,COUNT(*) OVER(PARTITION BY e.workstream_id) message_count
        FROM outreach_inbound_events e JOIN lead_workstreams w ON w.id=e.workstream_id
        WHERE e.is_human=TRUE AND ((%s='business' AND w.client_business_id=%s)
          OR (%s='platform' AND w.workstream_type='localos_sales' AND w.client_business_id IS NULL))
          AND (%s IS NULL OR w.id::text=%s)
          AND NOT EXISTS(SELECT 1 FROM outreach_mail_threads t WHERE t.workstream_id=w.id
            AND t.history_complete=TRUE AND t.status IN ('active','conflict'))
        ORDER BY e.workstream_id,e.occurred_at DESC,e.id DESC)
        SELECT w.id workstream_id,w.lead_id,l.name lead_name,w.lifecycle_status,w.next_step,w.next_action_at,
            e.occurred_at last_inbound_at,e.occurred_at last_message_at,e.raw_payload_json,
            e.channel,e.message_count,COUNT(*) OVER() total,
            (SELECT MAX(q.sent_at) FROM outreachsendqueue q WHERE q.workstream_id=w.id AND q.delivery_status IN ('sent','delivered')) last_outbound_at
        FROM replies e JOIN lead_workstreams w ON w.id=e.workstream_id JOIN prospectingleads l ON l.id=w.lead_id
        ORDER BY e.occurred_at DESC,w.id LIMIT %s''',
        (scope,business,scope,workstream_id,workstream_id,limit+offset))
    legacy=[]
    for row in cursor.fetchall():
        item=dict(row);item.update(id='workstream:'+str(item['workstream_id']),subject='Ранее сохранённая история компании',status='active',history_complete=False,state='history_unknown',source='legacy')
        item.pop('raw_payload_json',None);legacy.append(item)
    total=int(gmail['total'])+(int(legacy[0]['total']) if legacy else 0)
    items=sorted(gmail['items']+legacy,key=lambda item:(item.get('last_message_at') or datetime.min.replace(tzinfo=timezone.utc),item['id']),reverse=True)
    return {'items':items[offset:offset+limit],'total':total}


def thread_detail(cursor, identifier, scope, business):
    if not identifier.startswith('workstream:'):
        return _gmail_thread_detail(cursor,identifier,scope,business)
    workstream_id=identifier.split(':',1)[1]
    cursor.execute('''SELECT w.id workstream_id,w.lead_id,l.name lead_name,w.status workstream_status,
        w.lifecycle_status,w.next_step,w.next_action_at FROM lead_workstreams w JOIN prospectingleads l ON l.id=w.lead_id
        WHERE w.id=%s AND ((%s='business' AND w.client_business_id=%s) OR
          (%s='platform' AND w.workstream_type='localos_sales' AND w.client_business_id IS NULL))''',
        (workstream_id,scope,business,scope))
    row=cursor.fetchone()
    if not row:raise PermissionError('История недоступна')
    item=dict(row);item.update(id=identifier,subject='Ранее сохранённая история компании',history_complete=False,state='history_unknown',status='active',source='legacy')
    cursor.execute('''SELECT e.id,e.occurred_at,e.classification,e.raw_payload_json,e.channel,s.sender_identity
        FROM outreach_inbound_events e LEFT JOIN outreach_sender_accounts s ON s.id=e.sender_account_id
        WHERE e.workstream_id=%s ORDER BY e.occurred_at,e.id''',(workstream_id,))
    messages=[]
    for row in cursor.fetchall():
        entry=dict(row);payload=entry['raw_payload_json'] or {};message_id=payload.get('message_id') or ''
        messages.append({'id':str(entry['id']),'direction':'inbound','occurred_at':entry['occurred_at'],
            'body_text':payload.get('raw_reply') or payload.get('body') or '', 'subject':payload.get('subject') or '',
            'classification':entry['classification'],'from_email':payload.get('from_email') or '',
            'original_url':('https://mail.google.com/mail/u/?authuser='+quote(entry.get('sender_identity') or '')+'#search/'+quote('rfc822msgid:'+message_id)) if message_id else None})
    cursor.execute('''SELECT id,created_at,occurred_at,body_text,direction FROM sales_room_messages
        WHERE room_id IN (SELECT id FROM sales_rooms WHERE workstream_id=%s)
          AND direction IN ('outgoing','outbound') ORDER BY COALESCE(occurred_at,created_at),id''',(workstream_id,))
    for row in cursor.fetchall():
        entry=dict(row);entry.update(direction='outbound',occurred_at=entry.get('occurred_at') or entry['created_at']);messages.append(entry)
    item['messages']=sorted(messages,key=lambda m:(m['occurred_at'],str(m['id'])))
    item['last_inbound_at']=max((m['occurred_at'] for m in messages if m['direction']=='inbound'),default=None)
    item['last_outbound_at']=max((m['occurred_at'] for m in messages if m['direction']=='outbound'),default=None)
    cursor.execute("""SELECT external_url,status,metadata_json->>'external_type' external_type,
        (metadata_json->>'provider_task_completed')='true' completed
        FROM outreach_external_task_bindings WHERE workstream_id=%s AND status='active'""",(workstream_id,))
    item['tasks']=[dict(r) for r in cursor.fetchall()]
    cursor.execute('''SELECT t.id,t.subject,t.channel,t.scheduled_at,t.status,t.preflight_reason,
        COALESCE(t.approved_text,t.generated_text) message_text,c.status campaign_status
        FROM outreach_campaign_touches t JOIN outreach_campaigns c ON c.id=t.campaign_id
        WHERE c.workstream_id=%s AND t.status IN ('approved','scheduled','queued','paused','awaiting_manual_send')
        ORDER BY t.scheduled_at NULLS LAST,t.id''',(workstream_id,))
    item['future_touches']=[dict(r) for r in cursor.fetchall()]
    return item


def native_projection_status(cursor, sender_id, rfc_id=None, workstream_id=None):
    """A label-managed mailbox has one importer; IMAP may only verify its receipt."""
    cursor.execute("SELECT to_regclass('outreach_mail_connections') present")
    if not dict(cursor.fetchone() or {}).get('present'):return None
    cursor.execute("""SELECT 1 FROM outreach_mail_connections c WHERE c.sender_account_id=%s
        AND EXISTS(SELECT 1 FROM outreach_mail_routes r
          WHERE r.sender_account_id=c.sender_account_id AND r.active=TRUE)""",(sender_id,))
    if not cursor.fetchone():return None
    if not rfc_id or not workstream_id:return 'pending'
    cursor.execute("""SELECT 1 FROM outreach_mail_messages m JOIN outreach_mail_threads t ON t.id=m.thread_id
        WHERE m.sender_account_id=%s AND LOWER(BTRIM(m.rfc_message_id))=%s
          AND t.status='active' AND t.history_complete=TRUE AND t.workstream_id=%s LIMIT 1""",
        (sender_id,str(rfc_id).strip().lower(),workstream_id))
    return 'duplicate' if cursor.fetchone() else 'pending'
