"""Read public branch pages in a clean, signed-out browser. No provider clients."""
from datetime import datetime, timezone
import hashlib
import json
import re
import time
from urllib.parse import parse_qs, unquote, urlsplit


def identity(url):
    try:
        parsed = urlsplit(url)
    except ValueError:
        return None
    if parsed.scheme != "https" or parsed.netloc != parsed.hostname or "\\" in url:
        return None
    if parsed.hostname == "2gis.ru":
        match = re.fullmatch(r"/([a-z_-]+)/firm/([1-9]\d{8,19})(?:/tab/(?:info|prices|reviews|services))?/?", parsed.path)
        if match:
            return "2gis", match[2], f"https://2gis.ru/{match[1]}/firm/{match[2]}"
    if parsed.hostname not in {"www.google.com", "maps.google.com", "google.com", "www.google.ru", "google.ru"}:
        return None
    if parsed.path != "/maps" and not parsed.path.startswith("/maps/"):
        return None
    query = parse_qs(parsed.query, keep_blank_values=True)
    if "query_place_id" in query:
        return None
    keys = set(query.get("cid", []) + query.get("lcid", []))
    for suffix in re.findall(r"0x[0-9a-f]+:0x([a-f0-9]{7,16})\b", unquote(parsed.path)):
        keys.add(str(sum("0123456789abcdef".index(c)*16**i for i,c in enumerate(reversed(suffix)))))
    if len(keys) == 1:
        cid = keys.pop()
        if re.fullmatch(r"[1-9]\d{7,19}", cid):
            return "google_maps", cid, "https://www.google.com/maps?cid=" + cid
    return None


def _check(page, ref):
    host = urlsplit(page.url).hostname
    if host in {"captcha.2gis.ru", "consent.google.com"} or "/sorry/" in page.url:
        raise ValueError("access_check")
    if identity(page.url) != ref:
        raise ValueError("branch_mismatch")
    if page.locator('iframe[src*="captcha"],script[src*="servicepipe.tech/loaders/"]').count():
        raise ValueError("access_check")
    if re.search(r"captcha|вы не робот|подозрительн.+активност|unusual traffic", page.title(), re.I):
        raise ValueError("access_check")


def _go(page, url, ref):
    response = page.goto(url, wait_until="domcontentloaded", timeout=25000)
    if response and response.status in (403, 429):
        raise ValueError("access_check")
    if not response or not response.ok:
        raise ValueError("page_unavailable")
    page.wait_for_timeout(1800)
    _check(page, ref)


def _items(value):
    if isinstance(value, dict):
        return [value]
    return [v for v in value if isinstance(v, dict)] if isinstance(value, list) else []


def _text(value):
    return value.strip() if isinstance(value, str) else ""


def _schema(data, ref):
    # Require the requested firm on the business itself, never consume related firms.
    candidates = []
    for raw in data:
        try:
            root = json.loads(raw)
        except (ValueError, RecursionError):
            continue
        for node in _items(root):
            for item in [node] + _items(node.get("@graph")):
                urls = [_text(item.get(k)) for k in ("@id", "url")]
                ids = {identity(u) for u in urls if u and "/firm/" in u}
                if ids == {ref} and _text(item.get("name")) and item.get("address"):
                    candidates.append(item)
    return candidates[0] if len(candidates) == 1 else {}


def _offers(node, category="", depth=0):
    if depth > 5:
        return
    for child in _items(node.get("hasOfferCatalog")) + _items(node.get("itemListElement")) + _items(node.get("offers")):
        if child.get("@type") == "ListItem":
            child = child.get("item") or {}
        if not isinstance(child, dict):
            continue
        offered = child.get("itemOffered")
        name = _text(offered.get("name")) if isinstance(offered, dict) else ""
        name = name or _text(child.get("name"))
        price = child.get("price")
        if name and price is not None and re.fullmatch(r"\d+(?:[.,]\d+)?", str(price)):
            yield dict(name=name, category=category, price=str(price), currency=_text(child.get("priceCurrency")))
        else:
            yield from _offers(child, name or category, depth+1)


def _review(store, ref, entry, source):
    body = _text(entry.get("text")) or _text(entry.get("reviewBody"))
    if not body:
        return
    rating = entry.get("rating")
    if isinstance(entry.get("reviewRating"), dict):
        rating = entry["reviewRating"].get("ratingValue")
    date = _text(entry.get("datePublished")) or _text(entry.get("date"))
    key = _text(entry.get("id")) or _text(entry.get("@id"))
    if not key:
        key = hashlib.sha256("|".join([ref[1], body, date, str(rating)]).encode()).hexdigest()
    store[key] = dict(id=key, text=body, rating=rating, date_label=date,
                      response_text=_text(entry.get("reply")), source_url=source)


_DOM = r"""() => {
  const root=document.querySelector('[role=main]') || document.body;
  const text=(n,s)=>n.querySelector(s)?.innerText?.trim()||'';
  const addr=root.querySelector('[data-item-id=address]');
  const named=(el)=>el.getAttribute('aria-label')||'';
  const stars=[...root.querySelectorAll('[role=img][aria-label]')].find(e=>/звезд|звёзд|stars/i.test(named(e))&&!e.closest('[data-review-id]'));
  const count=[...root.querySelectorAll('button[aria-label], [role=tab]')].map(named)
     .find(s=>/\d[\d\s]*\s*(отзыв|review)/i.test(s));
  const reviews=[...root.querySelectorAll('[data-review-id],[itemprop=review]')].map(el=>({
    id:el.getAttribute('data-review-id')||'',text:text(el,'.wiI7pd,[itemprop=reviewBody]'),
    rating:el.querySelector('[role=img][aria-label*="зв"],[role=img][aria-label*="star"]')?.getAttribute('aria-label')?.match(/[1-5]/)?.[0],
    date:text(el,'.rsqaWe,[itemprop=datePublished]'),reply:text(el,'.CDe7pd .wiI7pd,[itemprop=comment]')}));
  const offers=[...root.querySelectorAll('[itemprop=offers],[itemtype$="/Offer"]')].filter(e=>!e.closest('[data-review-id],[itemprop=review]')).map(e=>({
      name:text(e,'[itemprop=name]')||text(e.closest('[itemtype$="/Product"],[itemtype$="/Service"]')||e,'[itemprop=name]'),
      price:e.querySelector('[itemprop=price]')?.getAttribute('content')||text(e,'[itemprop=price]'),
      currency:e.querySelector('[itemprop=priceCurrency]')?.getAttribute('content')||text(e,'[itemprop=priceCurrency]')}));
  return {offers,title:text(root,'h1'),address:addr?named(addr).replace(/^(Адрес|Address):\s*/i,'').trim():text(root,'[itemprop=streetAddress]'),
    rating:stars?named(stars).match(/[1-5](?:[.,]\d+)?/)?.[0]:null,count, reviews,
    category:text(root,'button[jsaction*="category"]'),
    limited:/ограниченная версия Google Карт|limited version of Google Maps/i.test(document.body.innerText),
    schema:[...document.querySelectorAll('script[type="application/ld+json"]')].map(n=>n.textContent)};
}"""


def _collect(page, ref):
    provider, key, base = ref
    started = datetime.now(timezone.utc).isoformat()
    _go(page, base + ("&hl=ru" if provider == "google_maps" else ""), ref)
    if provider == "google_maps":
        page.locator('[data-item-id="address"]').first.wait_for(timeout=10000)
    _check(page, ref)
    first = page.evaluate(_DOM)
    branch = _schema(first['schema'],ref) if provider == "2gis" else {}
    title = _text(branch.get("name")) or first["title"]
    address = branch.get("address") or first["address"]
    if isinstance(address, dict):
        address = ", ".join(filter(None, [_text(address.get(k)) for k in ("addressLocality","streetAddress")]))
    if not title or not _text(address):
        return {"error":"branch_unconfirmed"}
    aggregate = branch.get("aggregateRating")
    if not isinstance(aggregate,dict):
        aggregate = {}
    rating = aggregate.get("ratingValue") or first.get("rating")
    count = aggregate.get("reviewCount")
    if first.get("count") and count is None:
        found = re.search(r"(\d[\d\s]*)\s*(?:отзыв|review)",first["count"],re.I)
        if found:
            count = "".join(found[1].split())
    if count is not None:
        count = json.loads(str(count)) if re.fullmatch("0|[1-9][0-9]*", str(count)) else None
    if rating is not None:
        value = str(rating).replace(",",".")
        rating = json.loads(value) if re.fullmatch(r"[1-4](?:\.\d+)?|5(?:\.0+)?",value) else None
    store, products, sources = {}, {}, [base]

    def consume(dom, source):
        obj = _schema(dom['schema'], ref) if provider == "2gis" else {}
        for offer in _offers(obj):
            products[offer['name'],offer['category'],offer['price']] = offer
        if not products:
            for offer in dom.get("offers", []):
                if offer["name"] and re.fullmatch(r"\d+(?:[.,]\d+)?", offer["price"]):
                    products[offer["name"],"",offer["price"]] = offer
        for entry in dom['reviews'] or _items(obj.get('review')):
            _review(store,ref,entry,source)

    consume(first, base)
    if provider == "2gis":
        for tab in ("prices","reviews"):
            link = base + "/tab/" + tab
            if not page.locator('a[href$="/firm/'+key+'/tab/'+tab+'"]').count():
                continue
            _go(page,link,ref)
            sources.append(link)
            consume(page.evaluate(_DOM),link)
    elif not first["limited"]:
        prices = page.get_by_role("tab", name=re.compile(r"^(услуги|цены|services|prices|меню|menu)$", re.I))
        if prices.count() == 1:
            prices.click(timeout=4500)
            page.wait_for_timeout(1500)
            _check(page, ref)
            consume(page.evaluate(_DOM),base)
        tab = page.get_by_role("tab",name=re.compile("отзывы|reviews",re.I))
        if tab.count() == 1:
            tab.click(timeout=4500)
            page.wait_for_timeout(1500)
    idle = 0
    start = time.monotonic()
    while not first["limited"] and idle < 3 and time.monotonic()-start < 150:
        _check(page, ref)
        before = len(store)
        page.evaluate("""() => document.querySelectorAll('[data-review-id] button.w8nwRe').forEach(b=>b.click())""")
        consume(page.evaluate(_DOM),sources[-1])
        if not store or (count and len(store) >= count):
            break
        idle = idle+1 if before == len(store) else 0
        page.evaluate("""() => {const rows=document.querySelectorAll('[data-review-id],[itemprop=review]');
                           if (rows.length) rows[rows.length-1].scrollIntoView();}""")
        page.wait_for_timeout(1600)
    _check(page,ref)
    reviews = list(store.values())
    overview = dict(org_id=key,provider=provider,title=title,address=address,rating=rating,reviews_count=count,
                    catalog_status="observed" if products else "unconfirmed",reviews_collected=len(reviews),
                    reviews_status="complete" if reviews and count==len(reviews) else "partial" if reviews else "unconfirmed",
                    limited_view=first["limited"], observed_at=started, source_urls=sources)
    if reviews:
        overview["review_snapshot"] = dict(observed_at=started,source_url=sources[-1],items=reviews)
    return dict(title=title,title_or_name=title,address=address,rating=rating,reviews_count=count,
                categories=[first["category"]] if first["category"] else [],url=base,overview=overview,
                observed_at=started,sources=sources,products=list(products.values()),reviews=reviews)


def read_public_browser(url, provider):
    ref = identity(url)
    if not ref or ref[0] != provider:
        return {"error":"invalid_registry_url"}
    from playwright.sync_api import sync_playwright, Error
    try:
        with sync_playwright() as runtime:
            browser = runtime.chromium.launch(headless=True, args=["--no-sandbox","--disable-dev-shm-usage"])
            try:
                return _collect(browser.new_page(locale="ru-RU"),ref)
            finally:
                browser.close()
    except ValueError as exc:
        reason = str(exc)
        return {"error": reason if reason in ("branch_mismatch","access_check","page_unavailable") else "invalid_content"}
    except Error:
        return {"error":"public_page_unavailable"}
