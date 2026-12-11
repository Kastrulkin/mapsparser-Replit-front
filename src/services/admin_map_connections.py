"""Summarize the saved map connections without contacting providers."""

import re
from urllib.parse import urlsplit

from core.map_url_normalizer import is_google_map_url, normalize_map_url


PROVIDERS = ("yandex", "2gis", "google", "apple")
ACCOUNT_PROVIDERS = {"yandex_business": "yandex", "2gis": "2gis", "two_gis": "2gis", "google_business": "google"}
GOOGLE_LOCATION = re.compile(r"(?:accounts/[^/]+/)?locations/[^/]+")
STORED_STATUS_PRIORITY = {"connected": 0, "sync_error": 0, "choose_listing": 1, "disabled": 2, "listing_only": 3, "unknown": 4}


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


def build_report(cursor, businesses):
    if not businesses:
        return []
    fields = ("id", "name", "address", "city", "entity_group", "network_name")
    report = {
        business["id"]: {**{key: business[key] for key in fields}, "maps": {
            provider: {"status": "unknown", "link_saved": False, "last_sync_at": None} for provider in PROVIDERS
        }} for business in businesses
    }
    cursor.execute("SELECT business_id, url FROM businessmaplinks WHERE business_id = ANY(%s)", (list(report),))
    links = [(row["business_id"], row["url"]) for row in cursor.fetchall()]
    links.extend((business["id"], business["yandex_url"]) for business in businesses)
    for business_id, url in links:
        provider = _saved_provider(url)
        if provider:
            report[business_id]["maps"][provider].update(status="listing_only", link_saved=True)

    cursor.execute("""
        SELECT business_id, source, external_id, is_active, last_sync_at,
               NULLIF(btrim(auth_data_encrypted), '') IS NOT NULL AS has_auth,
               NULLIF(btrim(last_error), '') IS NOT NULL AS has_error
        FROM externalbusinessaccounts WHERE business_id = ANY(%s) AND source = ANY(%s)
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, id
    """, (list(report), list(ACCOUNT_PROVIDERS)))
    for account in cursor.fetchall():
        provider = ACCOUNT_PROVIDERS[account["source"]]
        cell = report[account["business_id"]]["maps"][provider]
        status = _account_status(account, provider)
        if STORED_STATUS_PRIORITY[status] < STORED_STATUS_PRIORITY[cell["status"]]:
            synced_at = account["last_sync_at"]
            cell.update(status=status, last_sync_at=synced_at.isoformat() if synced_at else None)
    return list(report.values())
