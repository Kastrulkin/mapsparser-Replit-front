"""Preserve owner-supplied copy/history during a free partner-file import.

No copy generation, approval, queue creation or provider calls. Source statements
remain source statements; they do not prove delivery or qualification.
"""
import hashlib
import uuid
from datetime import date, datetime, timezone
from urllib.parse import urlsplit

from psycopg2.extras import Json


def normalize_source_context(raw):
    if raw is None:
        return None
    if not isinstance(raw, dict):
        raise ValueError('invalid_outreach_import')
    source = str(raw.get('source_url') or '').strip()
    parsed = urlsplit(source)
    if parsed.scheme != 'https' or not parsed.netloc or parsed.username or parsed.password:
        raise ValueError('source_url_required')
    text = str(raw.get('message') or '')
    if len(text) > 10000:
        raise ValueError('source_message_too_long')
    from services.contact_intelligence_service import normalize_contact_value, normalize_manual_contact_value
    contacts = []
    for contact in raw.get('contacts') or []:
        kind = str(contact.get('type') or '')
        if kind not in {'email', 'telegram', 'vk', 'max', 'phone', 'website'}:
            raise ValueError('invalid_source_contact_type')
        value = (normalize_contact_value(kind, contact.get('value')) if kind == 'website'
                 else normalize_manual_contact_value(kind, contact.get('value')))
        if not value:
            raise ValueError('invalid_source_contact')
        contacts.append({'type': kind, 'value': value})
    history = raw.get('history')
    if history:
        if not isinstance(history, dict) or history.get('channel') not in {'email', 'vk', 'telegram', 'max', 'manual'}:
            raise ValueError('invalid_source_history')
        when = str(history.get('date') or '')
        if when:
            date.fromisoformat(when)
        history = {'date': when or None, 'channel': history['channel'],
                   'comment': str(history.get('comment') or '')[:2000],
                   'evidence_kind': 'source_reported'}
    return {'source_url': source, 'message': text, 'contacts': contacts,
            'history': history or None, 'note': str(raw.get('note') or '')[:3000]}


def apply_source_context(cursor, *, business_id, lead_id, user_id, context):
    """Called only inside the authorized import transaction, idempotent per source."""
    from services.contact_intelligence_service import upsert_contact_points
    cursor.execute('''SELECT id,search_payload_json,pipeline_status,last_contact_at
        FROM prospectingleads WHERE id=%s AND business_id=%s
        AND intent='partnership_outreach' FOR UPDATE''', (lead_id, business_id))
    lead = cursor.fetchone()
    if not lead:
        raise ValueError('import_lead_outside_business')
    cursor.execute('''SELECT id FROM lead_workstreams WHERE lead_id=%s
        AND client_business_id=%s AND workstream_type='client_partnership' LIMIT 1''',
        (lead_id, business_id))
    workstream = cursor.fetchone()
    if not workstream:
        raise ValueError('import_workstream_missing')
    ws = str(workstream['id'])
    payload = dict(lead.get('search_payload_json') or {})
    imports = dict(payload.get('owner_source_imports') or {})
    key = hashlib.sha256(context['source_url'].encode()).hexdigest()
    if key in imports:
        if imports[key] != context:
            raise ValueError('source_import_changed_review_required')
        return {'reused': True, 'draft_id': None}
    upsert_contact_points(cursor, lead_id, [{
        'contact_type': c['type'], 'value': c['value'], 'normalized_value': c['value'],
        'owner_type': 'company', 'source_url': context['source_url'],
        'source_type': 'manual', 'provider': 'owner_source_import',
        'confidence': 0.5, 'verification_status': 'found',
        'metadata': {'evidence_kind': 'source_reported', 'added_by': user_id},
    } for c in context['contacts']])
    imports[key] = context
    payload['owner_source_imports'] = imports
    cursor.execute('''UPDATE prospectingleads SET search_payload_json=%s,updated_at=NOW()
        WHERE id=%s AND business_id=%s''', (Json(payload), lead_id, business_id))
    history = context['history']
    # A source-reported previous contact must never become another first touch.
    if history and lead.get('pipeline_status') in {None, '', 'unprocessed', 'in_progress', 'qualified'} and not lead.get('last_contact_at'):
        cursor.execute('''UPDATE prospectingleads SET pipeline_status='contacted',
            last_contact_channel=%s,last_contact_comment=%s,
            last_contact_at=CASE WHEN %s IS NULL THEN last_contact_at ELSE %s::date END,
            updated_at=NOW() WHERE id=%s AND business_id=%s''',
            (history['channel'], 'По исходной таблице: '+history['comment'], history['date'], history['date'], lead_id, business_id))
        cursor.execute("UPDATE lead_workstreams SET status='contacted',updated_at=NOW() WHERE id=%s AND status IN ('unprocessed','in_progress','qualified')", (ws,))
    draft_id = None
    blocked = bool(history or lead.get('last_contact_at') or lead.get('pipeline_status') not in {None, '', 'unprocessed', 'in_progress', 'qualified'})
    if context['message'] and not blocked:
        contact = next((c for c in context['contacts'] if c['type'] in {'email','vk','telegram','max'}), None)
        if contact:
            draft_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f'owner-import:{business_id}:{lead_id}:{key}'))
            cursor.execute('''INSERT INTO outreachmessagedrafts
                (id,lead_id,workstream_id,channel,angle_type,tone,status,generated_text,edited_text,
                 learning_note_json,created_by,created_at,updated_at)
                VALUES (%s,%s,%s,%s,'partnership_first_note','source_original','generated',%s,%s,%s,%s,NOW(),NOW())
                ON CONFLICT (id) DO NOTHING''',
                (draft_id, lead_id, ws, contact['type'], context['message'], context['message'],
                 Json({'source_url':context['source_url'],'evidence_kind':'source_reported',
                       'source_original':True,'recipient':contact['value'],'manual_review_required':True,
                       'delivery_authorized':False,'quality_status':'needs_review'}), user_id))
    event_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f'owner-import-event:{business_id}:{lead_id}:{key}'))
    cursor.execute('''INSERT INTO lead_timeline_events
        (id,lead_id,workstream_id,event_type,actor_id,comment,payload_json,created_at)
        VALUES (%s,%s,%s,'owner_source_imported',%s,%s,%s,NOW()) ON CONFLICT (id) DO NOTHING''',
        (event_id,lead_id,ws,user_id,
         'Импорт исходного сообщения и истории. Отправка не выполнялась.', Json(context)))
    return {'reused':False,'draft_id':draft_id}


def record_delivery_checks(cursor, *, business_id, user_id, checks, actor_context):
    """Persist bounded read-only connector diagnostics, never approve a draft.

    A user entity is only an addressable type, not proof of business identity,
    consent or delivery. A channel is retained as source data but not a DM route.
    """
    from core.auth_helpers import verify_business_write_access
    from services.contact_intelligence_service import normalize_contact_value
    if not verify_business_write_access(cursor, business_id, actor_context)[0]:
        raise PermissionError('business_write_required')
    saved = 0
    for check in checks:
        reference = normalize_contact_value('telegram', check.get('url'))
        cursor.execute('''SELECT id FROM prospectingleads WHERE business_id=%s
            AND intent='partnership_outreach' AND LOWER(name)=LOWER(%s)
            AND jsonb_exists(search_payload_json,'owner_source_imports')''',
            (business_id, check['name']))
        matches = cursor.fetchall()
        if len(matches) != 1:
            raise ValueError('inspection_lead_ambiguous')
        lead_id = str(matches[0]['id'])
        cursor.execute('''SELECT id FROM lead_contact_points WHERE lead_id=%s
            AND contact_type='telegram' AND normalized_value=%s''', (lead_id, reference))
        if not cursor.fetchone():
            raise ValueError('inspection_contact_mismatch')
        report = {k: check.get(k) for k in ('status','entity_type','recipient_eligible','error_type','title')}
        report.update(source_url=reference, verification_scope='entity_type_only',
                      delivery_confirmed=False, business_identity_confirmed=False,
                      checked_at=datetime.now(timezone.utc).isoformat())
        usable_type = check.get('status') == 'ok' and check.get('entity_type') == 'user'
        # Do not upgrade known users to verified: human/business review is separate.
        cursor.execute('''UPDATE lead_contact_points SET metadata_json=COALESCE(metadata_json,'{}'::jsonb)
            || jsonb_build_object('telegram_recipient_check',%s::jsonb),
            verification_status=CASE WHEN %s THEN verification_status ELSE 'invalid' END,
            updated_at=NOW() WHERE lead_id=%s AND contact_type='telegram' AND normalized_value=%s''',
            (Json(report), usable_type, lead_id, reference))
        cursor.execute('''UPDATE outreachmessagedrafts SET learning_note_json=COALESCE(learning_note_json,'{}'::jsonb)
            || jsonb_build_object('recipient_check',%s::jsonb,'manual_review_required',TRUE), updated_at=NOW()
            WHERE lead_id=%s AND channel='telegram' AND learning_note_json->>'source_original'='true'
            AND status='generated' ''', (Json(report), lead_id))
        saved += 1
    # Owner chose VK manual only. This narrows delivery; it grants no sending right.
    cursor.execute('''UPDATE outreachmessagedrafts d SET
        learning_note_json=COALESCE(d.learning_note_json,'{}'::jsonb)
          || jsonb_build_object('manual_delivery_only',TRUE,'delivery_authorized',FALSE), updated_at=NOW()
        FROM prospectingleads l WHERE l.id=d.lead_id AND l.business_id=%s AND d.channel='vk'
        AND d.learning_note_json->>'source_original'='true' AND d.status='generated' ''', (business_id,))
    return {'checked': saved, 'approval_created': False, 'external_dispatch_performed': False}


def save_contact_research(cursor, *, business_id, user_id, lead_id, research, actor_context):
    """Attach sourced contacts to owner copy, with no generation or dispatch.

    Missing/ambiguous recipients remain visible drafts, never ready to approve.
    Replays are read-only; active/previous communications are not rewritten.
    """
    from core.auth_helpers import verify_business_write_access
    from services.contact_intelligence_service import upsert_contact_points
    if not verify_business_write_access(cursor, business_id, actor_context)[0]:
        raise PermissionError('business_write_required')
    state = research.get('state')
    if state not in {'review_ready', 'identity_review', 'contact_required', 'possibly_closed'}:
        raise ValueError('invalid_contact_research_state')
    contacts = []
    for item in research.get('contacts') or []:
        normalized = normalize_source_context({'source_url': item['source_url'], 'contacts': [item]})
        contacts.append({**normalized['contacts'][0], 'source_url': normalized['source_url']})
    selected = research.get('selected')
    if selected:
        selected = next((c for c in contacts if c['type'] == selected.get('type') and c['value'] == selected.get('value')), None)
        if not selected or selected['type'] not in {'email', 'vk', 'telegram', 'max'}:
            raise ValueError('research_recipient_not_sourced')
    if state == 'review_ready' and not selected:
        raise ValueError('research_recipient_required')
    sources = list(dict.fromkeys(research.get('sources') or []))
    for source in sources:
        normalize_source_context({'source_url': source})
    if not sources:
        raise ValueError('research_sources_required')
    report = {'state': state, 'contacts': contacts, 'selected': selected, 'sources': sources,
              'note': str(research.get('note') or '')[:3000],
              'recipient_check': research.get('recipient_check') or None,
              'researched_at': str(research.get('researched_at') or ''),
              'delivery_confirmed': False}
    if selected and selected['type'] == 'telegram' and state == 'review_ready':
        check = report['recipient_check'] or {}
        if not (check.get('status') == 'ok' and check.get('entity_type') == 'user'
                and check.get('recipient_eligible') is True and check.get('url') == selected['value']):
            raise ValueError('research_telegram_recipient_required')
    cursor.execute('''SELECT id,search_payload_json,pipeline_status,last_contact_at FROM prospectingleads
        WHERE id=%s AND business_id=%s AND intent='partnership_outreach' FOR UPDATE''', (lead_id,business_id))
    lead = cursor.fetchone()
    if not lead:
        raise ValueError('research_lead_outside_business')
    payload = dict(lead.get('search_payload_json') or {})
    contexts = list((payload.get('owner_source_imports') or {}).values())
    if not contexts:
        raise ValueError('research_owner_copy_missing')
    if any(c.get('history') for c in contexts) or lead.get('last_contact_at') or lead.get('pipeline_status') not in {None,'','unprocessed','in_progress','qualified'}:
        raise ValueError('research_previous_contact_requires_review')
    if payload.get('owner_contact_research') == report:
        return {'reused': True}
    cursor.execute('''SELECT id,channel,status,generated_text,edited_text,learning_note_json FROM outreachmessagedrafts
        WHERE lead_id=%s AND learning_note_json->>'source_original'='true'
        ORDER BY updated_at DESC,created_at DESC,id DESC LIMIT 1 FOR UPDATE''', (lead_id,))
    draft = cursor.fetchone()
    if draft and (draft['status'] != 'generated' or (draft.get('learning_note_json') or {}).get('campaign_id')):
        raise ValueError('research_draft_already_reviewed')
    cursor.execute('''SELECT COUNT(*) AS count FROM outreachsendqueue WHERE lead_id=%s''', (lead_id,))
    if cursor.fetchone()['count']:
        raise ValueError('research_lead_has_queue_history')
    origin = dict((draft or {}).get('learning_note_json') or {})
    context = next((c for c in contexts if c['source_url'] == origin.get('source_url') and c.get('message')), None)
    if context is None:
        messages = {c['message'] for c in contexts if c.get('message')}
        if len(messages) != 1:
            raise ValueError('research_original_copy_ambiguous')
        context = next(c for c in contexts if c.get('message'))
    text = (draft or {}).get('edited_text') or (draft or {}).get('generated_text') or context['message']
    cursor.execute('''SELECT id FROM lead_workstreams WHERE lead_id=%s AND client_business_id=%s
        AND workstream_type='client_partnership' LIMIT 1''', (lead_id,business_id))
    ws = cursor.fetchone()
    if not ws:
        raise ValueError('research_workstream_missing')
    upsert_contact_points(cursor,lead_id,[{'contact_type':c['type'],'value':c['value'],'normalized_value':c['value'],
        'owner_type':'company','source_url':c['source_url'],'source_type':'manual','provider':'public_contact_research',
        'confidence':0.8 if state=='review_ready' else 0.5,'verification_status':'found',
        'metadata':{'evidence_kind':'public_source','added_by':user_id,'observed_at':report['researched_at']}}
        for c in contacts])
    origin.update({'source_original':True,'source_url':context['source_url'],'recipient':selected['value'] if selected else None,
        'contact_research':report,'manual_review_required':True,'delivery_authorized':False,
        'quality_status':'needs_review','manual_delivery_only':not selected or selected['type']=='vk'})
    # The old channel check belongs to the old reference, never to its replacement.
    origin.pop('recipient_check',None)
    if report['recipient_check']:
        origin['recipient_check'] = report['recipient_check']
    channel = selected['type'] if selected else 'manual'
    draft_id = str(draft['id']) if draft else str(uuid.uuid5(uuid.NAMESPACE_URL,f'owner-contact-research:{business_id}:{lead_id}'))
    if draft:
        cursor.execute('''UPDATE outreachmessagedrafts SET channel=%s,learning_note_json=%s,updated_at=NOW()
            WHERE id=%s AND status='generated' ''',(channel,Json(origin),draft_id))
    else:
        cursor.execute('''INSERT INTO outreachmessagedrafts
            (id,lead_id,workstream_id,channel,angle_type,tone,status,generated_text,edited_text,
             learning_note_json,created_by,created_at,updated_at)
            VALUES (%s,%s,%s,%s,'partnership_first_note','source_original','generated',%s,%s,%s,%s,NOW(),NOW())''',
            (draft_id,lead_id,str(ws['id']),channel,text,text,Json(origin),user_id))
    payload['owner_contact_research'] = report
    cursor.execute('''UPDATE prospectingleads SET search_payload_json=%s,updated_at=NOW()
        WHERE id=%s AND business_id=%s''', (Json(payload),lead_id,business_id))
    event_id = str(uuid.uuid5(uuid.NAMESPACE_URL,'contact-research:'+draft_id+':'+hashlib.sha256(str(report).encode()).hexdigest()))
    cursor.execute('''INSERT INTO lead_timeline_events
        (id,lead_id,workstream_id,event_type,actor_id,comment,payload_json,created_at)
        VALUES (%s,%s,%s,'contact_research_saved',%s,%s,%s,NOW()) ON CONFLICT(id) DO NOTHING''',
        (event_id,lead_id,str(ws['id']),user_id,'Публичные контакты проверены; исходный текст сохранён. Без отправки.',Json(report)))
    return {'reused':False,'draft_id':draft_id,'state':state}
