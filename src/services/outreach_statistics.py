"""Read-only outreach facts, shared by client and LocalOS reports.

A send is a provider receipt, not a draft or a delivery guarantee. Conversion
uses the cohort of workstreams sent to in the selected period, never lead stage
counts from a different population. Unknown audience roles remain visible.
"""
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

ROLES = {'clients': 'Клиенты', 'suppliers': 'Поставщики', 'partners': 'Партнёры',
         'creators': 'Блогеры', 'mixed': 'Клиенты и поставщики', 'internal': 'Служебные проверки', 'unknown': 'Тип не указан'}


def audience_role(row):
    category = str(row.get('category') or '').lower()
    if row.get('workstream_type') == 'creator_collaboration':
        return 'creators'
    outcome = row.get('partnership_outcome_json') if isinstance(row.get('partnership_outcome_json'), dict) else {}
    source = row.get('raw_payload_json') if isinstance(row.get('raw_payload_json'), dict) else {}
    explicit = outcome.get('outreach_audience_role') or source.get('relationship_role')
    explicit = explicit if isinstance(explicit, str) else None
    aliases = {'buyer': 'clients', 'client': 'clients', 'existing_customer': 'clients',
               'supplier': 'suppliers', 'partner': 'partners', 'creator': 'creators'}
    if explicit in aliases:
        return aliases[explicit]
    if explicit in ROLES:
        return explicit
    relationship_roles = {value for value in outcome.get('relationship_roles', []) if isinstance(value, str)} if isinstance(outcome.get('relationship_roles'), list) else set()
    if relationship_roles & {'buyer', 'client', 'existing_customer'} and 'supplier' in relationship_roles:
        return 'mixed'
    if relationship_roles == {'supplier'}:
        return 'suppliers'
    if 'поставщик трансферов riderra' in category or row.get('supplier_project'):
        return 'suppliers'
    if row.get('buyer_campaign') or row.get('buyer_project') or any(word in category for word in
        ('travel agency', 'travel advisor', 'tour operator', 'transfer buyer', 'language school', 'language camp', 'prospective buyer')):
        return 'clients'
    if row.get('workstream_type') == 'client_partnership' and category:
        return 'partners'
    if any(word in category for word in ('банк', 'bank', 'fintech', 'финтех', 'e-commerce', 'payment', 'платёж',
                                        'платеж', 'business service partner', 'epos', 'erp', 'хостинг', 'микрофинанс')):
        return 'partners'
    if any(word in category for word in ('салон', 'магазин', 'стоматолог', 'клиник', 'ресторан', 'beauty', 'retail',
                                        'косметолог', 'эпиляц', 'депиляц', 'фитнес', 'парикмахер')):
        return 'clients'
    return 'unknown'


def _time(value):
    if not value:
        return None
    result = value if isinstance(value, datetime) else datetime.fromisoformat(str(value).replace('Z', '+00:00'))
    return result.replace(tzinfo=timezone.utc) if result.tzinfo is None else result


def _key(row):
    # Do not merge mailboxes or workstreams even when RFC ids happen to collide.
    identifier = str(row.get('rfc_message_id') or row.get('provider_message_id') or row.get('id') or '').strip().strip('<>').lower()
    return (str(row.get('workstream_id')), row.get('channel') or 'email', str(row.get('sender_account_id') or ''), identifier)


def manual_send_confirmation(message):
    evidence = message.get('manual_confirmation')
    if not isinstance(evidence, dict) or message.get('delivery_status') not in {'sent', 'delivered'}:
        return None
    if (evidence.get('status') != 'confirmed' or evidence.get('evidence_kind') != 'user_confirmed'
        or evidence.get('queue_id') != str(message.get('id'))
        or evidence.get('workstream_id') != str(message.get('workstream_id'))
        or evidence.get('channel') != message.get('channel') or not evidence.get('source_ref')):
        return None
    try:
        at = datetime.strptime(evidence['reported_date'], '%Y-%m-%d').replace(tzinfo=ZoneInfo('Europe/Moscow'))
    except (KeyError, TypeError, ValueError):
        return None
    return at


def aggregate(workstreams, mail, queue, events, *, days=30, role='all', now=None):
    now = now or datetime.now(timezone.utc)
    start = now - timedelta(days=days) if days else None
    contexts = {str(w['id']): {**w, 'role': audience_role(w)} for w in workstreams}
    contexts = {key: value for key, value in contexts.items() if role == 'all' or value['role'] == role}
    def in_period(value):
        return value is not None and value <= now and (start is None or value >= start)
    # Gmail is canonical for imported messages; queue receipts enrich their origin.
    outbound = {}
    inbound = {}
    aliases = {}
    mailboxless_aliases = defaultdict(set)
    def resolve_key(row):
        key = _key(row)
        if key in aliases:
            return aliases[key]
        # Legacy receipts/events can lack a mailbox. Only an exact, unique
        # message match in this workstream AND channel may recover it.
        if not row.get('sender_account_id'):
            matches = mailboxless_aliases.get((key[0], key[1], key[3]), set())
            if len(matches) == 1:
                return next(iter(matches))
        return key
    for message in mail:
        ws = str(message.get('workstream_id'))
        if ws not in contexts:
            continue
        key = _key(message)
        for identifier in (message.get('provider_message_id'), message.get('rfc_message_id')):
            if identifier:
                normalized = str(identifier).strip('<>').lower()
                aliases[(ws, 'email', str(message.get('sender_account_id') or ''), normalized)] = key
                mailboxless_aliases[(ws, 'email', normalized)].add(key)
        item = {**message, 'at': _time(message.get('occurred_at')), 'channel': 'email', 'origin': 'gmail'}
        (outbound if message['direction'] == 'outbound' else inbound)[key] = item
    unverified = 0
    queue_counts = Counter()
    for message in queue:
        ws = str(message.get('workstream_id'))
        if ws not in contexts:
            continue
        status = message.get('delivery_status') or 'unknown'
        queue_counts[status] += 1
        provider_receipt = bool(message.get('provider_message_id') and message.get('sent_at'))
        manual_at = manual_send_confirmation(message)
        if not provider_receipt and not manual_at:
            if status in {'sent', 'delivered'}:
                unverified += 1
            continue
        key = resolve_key(message)
        origin = 'manual' if manual_at or message.get('provider_name') in {'manual', 'manual_user'} else 'localos'
        if key in outbound:
            outbound[key]['origin'] = origin
        else:
            outbound[key] = {**message, 'at': _time(message['sent_at']) if provider_receipt else manual_at, 'origin': origin}
    for event in events:
        ws = str(event.get('workstream_id'))
        if ws not in contexts:
            continue
        key = resolve_key(event)
        if key not in inbound:
            inbound[key] = {**event, 'at': _time(event.get('occurred_at'))}
    sent = [m for m in outbound.values() if in_period(m['at'])]
    replies = [m for m in inbound.values() if in_period(m['at'])]
    cohort = {}
    for message in sent:
        ws = str(message['workstream_id'])
        cohort[ws] = min(cohort.get(ws, message['at']), message['at'])
    company_cohort = {ws for ws in cohort if contexts[ws]['role'] != 'internal'}
    replied = {str(m['workstream_id']) for m in inbound.values()
               if m.get('is_human') and m.get('at') and m['at'] <= now
               and str(m['workstream_id']) in company_cohort and m['at'] >= cohort[str(m['workstream_id'])]}
    converted = {ws for ws in company_cohort if contexts[ws].get('lifecycle_status') == 'converted'}
    confirmed = {ws for ws in company_cohort if (contexts[ws].get('agreement_json') or {}).get('relationship_status') == 'confirmed'
                 or (contexts[ws].get('agreement_json') or {}).get('status') == 'confirmed'}
    def rate(count, total):
        return round(100 * count / total, 2) if total else None
    def metrics(members):
        companies = members & company_cohort
        deals = len(converted & members)
        agreements = len(confirmed & members)
        answers = len(replied & members)
        return {'sent': sum(str(m['workstream_id']) in members for m in sent),
                'contacted': len(companies), 'replied': answers, 'reply_rate': rate(answers, len(companies)),
                'converted': deals, 'conversion_rate': rate(deals, len(companies)),
                'confirmed': agreements, 'confirmed_rate': rate(agreements, len(companies))}
    breakdown = []
    for key, label in ROLES.items():
        members = {ws for ws in cohort if contexts[ws]['role'] == key}
        breakdown.append({'key': key, 'label': label, **metrics(members)})
    scopes = {}
    for ws, context in contexts.items():
        key = context.get('business_id') or 'platform'
        if key not in scopes:
            scopes[key] = {'business_id': context.get('business_id'),
                          'label': context.get('business_name') or ('LocalOS' if key == 'platform' else str(key)),
                          'address': context.get('business_address'), 'members': set(), 'connected': False}
        scopes[key]['connected'] = scopes[key]['connected'] or context.get('mail_connected', False)
        if ws in cohort:
            scopes[key]['members'].add(ws)
    by_scope = [{'business_id': group['business_id'], 'label': group['label'], 'address': group['address'],
                 **metrics(group['members'])} for group in scopes.values() if group['members'] or group['connected']]
    daily = defaultdict(lambda: Counter(sent=0, human_replies=0))
    for message in sent:
        daily[message['at'].astimezone(ZoneInfo('Europe/Moscow')).date().isoformat()]['sent'] += 1
    for message in replies:
        if message.get('is_human'):
            daily[message['at'].astimezone(ZoneInfo('Europe/Moscow')).date().isoformat()]['human_replies'] += 1
    return {'days': days, 'role': role, 'generated_at': now.isoformat(), 'summary': {
        'sent': len(sent), 'contacted': len(company_cohort), 'human_replies': sum(bool(m.get('is_human')) for m in replies),
        'replied': len(replied), 'reply_rate': rate(len(replied), len(company_cohort)),
        'converted': len(converted), 'conversion_rate': rate(len(converted), len(company_cohort)), 'confirmed': len(confirmed),
        'technical_replies': sum(not m.get('is_human') for m in replies), 'unverified_sends': unverified},
        'by_role': breakdown, 'by_scope': sorted(by_scope, key=lambda item: (-item['sent'], item['label'])),
        'by_channel': dict(Counter(m.get('channel') or 'unknown' for m in sent)),
        'by_origin': dict(Counter(m['origin'] for m in sent)),
        'reply_types': dict(Counter(m.get('classification') or 'unknown' for m in replies)),
        'queue': dict(queue_counts), 'daily': [{'date': date, **daily[date]} for date in sorted(daily)]}


def overview(cursor, kind, business, *, days=30, role='all', all_scopes=False):
    if days not in (0, 7, 30, 90, 365) or role not in {'all', *ROLES}:
        raise ValueError('invalid_statistics_filter')
    condition = "w.workstream_type IN ('localos_sales','client_partnership','creator_collaboration')" if all_scopes else (
        "w.workstream_type IN ('localos_sales','creator_collaboration') AND w.client_business_id IS NULL" if kind == 'platform' else
        "w.workstream_type IN ('client_partnership','creator_collaboration') AND w.client_business_id=%s")
    params = () if all_scopes or kind == 'platform' else (business,)
    cursor.execute("""SELECT w.id,w.lifecycle_status,w.workstream_type,w.agreement_json,l.category,
        w.partnership_outcome_json,l.raw_payload_json,w.client_business_id business_id,
        b.name business_name,b.address business_address,
        EXISTS(SELECT 1 FROM outreach_mail_routes r WHERE r.active=TRUE AND r.import_enabled=TRUE
          AND r.business_id IS NOT DISTINCT FROM w.client_business_id) mail_connected,
        EXISTS(SELECT 1 FROM outreach_external_task_bindings b WHERE b.workstream_id=w.id
          AND b.metadata_json->>'projection_project_id'='27e764b8-c907-4af6-bb09-0ce6e9dee535') supplier_project,
        EXISTS(SELECT 1 FROM outreach_external_task_bindings b WHERE b.workstream_id=w.id
          AND b.metadata_json->>'projection_project_id'='66682c70-6e81-4878-b693-a10dc2b099cc') buyer_project,
        EXISTS(SELECT 1 FROM outreach_campaigns c WHERE c.workstream_id=w.id
          AND c.policy_json->>'template_key'='riderra_buyer_first_email') buyer_campaign
        FROM lead_workstreams w JOIN prospectingleads l ON l.id=w.lead_id
        LEFT JOIN businesses b ON b.id=w.client_business_id WHERE """ + condition, params)
    workstreams = [dict(row) for row in cursor.fetchall()]
    identifiers = [str(w['id']) for w in workstreams]
    cursor.execute("""SELECT m.id,t.workstream_id,m.sender_account_id,m.provider_message_id,m.rfc_message_id,
        m.direction,m.occurred_at,m.classification,m.is_human FROM outreach_mail_messages m
        JOIN outreach_mail_threads t ON t.id=m.thread_id
        WHERE t.status='active' AND t.workstream_id::text=ANY(%s::text[])""", (identifiers,))
    mail = [dict(row) for row in cursor.fetchall()]
    cursor.execute("""SELECT q.id,q.workstream_id,q.sender_account_id,q.provider_message_id,q.channel,
        q.delivery_status,q.sent_at,q.provider_name,
        w.partnership_outcome_json->'outreach_send_reviews'->q.id manual_confirmation
        FROM outreachsendqueue q JOIN lead_workstreams w ON w.id=q.workstream_id
        WHERE q.workstream_id::text=ANY(%s::text[])""", (identifiers,))
    queue = [dict(row) for row in cursor.fetchall()]
    cursor.execute("""SELECT id,workstream_id,sender_account_id,channel,provider_event_id,
        raw_payload_json->>'message_id' rfc_message_id,classification,is_human,occurred_at
        FROM outreach_inbound_events WHERE workstream_id::text=ANY(%s::text[])""", (identifiers,))
    events = []
    for row in cursor.fetchall():
        event = dict(row)
        provider = str(event.get('provider_event_id') or '')
        if provider.startswith('gmail:'):
            event['provider_message_id'] = provider.rsplit(':', 1)[-1]
        events.append(event)
    result = aggregate(workstreams, mail, queue, events, days=days, role=role)
    if not all_scopes:
        result.pop('by_scope', None)
    route_where = 'TRUE' if all_scopes else 'r.scope_type=%s AND r.business_id IS NOT DISTINCT FROM %s'
    route_params = () if all_scopes else (kind, business)
    cursor.execute("""SELECT DISTINCT c.sender_account_id,c.last_success_at,c.error_code,
        COALESCE((c.result_json->(r.scope_type||':'||COALESCE(r.business_id::text,''))->>'complete')::boolean,FALSE) complete,c.read_enabled,
        c.result_json->(r.scope_type||':'||COALESCE(r.business_id::text,''))->>'checked_at' scope_checked_at FROM outreach_mail_connections c
        JOIN outreach_mail_routes r ON r.sender_account_id=c.sender_account_id
        WHERE r.active=TRUE AND r.import_enabled=TRUE AND """ + route_where, route_params)
    sources = {}
    for row in cursor.fetchall():
        key = str(row['sender_account_id'])
        checked = row['scope_checked_at']
        if key not in sources:
            sources[key] = {**dict(row), 'last_success_at': checked}
        else:
            source = sources[key]
            source['complete'] = source['complete'] and row['complete']
            source['last_success_at'] = min(source['last_success_at'], checked) if source['last_success_at'] and checked else None
    result['sync'] = list(sources.values())
    result['scope'] = 'all' if all_scopes else kind
    return result
