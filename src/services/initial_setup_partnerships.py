"""Reviewable proposals in the existing partnership CRM. Never selects a send channel."""
import re

from psycopg2.extras import Json


def offer(profile, partner, service):
    name = profile['name']
    target = partner['name']
    direction = service or profile.get('business_type') or name
    activity = partner.get('category') or target
    return {'partner_company_id': str(partner['id']), 'partner': target,
            'partner_location_id': partner.get('location_id'), 'distance_m':partner.get('distance_m'),
            'partner_source': partner.get('url'), 'partner_address': partner.get('address'),
            'client_service': direction, 'partner_service': activity,
            'idea': f'Совместная памятка для клиентов {name} и {target}: {direction} и {activity}',
            'pilot': 'Выбрать по одному вопросу клиентов каждого бизнеса. Подготовить общую памятку и разместить её после согласования обеими сторонами.',
            'client_benefit': f'Обращения по направлению «{direction}» из аудитории {target}.',
            'partner_benefit': f'Знакомство клиентов {name} с предложением {target}.',
            'metric': 'Переходы по отдельной ссылке и обращения от партнёра за месяц',
            'status': 'draft', 'publication_authorized': False}


def qualified_offers(cursor, row, profile):
    from services.initial_setup_opportunities import categories, DEFAULT_CATEGORIES
    candidates = row['data'].get('partnership_proposals') or []
    if candidates:
        return [dict(p) for p in candidates if p.get('partner_company_id') and p.get('idea')
                and p.get('partner_source') and not p.get('needs_check')]
    suitable = categories(row['data'].get('activity_type') or str(profile.get('business_type') or ''))
    services = row['data'].get('services') or []
    service = next((s.get('original') for s in services if s.get('original') and not s.get('editorial_hold')), '')
    nearby = row['data'].get('opportunities') or {}
    if nearby.get('status') == 'ready' and nearby.get('suggested_categories') != list(DEFAULT_CATEGORIES):
        matches = [offer(profile, p, service) for p in nearby.get('partners') or []
                   if p.get('url') and p.get('location_id') and p.get('id') and p.get('name')
                   and p.get('distance_m') is not None and 0 <= p['distance_m'] <= 2000]
        if matches:
            return matches[:3]
    if row['data'].get('network_import') or profile.get('network_id') or nearby.get('has_location'):
        return []
    if suitable == DEFAULT_CATEGORIES:
        return []  # Unknown activity is not a reason to recommend arbitrary event agencies.
    cursor.execute('''SELECT DISTINCT c.id,l.id::text location_id,c.canonical_name AS name,c.primary_category AS category,l.address,
        (SELECT p.canonical_url FROM company_external_profiles p WHERE p.company_location_id=l.id
         AND p.status<>'archived' ORDER BY p.last_collected_at DESC NULLS LAST LIMIT 1) AS url
        FROM companies c JOIN company_locations l ON l.company_id=c.id
        WHERE c.status IN ('active','observed') AND l.status='active'
          AND LOWER(REPLACE(l.city,'ё','е'))=LOWER(REPLACE(%s,'ё','е'))
          AND c.primary_category ILIKE ANY(%s)
          AND NOT EXISTS (SELECT 1 FROM business_company_links b JOIN businesses own ON own.id=b.business_id
              WHERE b.company_id=c.id AND (own.id=%s OR own.network_id=%s))
        ORDER BY c.id,location_id LIMIT 15''', (profile.get('city') or '', ['%' + s + '%' for s in suitable],
                                    row['business_id'], row['business_id']))
    return [offer(profile, p, service) for p in cursor.fetchall()
            if p.get('url') and p['name'].strip().casefold() != profile['name'].strip().casefold()][:3]


def _same_address(source, target):
    from services.company_registry_service import normalize_text
    return (bool(source.get('address')) and normalize_text(source.get('address')) == normalize_text(target.get('address'))
            and bool(source.get('city')) and normalize_text(source.get('city')) == normalize_text(target.get('city')))


def _copy_registry_coordinates(cursor, lead_id, proposal):
    """Reuse a known point only for the exact same address; never merge companies."""
    location = proposal.get('partner_location_id')
    if not location:
        return
    cursor.execute('SELECT id,address,city,latitude,longitude FROM company_locations WHERE id=%s AND company_id=%s',
                   (location, proposal['partner_company_id']))
    source = cursor.fetchone()
    cursor.execute('''SELECT p.id,p.address,p.city,p.latitude,p.longitude FROM company_locations p
        JOIN prospectingleads l ON l.company_location_id=p.id WHERE l.id=%s''', (lead_id,))
    target = cursor.fetchone()
    if (not source or not target or target.get('latitude') is not None or target.get('longitude') is not None
            or source.get('latitude') is None or source.get('longitude') is None or not _same_address(source, target)):
        return
    from services.company_registry_service import _sync_location_coordinates
    _sync_location_coordinates(cursor, location_id=str(target['id']), latitude=source['latitude'],
        longitude=source['longitude'], source='initial_setup_registry_address')
    cursor.execute("UPDATE company_locations SET metadata_json=COALESCE(metadata_json,'{}'::jsonb)||%s WHERE id=%s",
                   (Json({'coordinate_source_location_id': str(source['id'])}), str(target['id'])))


def prepare(cursor, row, profile, actor):
    from subscription_manager import get_capability_access
    from services.business_permissions import require_permission
    from services.prospecting_research_service import _insert_lead
    from services.lead_workstream_service import create_workstream
    require_permission(cursor, row['business_id'], actor, 'business.settings.write')
    access = get_capability_access(row['business_id'], 'partnerships', bool(actor.get('is_superadmin')))
    if not access.get('allowed'):
        return {'status': 'blocked', 'reason': 'partnership_access_required'}
    proposals = qualified_offers(cursor, row, profile)
    ready = []
    for p in proposals:
        company_id = p['partner_company_id']
        cursor.execute('''SELECT c.id,c.canonical_name,l.address,l.city,c.primary_category
            FROM companies c JOIN LATERAL (SELECT id,address,city FROM company_locations
                WHERE company_id=c.id AND status='active' AND (%s::text IS NULL OR id::text=%s)
                ORDER BY is_primary DESC,id LIMIT 1) l ON TRUE
            WHERE c.id=%s AND c.status IN ('active','observed') AND NOT EXISTS (
                SELECT 1 FROM business_company_links b JOIN businesses own ON own.id=b.business_id
                WHERE b.company_id=c.id AND (own.id=%s OR own.network_id=%s))''',
                       (p.get('partner_location_id'),p.get('partner_location_id'),company_id,
                        row['business_id'], profile.get('network_id') or row['business_id']))
        company = cursor.fetchone()
        if not company or company['canonical_name'].strip().casefold() == profile['name'].strip().casefold():
            continue
        source = p['partner_source']
        location_id = p.get('partner_location_id')
        if location_id:
            cursor.execute('''SELECT 1 FROM company_external_profiles WHERE company_location_id=%s
                AND status='active' AND canonical_url=%s''', (location_id,source))
            if not cursor.fetchone():
                continue
        external_id = 'initial-setup-partner:' + str(company_id)
        cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))',
                       (f"setup-partner:{row['business_id']}:{company_id}",))
        cursor.execute('''SELECT id,company_location_id FROM prospectingleads WHERE business_id=%s AND
            (source_external_id=%s OR source_url=%s) ORDER BY created_at,id LIMIT 1''',
                       (row['business_id'], external_id, source))
        existing = cursor.fetchone()
        if existing:
            if location_id and existing.get('company_location_id') and str(existing['company_location_id']) != str(location_id):
                continue
            lead_id = str(existing['id'])
        else:
            candidate = {'name': company['canonical_name'], 'address': company.get('address') or '',
                         'city': company.get('city') or '', 'category': company.get('primary_category') or '',
                         'source_url': source, 'external_id': external_id, 'google_id': '', 'phone': '', 'website': '',
                         'email': '', 'telegram_url': '', 'whatsapp_url': '',
                         'sources': [{'url': source, 'kind': 'initial_setup', 'company_id': str(company_id)}]}
            lead_id = _insert_lead(cursor, candidate, 'client_partnership', row['business_id'])
        _copy_registry_coordinates(cursor, lead_id, p)
        workstream = create_workstream(cursor.connection, lead_id=lead_id, workstream_type='client_partnership',
                                      client_business_id=row['business_id'], actor_id=actor['user_id'])
        text = (f"Здравствуйте! Предлагаем {company['canonical_name']} совместный проект с {profile['name']}.\n\n"
                + p['idea'] + '.\n\n' + p.get('pilot', '') + '\n\nОбсудим такой формат?')
        draft = {'status': 'draft', 'text': text, 'body': text, 'first_touch_text': text,
                 'source': 'initial_setup', 'proposal': p, 'external_send_authorized': False,
                 'workstream_id': str(workstream['id'])}
        # Existing editor-owned artifacts always win. A rerun must not overwrite them.
        cursor.execute('''INSERT INTO partnershipleadartifacts(lead_id,match_json,offer_draft_json)
            VALUES(%s,%s,%s) ON CONFLICT(lead_id) DO UPDATE SET
            offer_draft_json=COALESCE(partnershipleadartifacts.offer_draft_json,EXCLUDED.offer_draft_json),
            match_json=COALESCE(partnershipleadartifacts.match_json,EXCLUDED.match_json)''',
                       (lead_id, Json({'proposal': p, 'status': 'needs_review'}), Json(draft)))
        cursor.execute('SELECT offer_draft_json FROM partnershipleadartifacts WHERE lead_id=%s', (lead_id,))
        saved = (cursor.fetchone() or {}).get('offer_draft_json') or {}
        if not any(saved.get(k) for k in ('text', 'body', 'first_touch_text', 'approved_text')):
            continue
        ready.append({'lead_id': lead_id, 'workstream_id': str(workstream['id']), 'partner': company['canonical_name']})
    return {'status': 'ready' if ready else 'needs_attention', 'proposals': ready, 'count': len(ready),
            'reason': None if ready else 'no_qualified_partner_proposals'}
