"""Registration entry point for the LocalOS public map discovery parser.

The batch scripts (run_company_map_discovery.search and public_map_html.yandex_page)
are outside the web image. Read the same public result list and building tenants
here, retaining the structured locality for registrations without a known city.
"""

import json
import re
from urllib.parse import quote

from core.outbound_network import public_pinned_get


class SearchUnavailable(RuntimeError):
    pass


def _page_items(raw):
    block = re.search(r"""<script\b[^>]*\bclass=["']state-view["'][^>]*>(.*?)</script>""", raw, re.S)
    if not block:
        raise SearchUnavailable
    try:
        state = json.loads(block[1])
    except ValueError:
        raise SearchUnavailable from None
    panels = state.get("stack") if isinstance(state, dict) else None
    if not isinstance(panels, list):
        raise SearchUnavailable
    parsed = False
    for panel in panels:
        if not isinstance(panel, dict):
            continue
        for field in ("results", "response"):
            listing = panel.get(field)
            if not isinstance(listing, dict) or not isinstance(listing.get("items"), list):
                continue
            parsed = True
            for entry in listing["items"]:
                if not isinstance(entry, dict):
                    continue
                yield entry
                tenants = entry.get("businesses")
                if isinstance(tenants, dict) and isinstance(tenants.get("items"), list):
                    yield from tenants["items"]
    if not parsed:
        raise SearchUnavailable


def _text(value):
    return " ".join(value.split()) if isinstance(value, str) else ""


def _branch(item):
    if not isinstance(item, dict) or item.get("type") != "business":
        return None
    key = str(item.get("id", ""))
    if not re.fullmatch(r"[1-9][0-9]{6,14}", key) or item.get("uri") != "ymapsbm1://org?oid=" + key:
        return None
    if item.get("status") != "open" or any(item.get(k) for k in (
        "closed", "permanentClosed", "temporarilyClosed", "closedStatus",
    )):
        return None
    parts = item.get("compositeAddress")
    if not isinstance(parts, dict):
        return None
    name = _text(item.get("title"))
    city = _text(parts.get("locality"))
    address = _text(item.get("address")) or _text(item.get("fullAddress"))
    if not name or not city or not address:
        return None
    # Keep building numbers, letters and annexes exactly as shown on the card.
    street = [part.strip() for part in address.split(",")]
    if street[0].casefold() == city.casefold():
        street.pop(0)
    if street and street[-1].casefold() == city.casefold():
        street.pop()
    address = ", ".join(part for part in street if part)
    if not address or not re.search(r"\d", address):
        return None
    card = {
        "name": name, "address": address, "city": city,
        "source": "yandex_maps", "source_external_id": key,
        "source_url": f"https://yandex.ru/maps/org/{key}/",
    }
    coordinates = item.get("coordinates")
    if isinstance(coordinates, list) and len(coordinates) == 2:
        card["longitude"], card["latitude"] = coordinates
    return card


def search(name, city):
    query = ", ".join(part for part in (name, city) if part)
    response = public_pinned_get(
        "https://yandex.ru/maps/?text=" + quote(query, safe=""),
        headers={"User-Agent": "LocalOS-public-address-research/1.0 (+https://localos.pro)"},
        timeout=9, max_bytes=3_500_000,
    )
    if response.status_code != 200:
        raise SearchUnavailable
    raw = response.body.decode("utf-8", errors="replace")
    if re.search(r"showcaptcha|вы не робот|smartcaptcha|/captcha/", raw[:9000], re.I):
        raise SearchUnavailable
    cards = {}
    for item in _page_items(raw):
        card = _branch(item)
        if card:
            cards.setdefault(card["source_external_id"], card)
    return list(cards.values())
