"""Read public branch pages in a clean, signed-out browser. No provider clients."""
from datetime import datetime, timezone
import hashlib
import json
import re
import time
from urllib.parse import parse_qs, unquote, urlsplit


def identity(url):
    if not isinstance(url, str):
        return None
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
        # A relative Google date changes on every revisit.
        stamp = "" if ref[0] == "google_maps" else date
        key = hashlib.sha256("|".join([ref[1], body, stamp, str(rating)]).encode()).hexdigest()
    previous = store.get(key, {})
    # Scrolling may replace an expanded row with a compact copy.
    if len(previous.get("text", "")) > len(body):
        body = previous["text"]
    reply = _text(entry.get("reply"))
    if len(previous.get("response_text", "")) > len(reply):
        reply = previous["response_text"]
    store[key] = dict(id=key, text=body, rating=rating, date_label=date,
                      response_text=reply, source_url=source)
    if store[key]["response_text"].endswith("…"):
        store[key]["response_truncated"] = True


_DOM = r"""() => {
  const dg=location.hostname==='2gis.ru';
  const root=dg?document.body:document.querySelector('[role=main]')||document.body;
  const read=n=>(n?.innerText||n?.textContent||'').trim();
  const text=(n,s)=>read(n?.querySelector(s));
  const label=n=>n?.getAttribute('aria-label')?.trim()||'';
  const address=label(root.querySelector('[data-item-id=address]')).replace(/^(Адрес|Address):\s*/i,'');
  const geo=[...root.querySelectorAll('a[href*="/geo/"]')].find(e=>/\d/.test(read(e)));
  const tabs=[...root.querySelectorAll('a[href*="/tab/"]')].filter(a=>a.pathname.split('/tab/')[0]===location.pathname.split('/tab/')[0].replace(/\/$/,''));
  const tabText=tab=>read(tabs.find(a=>a.pathname.endsWith('/tab/'+tab)));
  const stars=[...root.querySelectorAll('[role=img][aria-label]')].find(e=>/звезд|звёзд|stars/i.test(label(e))&&!e.closest('[data-review-id],a[href*="/maps/place/"]'));
  const labels=[...root.querySelectorAll('[aria-label]')].filter(n=>!n.closest('[data-review-id],a[href*="/maps/place/"]')).map(label);
  const count=dg?tabText('reviews'):labels.find(s=>/^(?:\d[\d\s,]*\s*(?:отзыв|review)|(?:отзывов|reviews):\s*\d)/i.test(s));
  const range=labels.find(s=>/^(диапазон цен|price range):/i.test(s));
  const services=[...root.querySelectorAll('a[href]')].find(a=>/^(Услуги |Открыть список услуг|Services |Menu |Open menu)/i.test(label(a)));
  const reviews=[], ratings=[];
  const branchOnly=!root.querySelector('button[aria-pressed=true]') ||
    ![...root.querySelectorAll('button[aria-pressed=true]')].some(e=>/^все филиалы$/i.test(read(e)));
  const reviewPage=dg && location.pathname.endsWith('/tab/reviews') && branchOnly;
  if(reviewPage){
    for(const row of root.querySelectorAll('._1rowqpjv')){
      const field=row.querySelector('._83kmcy');
      const date=text(row,'._10c0hgu');
      const symbols=row.querySelectorAll('._hf8ayi svg[color]');
      const rating=[...symbols].filter(s=>s.getAttribute('color')==='#ffb81c').length;
      if(date && field?.firstElementChild) reviews.push({text:read(field.firstElementChild),date,
        rating:symbols.length===5 && rating?rating:null,reply:text(row,'._sgs1pz ._1wk3bjs')});
    }
  }
  if(!dg || reviewPage){
    for(const el of root.querySelectorAll('.jftiEf[data-review-id],[itemprop=review]')){
      const body=el.querySelector('.MyEned .wiI7pd,[itemprop=reviewBody]');
      const id=el.getAttribute('data-review-id');
      if(!dg && id && el.querySelector('[role=img][aria-label*="зв"],[role=img][aria-label*="star"]')){
        ratings.push({id,hasText:!!read(body),collapsed:!!el.querySelector('.MyEned button.w8nwRe[aria-expanded=false]')});
      }
      if(!body || body.closest('.CDe7pd'))continue;
      reviews.push({id:el.getAttribute('data-review-id')||'', text:read(body),
        rating:label(el.querySelector('[role=img][aria-label*="зв"],[role=img][aria-label*="star"]')).match(/[1-5]/)?.[0],
        date:text(el,'.rsqaWe,[itemprop=datePublished]'),reply:text(el,'.CDe7pd .wiI7pd,[itemprop=comment]')});
    }
  }
  const offers=[];
  const pricePage=dg && /\/tab\/(prices|services)$/.test(location.pathname);
  if(pricePage){
    let category='';
    for(const el of root.querySelectorAll('._19i46pu,._1lpeuic')){
      if(el.matches('._19i46pu')) category=read(el).split('\n')[0];
      else offers.push({category,name:read(el.firstElementChild),price:read(el.lastElementChild),currency:'RUB'});
    }
  }
  const catalog=!dg && [...root.querySelectorAll('[role=tab][aria-selected=true]')].some(e=>/^(услуги|цены|меню|services|prices|menu)\b/i.test(read(e))||/^(услуги|цены|меню|services|prices|menu)$/i.test(read(e)));
  if(catalog){
    for(const el of root.querySelectorAll('[role=listitem],[role=article],[data-item-id^="menu:"]')){
      if(el.closest('[data-review-id],a[href*="/maps/place/"]'))continue;
      const lines=read(el).split('\n').map(t=>t.trim()).filter(Boolean);
      const money=lines.filter(v=>/₽|руб\.?|RUB/i.test(v));
      if(lines.length>=2 && money.length===1 && money[0]!==lines[0])offers.push({name:lines[0],price:money[0],currency:'RUB'});
    }
  }
  for(const el of root.querySelectorAll('[itemprop=offers],[itemtype$="/Offer"]')){
    if(el.closest('[data-review-id],[itemprop=review],a[href*="/maps/place/"]'))continue;
    const field=key=>el.querySelector('[itemprop='+key+']')?.getAttribute('content')||text(el,'[itemprop='+key+']');
    offers.push({name:field('name')||text(el.closest('[itemtype$="/Product"],[itemtype$="/Service"]'),'[itemprop=name]'),
      price:field('price'),currency:field('priceCurrency')});
  }
  const listCount=reviewPage?[...root.querySelectorAll('div,span')].find(e=>!e.children.length&&!e.closest('._1rowqpjv')&&/^\d[\d\s]*\sотзыв[а-я]*$/i.test(read(e))):null;
  return {offers,reviews,ratings,allBranches:dg&&!branchOnly,title:text(root,'h1'),address:address||text(root,'[itemprop=streetAddress]')||read(geo),
    rating:dg?text(root,'._1pfef7u ._y10azs'):label(stars).match(/[1-5](?:[.,]\d+)?/)?.[0],
    count, listCount:read(listCount), priceCount:tabText('prices'), tabs:tabs.map(a=>a.pathname.split('/').pop()),
    range,services:services?.href,category:text(root,'button[jsaction*="category"]'),
    limited:/ограниченная версия Google Карт|limited version of Google Maps/i.test(read(document.body)),
    schema:[...document.querySelectorAll('script[type="application/ld+json"]')].map(n=>n.textContent)};
}"""


def _number(label):
    value = re.search(r"\d[\d\s,]*", _text(label))
    if value:
        digits = re.sub(r"[,\s]", "", value[0])
        if re.fullmatch(r"0|[1-9]\d{0,8}", digits):
            return json.loads(digits)
    return None


def _product(entry):
    name = " ".join(_text(entry.get("name")).split())
    price = " ".join(_text(entry.get("price")).split())
    amount = r"(?:\d{1,3}(?: \d{3})+|\d+)(?:[.,]\d{1,2})?"
    if not name or len(name) > 120 or not re.fullmatch(
        rf"(?:(?:от|до) )?{amount}(?:\s*(?:₽\s*)?[-–—]\s*{amount})?\s*(?:₽|руб\.?|RUB)?", price, re.I
    ):
        return None
    return dict(name=name, price=price, category=_text(entry.get("category")), currency=_text(entry.get("currency")))


def _extend(page, tab):
    if tab == "reviews" and urlsplit(page.url).hostname != "2gis.ru":
        page.evaluate("""() => document.querySelectorAll(
          '.jftiEf .MyEned button.w8nwRe,.jftiEf .CDe7pd button.w8nwRe'
        ).forEach(b=>{if(/^(ещё|еще|more)$/i.test(b.getAttribute('aria-label')||b.innerText))b.click()})""")
    if tab == "reviews" and urlsplit(page.url).hostname == "2gis.ru":
        more = page.get_by_role("button", name="Загрузить ещё", exact=True)
        if more.count() == 1 and more.is_visible() and more.is_enabled():
            more.click(timeout=4000)
            return
    selector = ("._1rowqpjv,.jftiEf[data-review-id],[itemprop=review]" if tab == "reviews"
                else "._1lpeuic,[itemprop=offers],[role=listitem],[data-item-id^='menu:']")
    page.evaluate("""selector=>{const rows=document.querySelectorAll(selector);
                     if(rows.length)rows[rows.length-1].scrollIntoView({block:'end'})}""",selector)


def _coverage(overview, reviews, products, list_count, expected, price_range, services):
    count = overview.get("reviews_count")
    overview["reviews_collected"] = len(reviews)
    overview["reviews_status"] = "partial" if reviews else "unconfirmed"
    if list_count is not None:
        overview["reviews_list_count"] = list_count
    if reviews and count == len(reviews) and list_count in (None, count):
        overview["reviews_status"] = "complete"
    overview["catalog_status"] = "observed" if products else "unconfirmed"
    if expected is not None:
        overview["catalog_expected"] = expected
        if products and len(products) != expected:
            overview["catalog_status"] = "partial"
    if _text(price_range):
        overview["reported_price_range"] = price_range
    if _text(services).startswith("https://"):
        overview["services_link"] = services


def _open_firm_tab(page, source, ref):
    # Keep the current firm's page and loaded data when the site offers a real link.
    target = urlsplit(source).path
    link = page.locator('a[href="' + target + '"]')
    if link.count() != 1:
        _go(page, source, ref)
        return
    link.click(timeout=4500)
    page.wait_for_timeout(1500)
    _check(page, ref)


def _collect(page, ref):
    provider, key, base = ref
    started = datetime.now(timezone.utc).isoformat()
    _go(page, base + ("&hl=ru" if provider == "google_maps" else ""), ref)
    if provider == "google_maps":
        page.locator('[data-item-id="address"]').first.wait_for(timeout=10000)
    _check(page, ref)
    first = page.evaluate(_DOM)
    _check(page, ref)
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
        count = _number(first["count"])
    if count is not None:
        count = json.loads(str(count)) if re.fullmatch("0|[1-9][0-9]*", str(count)) else None
    if rating is not None:
        value = str(rating).replace(",",".")
        rating = json.loads(value) if re.fullmatch(r"[1-4](?:\.\d+)?|5(?:\.0+)?",value) else None
    return _read_sections(page, ref, first, title, address, rating, count, started)


def _read_sections(page, ref, first, title, address, rating, count, started):
    from playwright.sync_api import Error
    provider, key, base = ref
    store, products, sources = {}, {}, [base]
    ratings, expanded = set(), set()
    problems = {}
    # Signed-out Maps may show only the summary. Do not equate this with zero.
    if first["limited"]:
        problems["overview"] = "limited_view"
    expected = _number(first.get("priceCount"))
    list_count = None
    deadline = time.monotonic() + 150

    def consume(dom, source):
        nonlocal list_count, expected
        if dom.get("allBranches"):
            raise ValueError("branch_mismatch")
        for item in dom.get("ratings", []):
            if item.get("id"):
                ratings.add(item["id"])
                if item.get("hasText") and not item.get("collapsed"):
                    expanded.add(item["id"])
        list_count = _number(dom.get("listCount")) or list_count
        expected = _number(dom.get("priceCount")) or expected
        obj = _schema(dom['schema'], ref) if provider == "2gis" else {}
        for row in [*_offers(obj), *dom.get("offers", [])]:
            offer = _product(row)
            if offer:
                products[offer['name'],offer['category'],offer['price']] = offer
        for entry in dom['reviews'] or _items(obj.get('review')):
            _review(store,ref,entry,source)

    consume(first, base)
    for tab in ("prices", "services", "reviews"):
        if time.monotonic() >= deadline:
            break
        try:
            if provider == "2gis":
                if tab not in first.get("tabs", []):
                    continue
                source = base + "/tab/" + tab
                _open_firm_tab(page, source, ref)
                if urlsplit(page.url).path.rstrip("/") != urlsplit(source).path:
                    problems[tab] = "tab_unavailable"
                    continue
                sources.append(source)
            else:
                if tab == "services" or first["limited"]:
                    continue
                pattern = r"^(отзывы|reviews)" if tab == "reviews" else r"^(услуги|цены|services|prices|меню|menu)(?:\s|$)"
                target = page.get_by_role("tab", name=re.compile(pattern, re.I))
                if target.count() != 1:
                    continue
                target.click(timeout=4500)
                page.wait_for_timeout(1200)
                _check(page, ref)
                if target.get_attribute("aria-selected") != "true":
                    continue
                source = base
            idle = 0
            while idle < 3 and time.monotonic() < deadline:
                _check(page, ref)
                before = len(store), len(products), len(ratings), len(expanded)
                dom = page.evaluate(_DOM)
                _check(page, ref)
                if provider == "2gis" and urlsplit(page.url).path.rstrip("/") != urlsplit(source).path:
                    problems[tab] = "tab_unavailable"
                    break
                consume(dom, source)
                idle = idle + 1 if before == (len(store), len(products), len(ratings), len(expanded)) else 0
                if tab != "reviews" and expected and len(products) >= expected:
                    break
                if idle >= 3:
                    break
                _extend(page, tab)
                page.wait_for_timeout(1300)
        except ValueError as exc:
            if str(exc) not in {"access_check", "page_unavailable"}:
                raise
            problems[tab] = str(exc)
            if str(exc) == "access_check":
                if not products and not store:
                    raise
                break
        except Error:
            # Revalidate identity before retaining any previous tab's results.
            try:
                _check(page, ref)
            except ValueError as exc:
                if str(exc) != "access_check" or not (store or products):
                    raise
                problems[tab] = "access_check"
                break
            problems[tab] = "tab_unavailable"
    if time.monotonic() >= deadline:
        problems["collection"] = "time_limit"
    reviews = list(store.values())
    overview = dict(org_id=key, provider=provider, title=title, address=address, rating=rating, reviews_count=count,
                    limited_view=first["limited"], observed_at=started, source_urls=sources)
    _coverage(overview, reviews, list(products.values()), list_count, expected, first.get("range"), first.get("services"))
    if ratings:
        overview["ratings_observed"] = len(ratings)
        text_ids = ratings.intersection(store)
        overview["ratings_without_text"] = len(ratings) - len(text_ids)
        if count == len(ratings) and text_ids == expanded and len(store) == len(text_ids) and not problems:
            overview["reviews_status"] = "complete"
        elif text_ids - expanded:
            overview["reviews_status"] = "partial"
    if problems:
        overview["collection_issues"] = problems
        if "reviews" in problems or "collection" in problems:
            overview["reviews_status"] = "partial" if reviews else "unconfirmed"
    if reviews:
        overview["review_snapshot"] = dict(observed_at=started,source_url=reviews[0]["source_url"],items=reviews)
    return dict(title=title,title_or_name=title,address=address,rating=rating,reviews_count=count,
                categories=[first["category"]] if first["category"] else [],url=base,overview=overview,
                observed_at=started,sources=sources,products=list(products.values()),reviews=reviews)


def normalize_visible_card(capture, expected_url, observed_at):
    """Normalize an operator's visible-page export. No navigation or database writes."""
    ref = identity(expected_url)
    if not ref or identity(capture.get("url")) != ref or capture.get("key") != ref[1]:
        raise ValueError("branch_mismatch")
    provider, key, base = ref
    stamp = datetime.fromisoformat(observed_at)
    if stamp.tzinfo is None:
        raise ValueError("missing_timezone")
    title, address = _text(capture.get("title")), _text(capture.get("address"))
    if not title or not address or not isinstance(capture.get("reviews"), list):
        raise ValueError("branch_unconfirmed")
    sources = [base]
    expected = list_count = None
    if provider == "2gis":
        if capture.get("branchOnly") is not True:
            raise ValueError("branch_mismatch")
        links = {url: label for label, url in capture.get("tabs", []) if identity(url) == ref}
        if base + "/tab/reviews" not in links:
            raise ValueError("branch_unconfirmed")
        if capture.get("offers"):
            if base + "/tab/prices" not in links:
                raise ValueError("unconfirmed_prices")
            sources.append(base + "/tab/prices")
        sources.append(base + "/tab/reviews")
        expected = _number(links.get(base + "/tab/prices"))
        count = _number(links[sources[-1]])
        list_count = _number(capture.get("listCount"))
    else:
        if identity(capture.get("visibleUrl")) != ref:
            raise ValueError("branch_mismatch")
        count = _number(capture.get("count"))
    rating_match = re.fullmatch(r"([1-4](?:[.,]\d+)?|5(?:[.,]0+)?)(?:-звездочные| stars)?", _text(capture.get("rating")))
    rating = json.loads(rating_match[1].replace(",", ".")) if rating_match else None
    reviews, products = {}, {}
    for entry in _items(capture["reviews"]):
        _review(reviews, ref, entry, sources[-1])
    for row in _items(capture.get("offers")):
        product = _product(row)
        if product:
            products[product["name"], product["category"], product["price"]] = product
    texts = list(reviews.values())
    offers = list(products.values())
    if not texts and not offers:
        raise ValueError("empty_capture")
    overview = dict(org_id=key, provider=provider, title=title, address=address, rating=rating, reviews_count=count,
                    observed_at=observed_at, source_urls=sources, origin="public_branch_visible_browser")
    _coverage(overview, texts, offers, list_count, expected, capture.get("range"), capture.get("services"))
    if provider == "google_maps":
        observed = capture.get("ratings")
        if not isinstance(observed, int) or isinstance(observed, bool) or observed < len(capture["reviews"]):
            raise ValueError("invalid_ratings")
        overview.update(ratings_observed=observed, ratings_without_text=observed-len(capture["reviews"]))
        complete = observed == count and len(texts) == len(capture["reviews"]) and capture.get("remaining") == 0
        overview["reviews_status"] = "complete" if complete else "partial"
    if texts:
        overview["review_snapshot"] = dict(observed_at=observed_at, source_url=sources[-1], items=texts)
    return dict(title=title, title_or_name=title, url=base, address=address, rating=rating, reviews_count=count,
                overview=overview, observed_at=observed_at, sources=sources, products=offers, reviews=texts)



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
