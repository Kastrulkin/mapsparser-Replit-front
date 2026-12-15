"""Public HTML snapshots of a single Yandex organization. No account or API."""
import itertools
import json
import re
import time
from datetime import datetime, timezone
from urllib.parse import parse_qs, urlsplit


def read_registry_url(url):
    """Resolve a branch ID locally. Never fetch a supplied host, redirect or query."""
    try:
        parsed = urlsplit(url)
    except ValueError:
        return {"error": "invalid_registry_url"}
    path = re.fullmatch(r"/maps/(?:\d+/[^/]+/)?org/(?:[\w%-]+/)?([1-9][0-9]{4,19})"
                        r"(?:/(?:reviews|photos|menu|prices|features))?/?", parsed.path)
    params = parse_qs(parsed.query, keep_blank_values=True)
    if (not path or parsed.scheme not in ("https", "http") or not parsed.hostname
            or parsed.netloc != parsed.hostname or parsed.hostname.removeprefix("www.") not in
            {"yandex.ru", "yandex.com", "yandex.by", "yandex.kz", "yandex.uz"}
            or params.get("oid", [path[1]]) != [path[1]] or "uri" in params):
        return {"error": "invalid_registry_url"}
    return read_public_yandex(path[1])


def _text(value):
    return value.strip() if isinstance(value, str) else ""


def _obj(value):
    return value if isinstance(value, dict) else {}


def _rows(value):
    return [v for v in value if isinstance(v, dict)] if isinstance(value, list) else []


def _page(html, oid, tab):
    block = re.search(r"""<script\b[^>]*\bclass=["']state-view["'][^>]*>(.*?)</script>""", html, re.S)
    if not block:
        raise ValueError("missing_state")
    state = _obj(json.loads(block[1]))
    landing = _obj(_obj(state.get("config")).get("landing"))
    stack = _rows(state.get("stack"))
    if str(landing.get("orgId", oid)) != oid or not stack:
        raise ValueError("branch_mismatch")
    panel = stack[-1]
    items = _rows(_obj(panel.get("results")).get("items"))
    if panel.get("mode") != "orgpage" or len(items) != 1:
        raise ValueError("not_branch_page")
    item = items[0]
    if (item.get("type") != "business" or item.get("id") != oid or item.get("isCompetitor")
            or item.get("uri") != "ymapsbm1://org?oid=" + oid):
        raise ValueError("branch_mismatch")
    if item.get("status") != "open" or any(item.get(k) for k in (
            "closed", "permanentClosed", "temporarilyClosed", "closedStatus")):
        raise ValueError("not_open")
    if panel.get("tab") != tab:
        raise ValueError("tab_unavailable")
    if not _text(item.get("title")) or not _text(item.get("address")):
        raise ValueError("missing_identity")
    return item


def _money(value):
    if isinstance(value, dict):
        value = value.get("text") or value.get("value")
    if isinstance(value, (int, float)) and not isinstance(value, bool) and 0 <= value < 1e10:
        return str(value)
    return _text(value)


def _services(item):
    # topObjects is an abbreviated preview. Competitor ads are separate subtrees.
    seen = set()
    for group in _rows(_obj(item.get("fullObjects")).get("categories")):
        category = _text(group.get("categoryName"))
        for entry in _rows(group.get("categoryItems")):
            name = _text(entry.get("title")) or _text(entry.get("name"))
            if not name:
                continue
            price = _money(entry.get("price"))
            low, high = _money(entry.get("minPrice")), _money(entry.get("maxPrice"))
            if not price:
                price = " ".join(filter(None, ("от " + low if low else "", "до " + high if high else "")))
            volume = _text(entry.get("volume"))
            description = _text(entry.get("description"))
            if volume and volume not in description:
                description = (volume + " " + description).strip()
            key = entry.get("id") or entry.get("matchKey")
            identity = (str(key or ""), category, name, price, volume)
            if identity in seen:
                continue
            seen.add(identity)
            result = dict(name=name, price=price, category=category, description=description,
                          currency=_text(entry.get("currency")))
            if key:
                result["external_id"] = str(key)
            yield result


def _reviews(results, oid, url):
    for entry in _rows(results.get("reviews")):
        key = _text(entry.get("reviewId"))
        body = _text(entry.get("text"))
        if not key or not body or entry.get("businessId") != oid:
            continue
        reply = _obj(entry.get("businessComment"))
        rating = entry.get("rating")
        yield dict(id=key, text=body, rating=rating if rating in (1, 2, 3, 4, 5) else None,
                   updated_at=_text(entry.get("updatedTime")), response_text=_text(reply.get("text")),
                   response_date=_text(reply.get("updatedTime")), source_url=url)


def _fetch(url):
    from core.outbound_network import public_pinned_get

    return public_pinned_get(url, headers={"User-Agent": "LocalOS-public-address-research/1.0 (+https://localos.pro)"},
                             timeout=9, max_bytes=3500000)


def _read(url, fetch):
    try:
        response = fetch(url)
    except Exception:
        raise ValueError("unavailable") from None
    html = response.body.decode("utf-8", errors="replace")
    if response.status_code == 429:
        retry = response.headers.get("retry-after", "").strip()
        raise ValueError("yandex_rate_limited", retry)
    if response.status_code == 403 or re.search(
            r"showcaptcha|вы не робот|smartcaptcha|/captcha/|servicepipe\.tech/loaders/",
            response.headers.get("location", "") + html[:9000], re.I):
        raise ValueError("captcha_detected")
    if response.status_code != 200:
        raise ValueError("http_" + str(response.status_code))
    return html


def read_public_yandex(oid, *, pages=None, fetch=_fetch, pause=time.sleep):
    """Fetch only advertised public review pages and the same branch's price tab."""
    if not re.fullmatch(r"[1-9][0-9]{4,19}", oid) or (
            pages is not None and (not isinstance(pages, int) or isinstance(pages, bool) or pages < 1)):
        return {"error": "invalid_snapshot_request"}
    base = "https://yandex.ru/maps/org/" + oid + "/"
    reviews = {}
    products = []
    sources = []
    warnings = []
    overview = {}
    expected = None
    started = datetime.now(timezone.utc).isoformat()
    seen_ids = set()
    for number in itertools.count():
        if pages is not None and number > pages:
            break
        tab = "prices" if not number else "reviews"
        url = base + ("menu/" if not number else "reviews/")
        if number > 1:
            url += "?page=" + str(number)
        if number:
            pause(3)
        try:
            html = _read(url, fetch)
            item = _page(html, oid, tab)
        except (json.JSONDecodeError, RecursionError):
            warnings.append("invalid_state")
            if number:
                break
            continue
        except ValueError as exc:
            reason = exc.args[0]
            if reason == "yandex_rate_limited":
                limited = {"error": reason, "http_status": 429}
                if re.fullmatch("[0-9]{1,6}", exc.args[1]):
                    limited["retry_after_seconds"] = json.loads(exc.args[1].lstrip("0") or "0")
                return limited
            if reason in {"branch_mismatch", "not_open", "captcha_detected"}:
                return {"error": reason}
            warnings.append(reason)
            if number:
                break
            continue
        sources.append(url)
        info = _obj(item.get("ratingData"))
        if not overview:
            overview = dict(org_id=oid, title=item["title"], address=item["address"],
                            rating=info.get("ratingValue"), reviews_count=info.get("reviewCount"))
        if not number:
            products = list(_services(item))
            expected = _obj(item.get("topObjects")).get("fullObjectsCount")
            continue
        results = _obj(item.get("reviewResults"))
        params = _obj(results.get("params"))
        if params.get("page", 1) != number:
            warnings.append("wrong_review_page")
            break
        before = len(seen_ids)
        seen_ids.update(_text(row.get("reviewId")) for row in _rows(results.get("reviews"))
                        if row.get("businessId") == oid and _text(row.get("reviewId")))
        for review in _reviews(results, oid, url):
            reviews.setdefault(review["id"], review)
        if len(seen_ids) == before:
            if number > 1:
                warnings.append("no_new_review_ids")
            break
        total = params.get("totalPages")
        if isinstance(total, int) and total > 0 and number >= total:
            break
        if not re.search(r"""href=["']/maps/org/(?:[\w%-]+/)?""" + oid +
                         r"""/reviews/\?page=""" + str(number + 1) + r"""["']""", html):
            break
    if not overview:
        return {"error": "registry_overview_unavailable", "warnings": warnings}
    if isinstance(overview["rating"], (int, float)):
        overview["rating"] = round(overview["rating"], 2)
    count = overview["reviews_count"]
    review_status = "partial" if reviews else "unconfirmed"
    if count == len(reviews) and any("/reviews/" in s for s in sources):
        review_status = "complete"
    texts = list(reviews.values())
    overview.update(catalog_status="observed" if products else "unconfirmed",
                    catalog_expected=expected, reviews_status=review_status, reviews_collected=len(reviews))
    # Registry-only cards have no business_id for ExternalBusinessReviews.
    # The worker versions cards.overview atomically with the price list.
    if any("/reviews/" in source for source in sources):
        overview["review_snapshot"] = dict(observed_at=started, source_url=base + "reviews/", items=texts)
    if products and expected and expected != len(products):
        warnings.append("catalog_count_mismatch")
    return dict(overview=overview, title=overview["title"], title_or_name=overview["title"],
                address=overview["address"], rating=overview["rating"], reviews_count=count,
                products=products, reviews=texts, url=base, sources=sources,
                observed_at=started, warnings=warnings)
