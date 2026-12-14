"""Read a first result from the public overview of the confirmed Yandex card."""

import re
from urllib.parse import parse_qs, urlsplit

from services.registration_business_lookup import _map_identity


_OVERVIEW_FIELDS = """() => {
    const first = (selectors) => {
        for (const selector of selectors) {
            const node = document.querySelector(selector);
            const value = node && (node.getAttribute('content') || node.innerText);
            if (value?.trim()) return value.trim();
        }
        return '';
    };
    return {
        heading: first(['h1.orgpage-header-view__header', 'h1[itemprop="name"]',
                        '.orgpage-header-view__header-wrapper h1', '.business-title-view',
                        '.card-title-view__title']),
        document_title: document.title,
        address: first(['meta[property="business:contact_data:street_address"]',
                        '.orgpage-header-view__address', '.business-contacts-view__address-link',
                        '.business-contacts-view__address']),
        category: first(['.orgpage-header-view__categories', '.business-categories-view']),
        rating: first(['[itemprop="ratingValue"]', '.business-rating-badge-view__rating-text',
                       '.business-summary-rating-badge-view__rating']),
        review_count: first(['[itemprop="reviewCount"]']),
        review_label: first(['.tabs-select-view__title._name_reviews',
                             '.business-rating-badge-view__reviews-count',
                             '.business-summary-rating-badge-view__reviews-count'])
    };
}"""


def read_overview(page, expected_org_id):
    before = page.url
    if not _matches_overview(before, expected_org_id):
        return {}
    fields = page.evaluate(_OVERVIEW_FIELDS)
    if not _matches_overview(page.url, expected_org_id):
        return {}
    return normalize_overview(fields)


def _matches_overview(url, expected_org_id):
    identity = _map_identity(url)
    if not identity or identity[0] != expected_org_id:
        return False
    return urlsplit(url).path.rstrip("/").rsplit("/", 1)[-1] == expected_org_id


def normalize_overview(fields):
    title = " ".join(fields.get("heading", "").split())
    address = " ".join(fields.get("address", "").split())
    category = " ".join(fields.get("category", "").split())
    # Yandex's overview title contains the organization, rubric and full address.
    document_title = re.split(r"\s+[—–-]\s+Яндекс\s*Карты\s*$", fields.get("document_title", ""), maxsplit=1)
    if len(document_title) == 2:
        text = document_title[0].strip()
        if title and text.casefold().startswith((title + ", ").casefold()):
            document_category, _, document_address = text[len(title) + 2:].partition(", ")
        else:
            document_title, _, remainder = text.partition(", ")
            document_category, _, document_address = remainder.partition(", ")
            title = title or document_title
        address = address or document_address
        category = category or document_category

    if not title or not address or title.casefold() in {"untitled", "яндекс карты"}:
        return {}

    rating = fields.get("rating", "").strip().replace(",", ".")
    if not re.fullmatch(r"(?:[1-4](?:\.\d+)?|5(?:\.0+)?|0\.\d+)", rating):
        rating = ""
    review_count = re.sub(r"\s+", "", fields.get("review_count", ""))
    label = " ".join(fields.get("review_label", "").casefold().split())
    if label in {"нет отзывов", "отзывов нет"}:
        review_count = "0"
    elif not re.fullmatch(r"[0-9]+", review_count):
        match = re.fullmatch(
            r"(?:отзывы\s*([0-9][0-9 ]*)|([0-9][0-9 ]*)\s*отзыв(?:а|ов)?)", label
        )
        review_count = re.sub(r"\s+", "", match.group(1) or match.group(2)) if match else ""
    overview = {"title": title, "address": address, "rating": rating}
    if review_count:
        overview["reviews_count"] = int(review_count)
    return {
        **overview,
        "title_or_name": title,
        "categories": [category] if category else [],
        "overview": overview,
        "registration_overview_verified": True,
    }


def read_catalog(page, parser):
    """Read only the public price tab of the confirmed organization."""
    org_id = parser.org_id
    if not _matches_overview(page.url, org_id):
        return {}
    tab = page.locator('.tabs-select-view__title:visible').filter(
        has_text=re.compile(r'^\s*(?:Цены|Услуги|Товары(?: и услуги)?|Меню|Прайс)\s*\d*\s*$', re.I))
    if not tab.count():
        return {}
    tab.first.click(timeout=6000)
    page.wait_for_timeout(2500)
    for _ in range(5):
        page.evaluate("""() => {
            for (const el of document.querySelectorAll('.scroll__container')) {
                if (el.clientHeight && el.scrollHeight > el.clientHeight) el.scrollTop = el.scrollHeight;
            }
        }""")
        page.wait_for_timeout(650)
    identity = _map_identity(page.url)
    if not identity or identity[0] != org_id:
        return {}
    return {'org_id': org_id, 'products': confirmed_products(parser)}


def confirmed_products(parser):
    """Map search also returns nearby ads. Never rank candidate lists by size."""
    for url, response in reversed(list(parser.api_responses.items())):
        parsed = urlsplit(url)
        if (parsed.scheme != 'https' or parsed.hostname not in ('yandex.ru', 'yandex.com', 'yandex.kz')
                or parsed.path != '/maps/api/search'
                or parse_qs(parsed.query).get('business_oid') != [parser.org_id]):
            continue
        body = response.get('data')
        data = body.get('data') if isinstance(body, dict) else None
        results = data.get('items') if isinstance(data, dict) else None
        if not isinstance(results, list):
            continue
        for org in results:
            if not isinstance(org, dict) or str(org.get('id')) != parser.org_id:
                continue
            full = org.get('fullObjects')
            if not isinstance(full, dict) or not isinstance(full.get('categories'), list):
                continue
            # topObjects is a repeat of featured services. Other objects can
            # include paid placements, even on the correct organization page.
            products = []
            for group in full['categories']:
                if not isinstance(group, dict) or not isinstance(group.get('categoryItems'), list):
                    continue
                items = parser._extract_products_from_api({'categoryItems': group['categoryItems']})
                for item in parser._filter_products_quality(items):
                    if not item.get('category'):
                        item['category'] = group.get('name') or group.get('title') or ''
                    products.append(item)
            if products:
                return products
    return []
