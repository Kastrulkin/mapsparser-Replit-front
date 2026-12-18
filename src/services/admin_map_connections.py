"""Summarize the saved map connections without contacting providers."""

import json
import logging
import os
import re
from collections import defaultdict
from datetime import date
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from core.map_url_normalizer import is_google_map_url, normalize_map_url


PROVIDERS = ("yandex", "2gis", "google", "apple")
ACTION_PROVIDERS = PROVIDERS[:3]
ACCOUNT_PROVIDERS = {"yandex_business": "yandex", "2gis": "2gis", "two_gis": "2gis", "google_business": "google"}
GOOGLE_LOCATION = re.compile(r"(?:accounts/[^/]+/)?locations/[^/]+")
STORED_STATUS_PRIORITY = {"connected": 0, "sync_error": 0, "choose_listing": 1, "disabled": 2, "listing_only": 3, "unknown": 4}
NUMERIC_ID = re.compile(r"[0-9]{5,24}")
logger = logging.getLogger(__name__)


def _saved_provider(url):
    try:
        normalized = normalize_map_url(url)
        parsed = urlsplit(normalized)
        host = (parsed.hostname or "").removeprefix("www.")
    except ValueError:
        return None
    if host in {"yandex.ru", "yandex.com", "yandex.by", "yandex.kz", "ya.ru"}:
        return "yandex"
    if host in {"2gis.ru", "2gis.com", "2gis.kz", "go.2gis.com"}:
        return "2gis"
    if host == "maps.apple.com":
        return "apple"
    if host == "goo.gl" and parsed.path.startswith("/maps/"):
        return "google"
    if (host in {"maps.app.goo.gl", "share.google"}
            or re.fullmatch(r"(?:maps\.)?google\.(?:com|[a-z]{2}|(?:com|co)\.[a-z]{2})", host)) and is_google_map_url(normalized):
        return "google"
    return None


def _account_status(account, provider):
    if account["is_active"] is False:
        return "disabled"
    external_id = (account["external_id"] or "").strip()
    has_listing = bool(GOOGLE_LOCATION.fullmatch(external_id)) if provider == "google" else bool(external_id)
    if account["is_active"] is True and account["has_auth"]:
        if not has_listing and provider == "google":
            return "choose_listing"
        return "sync_error" if account["has_error"] else "connected"
    return "listing_only" if has_listing else "unknown"


def _listing_id(provider, url):
    try:
        parsed = urlsplit(normalize_map_url(url))
        if parsed.username or parsed.password or parsed.port not in (None, 443):
            return None
    except ValueError:
        return None
    if provider == "yandex":
        match = re.search(r"/(?:org/(?:[^/]+/)?|profile/)([0-9]{5,24})(?:/|$)", parsed.path)
        return match[1] if match else None
    if provider == "2gis":
        match = re.search(r"/firm/([0-9]{5,24})(?:/|$)", parsed.path)
        return match[1] if match else None
    query = parse_qs(urlsplit(url).query)
    for key in ("cid", "ludocid", "query_place_id", "place_id"):
        value = next(iter(query.get(key, [])), "")
        if re.fullmatch(r"[0-9]{5,24}" if key in ("cid", "ludocid") else r"[A-Za-z0-9_-]{16,120}", value):
            return f"{'cid' if key in ('cid', 'ludocid') else 'place'}:{value}"
    if re.search(r"/maps/place/[^/]+", parsed.path):
        return parsed.path.rstrip("/").casefold()
    return None


def _yandex_cabinet_snapshot():
    """Read organization IDs and observation date from an optional cabinet export."""
    path = os.environ.get("LOCALOS_YANDEX_BUSINESS_ACCESS_SNAPSHOT")
    if not path:
        return None, set()
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        checked = date.fromisoformat(data["checked_at"])
        ids = data["organization_ids"]
        if checked > date.today() or not isinstance(ids, list) or not all(isinstance(value, str) and NUMERIC_ID.fullmatch(value) for value in ids):
            raise ValueError("Invalid Yandex Business snapshot")
        return checked.isoformat(), set(ids)
    except (OSError, KeyError, TypeError, ValueError):
        logger.warning("Ignoring unreadable Yandex Business access snapshot")
        return None, set()


def yandex_cabinet_access_date(url):
    """Return the date when this exact card was seen in the LocalOS cabinet."""
    if _saved_provider(url) != "yandex":
        return None
    identity = _listing_id("yandex", url)
    if identity is None:
        return None
    checked_at, cabinet_ids = _yandex_cabinet_snapshot()
    return checked_at if identity in cabinet_ids else None


def verified_yandex_connection(cursor, business_id, url):
    """Only an active, successfully synced connection to this exact organization counts."""
    identity = _listing_id("yandex", url)
    if not identity or _saved_provider(url) != "yandex":
        return None
    cursor.execute("SELECT to_regclass('externalbusinessaccounts') IS NOT NULL AS available")
    if not cursor.fetchone()["available"]:
        return None
    cursor.execute("""SELECT last_sync_at FROM externalbusinessaccounts
        WHERE business_id=%s AND source='yandex_business' AND is_active IS TRUE
          AND btrim(external_id)=%s AND NULLIF(btrim(auth_data_encrypted),'') IS NOT NULL
          AND NULLIF(btrim(last_error),'') IS NULL AND last_sync_at IS NOT NULL
        ORDER BY last_sync_at DESC LIMIT 1""", (business_id, identity))
    row = cursor.fetchone()
    return row["last_sync_at"].date().isoformat() if row else None


def pending_yandex_access(cursor, business_id, url, *, for_replies=False):
    identity = _listing_id("yandex", url)
    if not identity:
        return None
    cursor.execute("""SELECT id::text, payload_json->'offer'->>'listing_url' AS url FROM journey_actions
        WHERE business_id=%s AND status IN ('ready','in_progress','waiting','blocked')
        AND ((entity_type='today_map_work' AND action_type='access_yandex')
          OR (%s AND entity_type='today_map_work' AND action_type='update_yandex_services'
              AND payload_json->>'confirmation' IS NOT NULL)
          OR (entity_type='funnel_work' AND action_type='prepare_publication'
              AND payload_json->'listing_post' IS NOT NULL AND payload_json->'offer'->>'confirmation' IS NOT NULL)
          OR (NOT %s AND entity_type='funnel_work' AND action_type='review_replies'
              AND payload_json->'offer'->>'confirmation' IS NOT NULL))
        ORDER BY updated_at DESC""", (business_id, for_replies, for_replies))
    return next((row["id"] for row in cursor.fetchall()
                 if row["url"] and _listing_id("yandex", row["url"]) == identity), None)


def _map_evidence(cursor, business_ids):
    cursor.execute("""SELECT to_regclass('cards') IS NOT NULL AS cards,
        to_regclass('business_company_links') IS NOT NULL AND to_regclass('company_external_profiles') IS NOT NULL
          AND to_regclass('company_locations') IS NOT NULL AS registry,
        to_regclass('agent_artifacts') IS NOT NULL AND to_regclass('agent_runs') IS NOT NULL AS audits,
        to_regclass('journey_actions') IS NOT NULL AS actions""")
    tables = cursor.fetchone()
    if tables["cards"]:
        cursor.execute("""SELECT DISTINCT business_id, url FROM cards
            WHERE business_id = ANY(%s) AND is_latest IS TRUE AND NULLIF(btrim(title), '') IS NOT NULL""", (business_ids,))
        yield from cursor.fetchall()
    if tables["audits"]:
        cursor.execute("""SELECT DISTINCT run.business_id, artifact.payload_json->>'url' AS url
            FROM agent_artifacts artifact JOIN agent_runs run ON run.id = artifact.run_id
            WHERE run.business_id = ANY(%s) AND artifact.artifact_type = 'map_card_initial_audit'
              AND artifact.payload_json->>'status' = 'completed'""", (business_ids,))
        yield from cursor.fetchall()
    if tables["actions"]:
        cursor.execute("""SELECT DISTINCT business_id, payload_json->>'result_url' AS url
            FROM journey_actions WHERE business_id = ANY(%s) AND entity_type = 'today_map_work'
              AND status = 'completed' AND action_type = ANY(%s)""",
            (business_ids, [f"create_{provider}" for provider in ACTION_PROVIDERS]))
        yield from cursor.fetchall()
    if tables["registry"]:
        cursor.execute("""SELECT DISTINCT link.business_id, profile.canonical_url AS url
            FROM business_company_links link JOIN company_locations location ON location.id = link.company_location_id
            JOIN company_external_profiles profile ON profile.company_location_id = location.id
            JOIN businesses business ON business.id = link.business_id
            WHERE link.business_id = ANY(%s) AND link.is_primary AND location.status = 'active'
              AND profile.status <> 'archived' AND nullif(btrim(business.address), '') IS NOT NULL
              AND regexp_replace(lower(business.address), '[^[:alnum:]]', '', 'g') =
                  regexp_replace(lower(location.address), '[^[:alnum:]]', '', 'g')""", (business_ids,))
        yield from cursor.fetchall()


def _confirmed_absences(cursor, business_ids):
    cursor.execute("""SELECT to_regclass('agent_artifacts') IS NOT NULL AND to_regclass('agent_runs') IS NOT NULL AS available""")
    if not cursor.fetchone()["available"]:
        return set()
    cursor.execute("""SELECT DISTINCT ON (run.business_id, artifact.payload_json->>'provider')
            run.business_id, artifact.payload_json->>'provider' AS provider,
            artifact.payload_json->>'status' AS status, artifact.payload_json->>'method' AS method,
            artifact.payload_json->>'url' AS url
        FROM agent_artifacts artifact JOIN agent_runs run ON run.id = artifact.run_id
        JOIN businesses business ON business.id = run.business_id
        WHERE run.business_id = ANY(%s) AND artifact.artifact_type = 'map_card_initial_audit'
          AND artifact.payload_json->>'provider' = ANY(%s)
          AND artifact.created_at >= now() - interval '30 days'
          AND artifact.created_at >= coalesce(business.updated_at, '-infinity'::timestamptz)
        ORDER BY run.business_id, artifact.payload_json->>'provider', artifact.created_at DESC, artifact.id DESC""",
        (business_ids, list(ACTION_PROVIDERS)))
    return {(row["business_id"], row["provider"]) for row in cursor.fetchall()
            if row["status"] == "not_created" and row["method"] == "owner_confirmation" and not row["url"]}


def build_report(cursor, businesses):
    if not businesses:
        return []
    fields = ("id", "name", "address", "city", "entity_group", "network_name")
    report = {
        business["id"]: {**{key: business[key] for key in fields}, "maps": {
            provider: {"status": "unknown", "link_saved": False, "last_sync_at": None} for provider in PROVIDERS
        }} for business in businesses
    }
    business_ids = list(report)
    identities = defaultdict(set)
    google_account_locations = defaultdict(set)

    def observe_link(business_id, url, saved=False):
        provider = _saved_provider(url)
        if provider:
            cell = report[business_id]["maps"][provider]
            if saved:
                cell.update(status="listing_only", link_saved=True)
            if provider in ACTION_PROVIDERS:
                identity = _listing_id(provider, url)
                if identity:
                    identities[business_id, provider].add(identity)

    cursor.execute("SELECT business_id, url FROM businessmaplinks WHERE business_id = ANY(%s)", (business_ids,))
    for row in cursor.fetchall():
        observe_link(row["business_id"], row["url"], saved=True)
    for business in businesses:
        observe_link(business["id"], business["yandex_url"], saved=True)
    for row in _map_evidence(cursor, business_ids):
        observe_link(row["business_id"], row["url"])

    cursor.execute("""
        SELECT business_id, source, external_id, is_active, last_sync_at,
               NULLIF(btrim(auth_data_encrypted), '') IS NOT NULL AS has_auth,
               NULLIF(btrim(last_error), '') IS NOT NULL AS has_error
        FROM externalbusinessaccounts WHERE business_id = ANY(%s) AND source = ANY(%s)
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id
    """, (business_ids, list(ACCOUNT_PROVIDERS)))
    for account in cursor.fetchall():
        provider = ACCOUNT_PROVIDERS[account["source"]]
        cell = report[account["business_id"]]["maps"][provider]
        external_id = (account["external_id"] or "").strip()
        if provider == "google" and GOOGLE_LOCATION.fullmatch(external_id):
            google_account_locations[account["business_id"]].add(external_id.rsplit("/", 1)[-1])
        elif provider != "google" and NUMERIC_ID.fullmatch(external_id):
            identities[account["business_id"], provider].add(external_id)
        status = _account_status(account, provider)
        if STORED_STATUS_PRIORITY[status] < STORED_STATUS_PRIORITY[cell["status"]]:
            synced_at = account["last_sync_at"]
            cell.update(status=status, last_sync_at=synced_at.isoformat() if synced_at else None)
    for business_id, locations in google_account_locations.items():
        if not identities[business_id, "google"]:
            identities[business_id, "google"].update(f"location:{location}" for location in locations)
    confirmed_absences = _confirmed_absences(cursor, business_ids)
    checked_at, cabinet_ids = _yandex_cabinet_snapshot()
    identity_usage = defaultdict(set)
    for (business_id, provider), values in identities.items():
        if report[business_id]["entity_group"] != "demo":
            for identity in values:
                identity_usage[provider, identity].add(business_id)
    for business in report.values():
        for provider in ACTION_PROVIDERS:
            cell = business["maps"][provider]
            key = (business["id"], provider)
            values = identities[key]
            exact = next(iter(values)) if len(values) == 1 else None
            unique = exact and len(identity_usage[provider, exact]) == 1
            if exact and cell["status"] == "unknown":
                cell["status"] = "listing_only"
            verified = provider == "yandex" and exact in cabinet_ids and (unique or cell["status"] == "connected")
            if verified:
                cell["access_verified_at"] = checked_at
                if cell["status"] == "listing_only":
                    cell["status"] = "cabinet_access"
            if business["entity_group"] == "demo" or verified or cell["status"] == "connected":
                cell["next_action"] = None
            elif cell["status"] in ("sync_error", "choose_listing"):
                cell["next_action"] = "check"
            elif unique:
                cell["next_action"] = "request_access"
            elif key in confirmed_absences and not values and cell["status"] == "unknown":
                cell["next_action"] = "create_listing"
            else:
                cell["next_action"] = "check"
    return list(report.values())
