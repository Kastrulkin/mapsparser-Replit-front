"""Resolve a confirmed business address for the nearby-partner search."""
import math
import os
from pathlib import Path
import re
import time

import requests

from services.company_geocoding_service import NominatimGeocoder, NOMINATIM_ENDPOINT
from services.company_registry_service import resolve_company_coordinates

HOUSE = re.compile(
    r'(?:,|\s)+(?:д(?:ом)?\.?\s*)?(\d+[a-zа-я]?(?:[-/]\d+[a-zа-я]?)?'
    r'(?:[,\s]*(?:корп(?:ус)?|стр(?:оение)?|лит(?:ера)?|[кс])\.?\s*[0-9a-zа-я]+){0,2})$'
)
STREET_ABBREVIATIONS = (
    (r'\bул\.?\b', 'улица'),
    (r'\bпросп\.?\b|\bпр-т\b|\bпр\.', 'проспект'),
    (r'\bпер\.?\b', 'переулок'),
    (r'\bнаб\.?\b', 'набережная'),
    (r'\bбул\.?\b|\bб-р\b', 'бульвар'),
)
STREET_TYPES = {'улица', 'проспект', 'переулок', 'набережная', 'бульвар', 'шоссе', 'площадь', 'проезд'}
LOCALITY_FIELDS = ('city', 'town', 'village', 'municipality', 'borough', 'county')
GEOCODING_LOCK = 'initial-setup-public-address-lookup'


def _fold(value):
    return ' '.join(re.findall(r'[^\W_]+', str(value or '').casefold().replace('ё', 'е')))


def _house(value):
    value = str(value).strip().casefold()
    for pattern, replacement in ((r'корп(?:ус)?\.?', 'к'), (r'стр(?:оение)?\.?', 'с'), (r'лит(?:ера)?\.?', 'л')):
        value = re.sub(pattern, replacement, value)
    return re.sub(r'\s+', '', value)


def _street(value):
    for pattern, replacement in STREET_ABBREVIATIONS:
        value = re.sub(pattern, replacement, value)
    words = _fold(value).split()
    if words and words[0] in STREET_TYPES:
        return ' '.join(words[1:]), words[0]
    if words and words[-1] in STREET_TYPES:
        return ' '.join(words[:-1]), words[-1]
    return ' '.join(words), ''


def address_parts(city, address):
    city_key = _fold(city)
    address = str(address or '').strip().casefold().replace('ё', 'е')
    if not city_key or not address or len(address) > 250:
        return None
    parts = [piece.strip() for piece in address.split(',')]
    locality = {city_key, 'г ' + city_key, 'город ' + city_key, 'россия', 'russia'}
    parts = [piece for piece in parts if _fold(piece) not in locality and not re.fullmatch(r'\d{6}', piece)]
    address = ', '.join(parts)
    number = HOUSE.search(address)
    if not number:
        return None
    street = address[:number.start()].strip(' ,')
    if ',' in street or not re.search(r'[^\W\d_]', street):
        return None
    name, kind = _street(street)
    if not name or len(name) > 100:
        return None
    return city_key, name, kind, _house(number[1])


def _matches(expected, actual):
    return bool(actual and expected[:2] == actual[:2] and expected[3] == actual[3]
                and (not expected[2] or not actual[2] or expected[2] == actual[2]))


def _unique_point(candidates):
    if not candidates:
        return None
    first = candidates[0]
    if all(math.hypot((first[0] - lat) * 111,
                      (first[1] - lon) * 111 * math.cos(math.radians(first[0]))) <= .15
           for lat, lon, *_ in candidates):
        return first
    return None


def _registry_point(cursor, profile, expected):
    cursor.execute("""SELECT address, latitude, longitude,
        metadata_json->'initial_setup_address_point'->>'source' AS coordinate_source
        FROM company_locations
        WHERE status='active' AND LOWER(BTRIM(city))=LOWER(BTRIM(%s))
          AND latitude IS NOT NULL AND longitude IS NOT NULL AND address ILIKE %s
        ORDER BY updated_at DESC LIMIT 100""",
        (profile['city'], '%' + expected[1] + '%'))
    candidates = []
    for row in cursor.fetchall():
        if _matches(expected, address_parts(profile['city'], row['address'])):
            lat, lon = resolve_company_coordinates(dict(row))
            if lat is not None:
                candidates.append((lat, lon, 'openstreetmap' if row.get('coordinate_source') == 'openstreetmap' else 'registry'))
    return _unique_point(candidates)


def _address_in_public_document(expected, document):
    # A visible contact line can prove a building even when the source has no
    # structured address and model extraction is unavailable.
    city, street, kind, house = expected
    if not re.fullmatch(r'\d+[a-zа-я]?', house):
        return False
    street = re.escape(street)
    kinds = {
        'улица': 'улица|ул', 'проспект': 'проспект|просп|пр|пр т',
        'переулок': 'переулок|пер', 'набережная': 'набережная|наб',
        'бульвар': 'бульвар|бул|б р',
    }
    street_type = kinds.get(kind, re.escape(kind))
    if street_type:
        street_pattern = rf'(?:(?:{street_type}) {street}|{street} (?:{street_type}))'
    else:
        street_pattern = street
    building = rf'{street_pattern} (?:д(?:ом)? )?{re.escape(house)}\b(?! (?:корп\w*|стр\w*|лит\w*|[кс] ?\d|\d))'
    return bool(re.search(rf'\b{re.escape(city)}\b .{{0,29}}\b{building}', _fold(document)))


def _published_address(sources, city, expected):
    for source in sources:
        if source.get('status') != 'ready' or source.get('competitor') or source.get('manual_text'):
            continue
        if any(_matches(expected, address_parts(city, field.get('text')))
               for field in source.get('profile', []) if field.get('field') == 'address'):
            return True
        if any(_address_in_public_document(expected, document.get('text', ''))
               for document in source.get('evidence', [])):
            return True
    return False


def matching_osm_point(expected, results):
    candidates = []
    for result in results:
        if not isinstance(result, dict) or not isinstance(result.get('address'), dict):
            continue
        details = result['address']
        if expected[0] not in {_fold(details.get(field)) for field in LOCALITY_FIELDS}:
            continue
        if not details.get('road') or not details.get('house_number'):
            continue
        actual = (expected[0], *_street(str(details['road']).casefold()), _house(details['house_number']))
        lat, lon = resolve_company_coordinates({'latitude': result.get('lat'), 'longitude': result.get('lon')})
        if _matches(expected, actual) and lat is not None:
            building = result.get('addresstype') in {'house', 'building'}
            candidates.append((lat, lon, 'openstreetmap', building))
    candidates.sort(key=lambda candidate: not candidate[3])
    point = _unique_point(candidates)
    return point[:3] if point else None


def resolve_address(cursor, profile, sources):
    """Reuse the registry; send only already published street, house, and city to the address provider."""
    expected = address_parts(profile.get('city'), profile.get('address'))
    if not expected:
        return None
    if point := _registry_point(cursor, profile, expected):
        return point
    if os.getenv('LOCALOS_INITIAL_SETUP_PUBLIC_GEOCODING', 'true').lower() not in {'true', '1'}:
        return None
    if not _published_address(sources, profile['city'], expected):
        return None
    cursor.execute('SELECT pg_try_advisory_lock(hashtextextended(%s,0)) AS locked', (GEOCODING_LOCK,))
    if not cursor.fetchone()['locked']:
        return None
    started = time.monotonic()
    try:
        # The existing OpenStreetMap client is cached on the mounted application data volume.
        path = Path(os.getenv('LOCALOS_INITIAL_SETUP_GEOCODE_CACHE', '/app/debug_data/initial-setup-address.json'))
        city, street, kind, number = expected
        query = ', '.join(((' '.join((street, kind))).strip() + ', ' + number, city))
        geocoder = NominatimGeocoder(
            path, endpoint=os.getenv('LOCALOS_INITIAL_SETUP_GEOCODER_URL') or NOMINATIM_ENDPOINT, timeout=7,
        )
        with geocoder.session:
            results, _ = geocoder.lookup(query)
        return matching_osm_point(expected, results)
    except (OSError, ValueError, requests.RequestException):
        return None
    finally:
        time.sleep(max(0, 1.1 - (time.monotonic() - started)))
        cursor.execute('SELECT pg_advisory_unlock(hashtextextended(%s,0))', (GEOCODING_LOCK,))
