"""Keep a setup's existing business and its public sources in Company Registry."""
from psycopg2.extras import Json

from services.company_registry_service import ensure_company_for_business, normalize_identity_url, normalize_phone, normalize_text, resolve_company_coordinates


def sync_setup_company(cursor, row, *, confirmed=False):
    business_id = row['business_id']
    # Serialize retries and saves for the same existing cabinet.
    cursor.execute('SELECT to_jsonb(b) AS data FROM businesses b WHERE id=%s FOR UPDATE', (business_id,))
    found = cursor.fetchone()
    if not found:
        raise ValueError('Компания не найдена.')
    business = dict(found['data'])
    cursor.execute('SELECT contact_phone,contact_email FROM businessprofiles WHERE business_id=%s', (business_id,))
    contacts = cursor.fetchone() or {}
    business['phone'] = contacts.get('contact_phone') or business.get('phone')
    business['email'] = contacts.get('contact_email') or business.get('email')
    sources = [item for item in row['data'].get('sources', {}).values() if not item.get('competitor')]
    attached_location_ids = set()
    if row['data'].get('network_import') and any(item.get('registry_location_id') for item in sources):
        cursor.execute('SELECT company_location_id FROM business_company_links WHERE business_id=%s', (business_id,))
        attached_location_ids = {str(link['company_location_id']) for link in cursor.fetchall()}

    def already_registered(item):
        return (item.get('capture_method') == 'registry'
                or item.get('registry_location_id') in attached_location_ids)

    # Do not silently duplicate a source already owned by another registry company.
    for item in sorted(sources, key=lambda source: source['url']):
        if already_registered(item):
            continue
        url = normalize_identity_url(item['url'])
        cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))', ('setup-company-source:' + url,))
        cursor.execute('''SELECT p.company_location_id FROM company_external_profiles p
            WHERE p.provider=%s AND p.canonical_url=%s AND p.status<>'archived' AND NOT EXISTS (
                SELECT 1 FROM business_company_links b WHERE b.business_id=%s
                AND b.company_location_id=p.company_location_id)''', (item['provider'], url, business_id))
        if cursor.fetchone():
            raise ValueError('Источник уже связан с компанией в общем реестре. Проверьте связь кабинета перед объединением.')
    identity = ensure_company_for_business(cursor.connection, business, source='initial_business_setup')
    for item in sources:
        if already_registered(item):
            # The verified profile already exists. Reading it never refreshes its collection date.
            continue
        url = normalize_identity_url(item['url'])
        owner_text = bool(item.get('manual_text'))
        ready = item.get('status') == 'ready' and not owner_text
        metadata = {'initial_setup': {'business_id': business_id, 'source_url': item['url'],
                                     'status': item.get('status'), 'origin': 'owner_text' if owner_text else 'public_source', 'checked_at': item.get('checked_at')}}
        location_id = identity['company_location_id']
        cursor.execute('''INSERT INTO company_external_profiles (
                company_location_id,provider,canonical_url,status,sync_status,last_collected_at,last_sync_error,metadata_json)
            VALUES (%s,%s,%s,'active',%s,%s,%s,%s)
            ON CONFLICT (provider,canonical_url) WHERE canonical_url IS NOT NULL AND status<>'archived'
            DO UPDATE SET sync_status=EXCLUDED.sync_status,
                last_collected_at=COALESCE(EXCLUDED.last_collected_at,company_external_profiles.last_collected_at),
                last_sync_error=EXCLUDED.last_sync_error,
                metadata_json=company_external_profiles.metadata_json || EXCLUDED.metadata_json,updated_at=NOW()''',
            (location_id, item['provider'], url, 'owner_provided' if owner_text else 'idle' if ready else 'unavailable',
             item.get('checked_at') if ready else None, None if ready or owner_text else item.get('note'), Json(metadata)))
    if confirmed:
        # An existing registry link returns early from ensure_company_for_business.
        # Copy newly confirmed source contacts explicitly, preserving their provenance.
        for item in sources:
            if item.get('status') != 'ready':
                continue
            for entry in item.get('profile', []):
                field = entry.get('field')
                if field not in ('contact_phone', 'contact_email'):
                    continue
                contact_type = field.removeprefix('contact_')
                normalize = normalize_phone if contact_type == 'phone' else normalize_text
                value = entry.get('text')
                normalized = normalize(value)
                if not normalized or normalized != normalize(contacts.get(field)):
                    continue
                cursor.execute('''INSERT INTO company_contact_points (
                    company_id,company_location_id,contact_type,value,normalized_value,
                    confidence,verification_status,source_url)
                    SELECT %s,%s,%s,%s,%s,1,'verified',%s WHERE NOT EXISTS (
                        SELECT 1 FROM company_contact_points WHERE company_id=%s
                        AND contact_type=%s AND normalized_value=%s AND invalidated_at IS NULL)''',
                    (identity['company_id'], identity['company_location_id'], contact_type, value,
                     normalized, entry.get('url') or item['url'], identity['company_id'], contact_type, normalized))
        latitude, longitude = resolve_company_coordinates(business)
        address, city = business.get('address'), business.get('city')
        cursor.execute('''UPDATE company_locations SET display_name=%s,
            latitude=CASE WHEN address IS DISTINCT FROM %s OR city IS DISTINCT FROM %s THEN %s ELSE COALESCE(%s,latitude) END,
            longitude=CASE WHEN address IS DISTINCT FROM %s OR city IS DISTINCT FROM %s THEN %s ELSE COALESCE(%s,longitude) END,
            address=%s,city=%s,updated_at=NOW() WHERE id=%s''',
            (business.get('name'), address, city, latitude, latitude, address, city, longitude, longitude, address, city, identity['company_location_id']))
        cursor.execute('''UPDATE companies SET canonical_name=%s,updated_at=NOW() WHERE id=%s
            AND (SELECT COUNT(*) FROM business_company_links WHERE company_id=%s)=1''',
            (business.get('name'), identity['company_id'], identity['company_id']))
    return identity
