"""Read public captures for an exact registry branch during company setup."""
from services import map_card_initial_audit
from services.company_registry_service import normalize_identity_url
from services.initial_setup_sources import source_url

MAP_PROVIDERS = {
    'yandex': ('yandex', 'yandex_maps', 'apify_yandex'),
    '2gis': ('2gis', 'apify_2gis'),
    'google': ('google', 'google_maps', 'apify_google'),
}


def card_id(provider, value):
    try:
        kind, detected_provider, url = source_url(value)
    except ValueError:
        return ''
    if kind != 'map' or detected_provider != provider:
        return ''
    public = map_card_initial_audit.public_url(provider, url)
    identifier = map_card_initial_audit.entity_key(provider, public) if public else ''
    return identifier if identifier != public else ''


def linked_profiles(cursor, business_id):
    cursor.execute("SELECT to_regclass('public.company_external_profiles') AS profiles")
    if not cursor.fetchone()['profiles']:
        return []
    cursor.execute('''SELECT DISTINCT p.id, p.provider, p.external_id, p.canonical_url, p.company_location_id,
                      location.company_id, location.latitude, location.longitude
        FROM business_company_links link
        JOIN company_locations location ON location.id=link.company_location_id AND location.company_id=link.company_id
        JOIN companies company ON company.id=location.company_id
        LEFT JOIN company_external_profiles p ON p.company_location_id=location.id
          AND p.status='active' AND p.provider=ANY(%s)
        WHERE link.business_id=%s AND company.status IN ('active', 'observed') AND location.status='active'
        ORDER BY p.canonical_url''',
        ([alias for aliases in MAP_PROVIDERS.values() for alias in aliases], business_id))
    return cursor.fetchall()


def _profile_card_id(profile, provider):
    if profile['provider'] not in MAP_PROVIDERS.get(provider, ()):
        return ''
    identifier = card_id(provider, profile['canonical_url'])
    external = str(profile['external_id'] or '').strip()
    return identifier if not external or external == identifier else ''


def source_urls(cursor, business_id):
    profiles = linked_profiles(cursor, business_id)
    if len({profile['company_location_id'] for profile in profiles}) != 1:
        return []
    urls = []
    for provider in MAP_PROVIDERS:
        matches = {}
        for profile in profiles:
            if identifier := _profile_card_id(profile, provider):
                matches.setdefault(identifier, profile['canonical_url'])
        if len(matches) == 1:
            urls.extend(matches.values())
    return urls


def _matching_profiles(cursor, business_id, item):
    provider = item['provider']
    identifier = card_id(provider, item['url'])
    if not identifier or item.get('competitor'):
        return '', []
    profiles = [profile for profile in linked_profiles(cursor, business_id)
                if _profile_card_id(profile, provider) == identifier]
    if len({profile['company_location_id'] for profile in profiles}) > 1:
        return '', []
    return identifier, profiles


def _public_profiles(cursor, item, identifier):
    if not identifier:
        return []
    provider = item['provider']
    cursor.execute('''SELECT p.id, p.provider, p.external_id, p.canonical_url, p.company_location_id,
                      location.company_id, location.latitude, location.longitude
        FROM company_external_profiles p
        JOIN company_locations location ON location.id=p.company_location_id AND location.status='active'
        JOIN companies company ON company.id=location.company_id AND company.status IN ('active','observed')
        WHERE p.status='active' AND p.provider=ANY(%s)
          AND (p.external_id=%s OR p.canonical_url=%s)
          AND EXISTS (SELECT 1 FROM company_observations observation
            WHERE observation.company_id=location.company_id AND observation.company_location_id=location.id
              AND observation.predicate='map_card_snapshot' AND observation.source_type=%s
              AND observation.invalidated_at IS NULL AND observation.status IN ('observed','confirmed')
              AND (observation.value_json->'normalized'->>'source_external_id'=%s
                   OR observation.source_url=p.canonical_url))
        ORDER BY p.canonical_url''',
        (list(MAP_PROVIDERS[provider]), identifier, normalize_identity_url(item['url']),
         'apify_' + provider, identifier))
    profiles = [profile for profile in cursor.fetchall() if _profile_card_id(profile, provider) == identifier]
    return profiles if len({profile['company_location_id'] for profile in profiles}) == 1 else []


def _public_capture(cursor, item, identifier, profiles, *, include_reviews):
    provider = item['provider']
    profile = profiles[0]
    # Only public map imports. Other observations can carry cabinet-only material.
    cursor.execute('''SELECT source_url, observed_at,
            (value_json->'normalized') - ARRAY['raw_payload_json', 'search_payload_json', 'reviews_json'] AS normalized,
            CASE WHEN %s THEN value_json->'raw'->'reviews' ELSE NULL END AS reviews
        FROM company_observations
        WHERE company_id=%s AND company_location_id=%s AND predicate='map_card_snapshot'
          AND source_type=%s AND invalidated_at IS NULL AND status IN ('observed','confirmed')
          AND (value_json->'normalized'->>'source_external_id'=%s OR source_url=ANY(%s))
        ORDER BY observed_at DESC LIMIT 16''',
        (include_reviews, profile['company_id'], profile['company_location_id'], 'apify_' + provider,
         identifier, list({record['canonical_url'] for record in profiles})))
    for record in cursor.fetchall():
        normalized = record.get('normalized') or {}
        if (card_id(provider, record['source_url']) == identifier
                and str(normalized.get('source_external_id') or identifier) == identifier
                and (not include_reviews or record['reviews'])):
            return {**normalized, 'created_at': record['observed_at']}, record['reviews']
    return {}, None


def snapshot(cursor, business_id, item):
    identifier, profiles = _matching_profiles(cursor, business_id, item)
    card, capture = {}, {}
    if profiles:
        profile = profiles[0]
        # Cabinet-only card rows are visible only through the cabinet's linked branch.
        cursor.execute('''SELECT url, title, address, phone, site, rating, reviews_count,
                          products, photos, hours, hours_full, created_at, updated_at
            FROM cards WHERE company_location_id=%s AND external_profile_id=ANY(%s::uuid[])
            ORDER BY created_at DESC LIMIT 16''',
            (profile['company_location_id'], [str(record['id']) for record in profiles]))
        card = next((dict(record) for record in cursor.fetchall()
                     if card_id(item['provider'], record['url']) == identifier), {})
        capture, _ = _public_capture(cursor, item, identifier, profiles, include_reviews=False)
    if not card and not capture:
        # Fresh cabinets can have only a placeholder location. The explicit public
        # card ID still addresses its dated capture without merging registry entries.
        profiles = _public_profiles(cursor, item, identifier)
        if profiles:
            capture, _ = _public_capture(cursor, item, identifier, profiles, include_reviews=False)
    if not profiles:
        return None
    profile = profiles[0]
    if not card and not capture.get('name'):
        return None
    # A dated card row preserves its own fields. Supplement fields it never collected.
    for field in ('name', 'description', 'city', 'website', 'address', 'phone', 'rating', 'reviews_count',
                  'services_json', 'photos_json', 'telegram_url', 'whatsapp_url', 'messenger_links'):
        if card.get(field) in (None, '', [], {}) and capture.get(field) is not None:
            card[field] = capture[field]
    if card.get('title'):
        card['name'] = card['title']
    if card.get('site'):
        card['website'] = card['site']
    for axis, geo in (('latitude', 'geo_lat'), ('longitude', 'geo_lon')):
        card[axis] = profile[axis] if profile[axis] is not None else capture.get(geo)
    card.setdefault('created_at', capture.get('created_at'))
    card['registry_capture'] = True
    return card


def reviews(cursor, business_id, item):
    identifier, profiles = _matching_profiles(cursor, business_id, item)
    _, rows = _public_capture(cursor, item, identifier, profiles, include_reviews=True) if profiles else ({}, None)
    if not rows:
        public_profiles = _public_profiles(cursor, item, identifier)
        if public_profiles and public_profiles != profiles:
            _, rows = _public_capture(cursor, item, identifier, public_profiles, include_reviews=True)
    return rows if isinstance(rows, list) else []
