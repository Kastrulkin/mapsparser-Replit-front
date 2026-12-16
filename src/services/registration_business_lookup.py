"""Resolve a public Yandex Maps branch before creating its LocalOS cabinet."""

import hashlib
import json
import logging
import os
import re
import uuid
from contextlib import closing
from urllib.parse import urlsplit

from itsdangerous import BadSignature, URLSafeTimedSerializer
from psycopg2.extras import RealDictCursor

from database_manager import get_db_connection
from core.parsing_runtime_config import REGISTRATION_YANDEX_SOURCE
from parsequeue_status import STATUS_AWAITING_REGISTRATION_EMAIL
from services import outreach_web_search
from services.company_registry_service import observe_company_candidate


# The normal worker still recognizes this as a Yandex card by its URL.
# Its runtime source resolver leaves this explicit native source unchanged.
PARSER_SOURCE = REGISTRATION_YANDEX_SOURCE
_PROVIDERS = ("yandex", "yandex_maps", "apify_yandex")
_HOSTS = ("yandex.ru", "yandex.com", "yandex.by", "yandex.kz", "yandex.uz")
_LIMIT = 6
_STREET = re.compile(
    r"\b(?:улица|ул|проспект|просп|пр-т|переулок|пер|набережная|наб|бульвар|бул|"
    r"шоссе|площадь|пл|проезд|аллея|тупик|линия|микрорайон|квартал|тракт|дорога)\b",
    re.IGNORECASE,
)
_HOUSE = re.compile(r"(?:д\.?\s*)?\d[\w/–-]*(?:\s+(?:к|корп|с|стр)\.?\s*\d[\w/-]*)?", re.IGNORECASE)
_CARD_FROM = """
    FROM company_external_profiles p
    JOIN company_locations l ON l.id = p.company_location_id
    JOIN companies c ON c.id = l.company_id
"""
_AVAILABLE = """
    WHERE p.provider IN %s AND p.status = 'active' AND l.status = 'active'
      AND c.status IN ('observed', 'active')
      AND NULLIF(TRIM(l.address), '') IS NOT NULL AND NULLIF(TRIM(l.city), '') IS NOT NULL
"""
_CARD_FIELDS = """
    p.id AS profile_id, p.external_id, p.canonical_url, l.id AS location_id, c.id AS company_id,
    c.canonical_name,
    COALESCE(NULLIF(TRIM(l.display_name), ''), c.canonical_name) AS name,
    TRIM(l.address) AS address, TRIM(l.city) AS city, NULLIF(TRIM(l.country), '') AS country,
    l.latitude, l.longitude, l.timezone
"""


class SelectionError(ValueError):
    pass


class SearchUnavailable(RuntimeError):
    pass


def serializer(secret=None):
    key = secret or os.getenv("EXTERNAL_AUTH_SECRET_KEY", "").strip()
    return URLSafeTimedSerializer(key, salt="registration-yandex-branch-v1") if key else None


def pilot_email():
    return os.getenv("LOCALOS_MAP_WORK_PILOT_EMAIL", "").strip().lower()


def pilot_allows_registration(token, *, email=None, secret=None):
    if os.getenv("APP_ENV", "development").strip().lower() != "production":
        return True
    expected = pilot_email()
    key = secret or os.getenv("EXTERNAL_AUTH_SECRET_KEY", "").strip()
    if os.getenv("LOCALOS_MAP_WORK_PILOT") != "1" or not expected or not key or not isinstance(token, str) or len(token) > 512:
        return False
    try:
        identity = URLSafeTimedSerializer(key, salt="registration-map-pilot-v1").loads(token, max_age=12 * 3600)
    except BadSignature:
        return False
    return identity == expected and (email is None or email.strip().lower() == expected)


def search_input(value, minimum):
    if not isinstance(value, str) or len(value) > 120 or re.search(r"[@<>{}:/\x00-\x1f]", value):
        raise ValueError("invalid_search_input")
    value = " ".join(value.split())
    if len(value) < minimum or value and not re.search(r"[^\W\d_]", value):
        raise ValueError("invalid_search_input")
    return value


def _name_key(value):
    return " ".join(re.findall(r"[^\W_]+", value.lower().replace("ё", "е")))


def _map_identity(url):
    try:
        parsed = urlsplit(url or "")
    except ValueError:
        return None
    host = (parsed.hostname or "").removeprefix("www.")
    if parsed.scheme not in {"http", "https"} or host not in _HOSTS or parsed.netloc != parsed.hostname:
        return None
    match = re.fullmatch(
        r"/maps/(?:\d+/[^/]+/)?org/(?:[\w%-]+/)?([0-9]{5,20})(?:/(?:reviews|photos|menu|prices|features))?/?",
        parsed.path,
    )
    if not match:
        return None
    return match[1], f"https://{host}/maps/org/{match[1]}/"


def _available_card(row):
    identity = _map_identity(row["canonical_url"])
    external_id = row["external_id"] or ""
    if not identity and not row["canonical_url"] and external_id.isascii() and external_id.isdigit():
        identity = _map_identity(f"https://yandex.ru/maps/org/{external_id}/")
    if not identity or external_id.isascii() and external_id.isdigit() and external_id != identity[0]:
        return None
    return {**row, "external_id": identity[0], "url": identity[1]}


def _registry_cards(name, city):
    conn = get_db_connection()
    try:
        with closing(conn.cursor(cursor_factory=RealDictCursor)) as cursor:
            cursor.execute("SET LOCAL statement_timeout = '2000ms'")
            # The common exact-name lookup uses the registry's name index.
            for name_filter, params in (
                ("lower(c.canonical_name) = lower(%s)", (name,)),
                ("(lower(c.canonical_name) LIKE lower(%s) OR lower(l.display_name) LIKE lower(%s))",
                 (_prefix(name), _prefix(name))),
            ):
                cursor.execute(
                    f"""
                    SELECT {_CARD_FIELDS} {_CARD_FROM} {_AVAILABLE}
                      AND {name_filter} AND (%s = '' OR lower(l.city) = lower(%s))
                    ORDER BY lower(c.canonical_name), l.city, l.address, p.id
                    LIMIT %s
                    """,
                    (_PROVIDERS, *params, city, city, _LIMIT * 4),
                )
                cards = _unique_cards(cursor.fetchall(), name)
                if cards:
                    return cards
            return []
    finally:
        conn.close()


def _prefix(name):
    return name.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"


def _unique_cards(rows, name):
    cards = {}
    name_key = _name_key(name)
    for row in rows:
        card = _available_card(row)
        if card and any(
            (_name_key(card[key]) + " ").startswith(name_key + " ") for key in ("name", "canonical_name")
        ):
            cards.setdefault(card["external_id"], card)
    return list(cards.values())[:_LIMIT]


def _web_candidate(item, name, city):
    identity = _map_identity(item["source_url"])
    # The indexed title of an organization card includes its category and full
    # address. Snippets can mention nearby branches and are not address evidence.
    title = re.sub(r"\s+[—–-]\s+Яндекс\s+Карты.*$", "", item["name"], flags=re.I)
    chunks = [part.strip() for part in title.split(",")]
    if not identity or len(chunks) < 5 or not (_name_key(chunks[0]) + " ").startswith(_name_key(name) + " "):
        return None
    street = next((i for i in range(2, len(chunks) - 1) if _STREET.search(chunks[i])), None)
    if street is None or not _HOUSE.fullmatch(chunks[street + 1]):
        return None
    address_parts = chunks[street:street + 2]
    if len(chunks) > street + 2 and re.fullmatch(r"(?:корпус|строение|владение)\s+\w+", chunks[street + 2], re.I):
        address_parts.append(chunks[street + 2])
    # Some card titles put the city after the street and house number.
    if street == 2:
        tail = chunks[street + len(address_parts):]
        if len(tail) != 1 or not re.fullmatch(r"[А-ЯЁA-Z][А-ЯЁа-яёA-Za-z .–-]+", tail[0]):
            return None
        found_city = tail[0]
    else:
        found_city = chunks[street - 1]
    if not found_city or city and _name_key(found_city) != _name_key(city):
        return None
    return {
        "name": chunks[0], "address": ", ".join(address_parts), "city": found_city,
        "source_external_id": identity[0], "source_url": identity[1], "source": "yandex_maps",
    }


def _persist_candidates(candidates, name):
    conn = get_db_connection()
    try:
        with closing(conn.cursor(cursor_factory=RealDictCursor)) as cursor:
            cursor.execute("SET LOCAL statement_timeout = '2000ms'")
            # Lock in a consistent order if two lookups see the same branches.
            for external_id in sorted(candidates):
                cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", ("registration-yandex:" + external_id,))
            cursor.execute(
                f"""SELECT {_CARD_FIELDS}, p.status AS profile_status, l.status AS location_status,
                           c.status AS company_status
                    {_CARD_FROM}
                    WHERE p.provider IN %s AND p.status <> 'archived'
                      AND (p.external_id = ANY(%s) OR substring(p.canonical_url FROM %s) = ANY(%s))""",
                (_PROVIDERS, list(candidates), r"/org/(?:[^/]+/)?([0-9]{5,20})(?:[/?#]|$)", list(candidates)),
            )
            existing = {}
            for row in cursor.fetchall():
                card = _available_card(row)
                if card and card["external_id"] in candidates:
                    existing.setdefault(card["external_id"], []).append(card)
            profile_ids = []
            for external_id, candidate in candidates.items():
                profiles = existing.get(external_id, [])
                if not profiles:
                    observe_company_candidate(conn, candidate, source="registration_web_search")
                    continue
                if len({profile["location_id"] for profile in profiles}) != 1:
                    continue
                profile = next((row for row in profiles if row["profile_status"] == "active"
                                and row["location_status"] == "active"
                                and row["company_status"] in {"observed", "active"}), None)
                if not profile:
                    continue
                profile_ids.append(str(profile["profile_id"]))
                if ((not profile["address"] or not profile["city"])
                        and _name_key(profile["name"]) == _name_key(candidate["name"])
                        and (not profile["city"] or _name_key(profile["city"]) == _name_key(candidate["city"]))
                        and (not profile["address"] or _name_key(profile["address"]) == _name_key(candidate["address"]))):
                    cursor.execute(
                        """UPDATE company_locations SET
                               address = COALESCE(NULLIF(TRIM(address), ''), %s),
                               city = COALESCE(NULLIF(TRIM(city), ''), %s),
                               updated_at = CURRENT_TIMESTAMP
                           WHERE id = %s""",
                        (candidate["address"], candidate["city"], profile["location_id"]),
                    )
            cursor.execute(
                f"""SELECT {_CARD_FIELDS} {_CARD_FROM} {_AVAILABLE}
                      AND (p.id = ANY(%s::uuid[]) OR (p.provider = 'yandex_maps' AND p.external_id = ANY(%s)))
                      ORDER BY l.city, l.address, p.id""",
                (_PROVIDERS, profile_ids, list(candidates.keys() - existing.keys())),
            )
            cards = _unique_cards(cursor.fetchall(), name)
        conn.commit()
        return cards
    finally:
        conn.close()


def lookup(name, city, signer, *, external_allowed=False):
    cards = _registry_cards(name, city)
    source = "registry" if cards else "external"
    if not cards:
        if not external_allowed or not outreach_web_search.configured():
            raise SearchUnavailable
        results = outreach_web_search.search(
            f"{name} Яндекс Карты", city, 10,
            domains=_HOSTS, distinct_urls=True, timeout=(2, 3),
        )
        candidates = {}
        for item in results:
            candidate = _web_candidate(item, name, city)
            if candidate:
                candidates.setdefault(candidate["source_external_id"], candidate)
        if candidates:
            cards = _persist_candidates(candidates, name)
    logging.getLogger(__name__).info("Branch lookup source=%s results=%d", source, len(cards))
    return [
        {
            **{key: card[key] for key in ("name", "address", "city", "country")},
            "token": signer.dumps([str(card["profile_id"]), _fingerprint(card)]),
        }
        for card in cards
    ]


def _fingerprint(card):
    fields = ("company_id", "location_id", "external_id", "url", "name", "address", "city", "country")
    return hashlib.sha256(json.dumps([str(card[key]) for key in fields]).encode()).hexdigest()


def resolve_selection(conn, token, signer):
    try:
        if not signer or not isinstance(token, str) or len(token) > 512:
            raise ValueError
        profile_id, fingerprint = signer.loads(token, max_age=1800)
        profile_id = str(uuid.UUID(profile_id))
    except (BadSignature, TypeError, ValueError):
        raise SelectionError from None
    with closing(conn.cursor(cursor_factory=RealDictCursor)) as cursor:
        cursor.execute(
            f"SELECT {_CARD_FIELDS} {_CARD_FROM} {_AVAILABLE} AND p.id = %s FOR SHARE OF p, l, c",
            (_PROVIDERS, profile_id),
        )
        row = cursor.fetchone()
    card = _available_card(row) if row else None
    if not card or _fingerprint(card) != fingerprint:
        raise SelectionError
    return card


def saved_branch(cursor, location_id, urls):
    cursor.execute(
        f"""SELECT {_CARD_FIELDS} {_CARD_FROM} {_AVAILABLE}
            AND l.id=%s ORDER BY p.id""",
        (_PROVIDERS, location_id),
    )
    cards = {}
    for row in cursor.fetchall():
        card = _available_card(row)
        if card:
            cards.setdefault(card["external_id"], card)
    if len(cards) != 1:
        return None
    card = next(iter(cards.values()))
    if urls:
        matching_url = next((url for url in urls if (identity := _map_identity(url))
                             and identity[0] == card["external_id"]), None)
        if not matching_url:
            return None
        card["url"] = matching_url
    return card


def attach_branch(cursor, business_id, user_id, card, *, awaiting_email=True):
    cursor.execute(
        """INSERT INTO business_company_links (business_id, company_id, company_location_id, relation_role, is_primary)
           VALUES (%s, %s, %s, 'owner', TRUE)""",
        (business_id, card["company_id"], card["location_id"]),
    )
    save_branch_map_link(cursor, business_id, user_id, card["url"])
    queue_branch_check(cursor, business_id, user_id, card, awaiting_email=awaiting_email)


def save_branch_map_link(cursor, business_id, user_id, url):
    cursor.execute(
        """INSERT INTO businessmaplinks (id, user_id, business_id, url, map_type, created_at)
           SELECT %s, %s, %s, %s, 'yandex', CURRENT_TIMESTAMP
           WHERE NOT EXISTS (SELECT 1 FROM businessmaplinks WHERE business_id=%s AND map_type='yandex' AND url=%s)""",
        (str(uuid.uuid4()), user_id, business_id, url, business_id, url),
    )


def queue_branch_check(cursor, business_id, user_id, card, *, awaiting_email=False):
    cursor.execute(
        """INSERT INTO parsequeue (id, business_id, user_id, url, source, task_type, status,
                                    company_location_id, external_profile_id, created_at, updated_at)
           VALUES (%s, %s, %s, %s, %s, 'parse_card', %s, %s, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)""",
        (str(uuid.uuid4()), business_id, user_id, card["url"], PARSER_SOURCE,
         STATUS_AWAITING_REGISTRATION_EMAIL if awaiting_email else "pending", card["location_id"], card["profile_id"]),
    )


def release_verified_branch(cursor, user_id):
    cursor.execute(
        """UPDATE parsequeue SET status = 'pending', created_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
           WHERE user_id = %s AND source = %s AND task_type = 'parse_card' AND status = %s
           RETURNING business_id""",
        (user_id, PARSER_SOURCE, STATUS_AWAITING_REGISTRATION_EMAIL),
    )
    rows = cursor.fetchall()
    return str(rows[0]["business_id"]) if len(rows) == 1 and rows[0]["business_id"] else None
