"""Read-only, bounded SSR history scan for Yandex publication reconciliation."""

from __future__ import annotations

import json
import re


MAX_HISTORY = 200
MAX_PAGES = 20
MAX_BYTES = 8 * 1024 * 1024


def _url(org_id: str, page: int) -> str:
    if not isinstance(org_id, str) or not re.fullmatch(r"[1-9][0-9]{0,19}", org_id):
        raise ValueError("invalid_organization_id")
    base = f"https://yandex.ru/sprav/{org_id}/p/edit/posts/"
    return base if page == 1 else f"{base}?page={page}"


def _records(html: str, org_id: str) -> tuple[list[dict], int, int, int]:
    from .publisher import checked_record

    state = None
    for script in re.findall(r"<script\b[^>]*>(.*?)</script\s*>", html, flags=re.IGNORECASE | re.DOTALL):
        match = re.search(r"window\.__PRELOAD_DATA\s*=\s*", script)
        if not match:
            continue
        try:
            state, _ = json.JSONDecoder().raw_decode(script[match.end():])
            break
        except ValueError:
            raise ValueError("provider_posts_shape_changed") from None
    if state is None:
        raise ValueError("provider_posts_state_unavailable")
    try:
        posts = state["initialState"]["edit"]["posts"]
        items = posts["items"]
    except (KeyError, TypeError):
        raise ValueError("provider_posts_shape_changed") from None
    if not isinstance(items, list):
        raise ValueError("provider_posts_shape_changed")
    pager = posts.get("pager")
    if not isinstance(pager, dict) or any(type(pager.get(key)) is not int for key in ("total", "limit", "offset")):
        raise ValueError("provider_history_pager_invalid")
    return [checked_record(item, org_id) for item in items], pager["total"], pager["limit"], pager["offset"]


def collect_authenticated_history(context, org_id: str) -> list[dict]:
    """Fetch fixed cabinet pages through the existing authenticated profile only."""
    records: dict[str, dict] = {}
    expected_total = None
    expected_limit = None
    for page in range(1, MAX_PAGES + 1):
        expected_url = _url(org_id, page)
        response = context.request.get(expected_url, timeout=25000, max_redirects=0)
        if response.status != 200 or response.url != expected_url:
            raise ValueError("provider_history_unavailable")
        content_type = str(response.headers.get("content-type") or "").lower().split(";", 1)[0].strip()
        body = response.body()
        if content_type != "text/html" or len(body) > MAX_BYTES:
            raise ValueError("provider_history_unavailable")
        items, total, limit, offset = _records(body.decode("utf-8", errors="strict"), org_id)
        if total is None or total < 0 or total > MAX_HISTORY:
            raise ValueError("provider_history_limit")
        if not isinstance(limit, int) or not isinstance(offset, int) or limit < 1 or offset != (page - 1) * limit:
            raise ValueError("provider_history_pager_invalid")
        if expected_limit is not None and limit != expected_limit:
            raise ValueError("provider_history_changed_during_scan")
        expected_limit = limit
        if expected_total is not None and total != expected_total:
            raise ValueError("provider_history_changed_during_scan")
        expected_total = total
        for item in items:
            identifier = str(item["id"])
            if identifier in records:
                raise ValueError("provider_history_duplicate")
            records[identifier] = item
        if len(items) != min(limit, total - offset):
            raise ValueError("provider_history_incomplete")
        if len(records) == total:
            return list(records.values())
        if len(records) > total or not items:
            raise ValueError("provider_history_incomplete")
    raise ValueError("provider_history_limit")
