"""Price observations from individual price-list rows and service cards."""
import re

AMOUNT = r'(?:[0-9]{1,3}(?: [0-9]{3})+|[0-9]{1,9})(?:[.,][0-9]{1,2})?'
PRICE = re.compile(
    rf'(?:(от|до) )?({AMOUNT})(?:\s*[-–—]\s*({AMOUNT}))?\s*'
    r'(₽|руб\.?|рубль|рубля|рублей|RUB|EUR|€|USD)', re.I)
HEADINGS = ('h2', 'h3', 'h4', 'h5', 'h6')


def amount(value):
    value = value.replace(' ', '').replace(',', '.')
    return float(value) if '.' in value else int(value)


def price_fields(text):
    if not isinstance(text, str) or len(text) > 100:
        return {}
    text = ' '.join(text.split())
    match = PRICE.fullmatch(text)
    if not match:
        return {}
    qualifier, first, last, symbol = match.groups()
    if qualifier and last:
        return {}

    low, high = amount(first), amount(last or first)
    if low > high:
        return {}
    qualifier = (qualifier or '').lower()
    currency = {'€': 'EUR', 'EUR': 'EUR', 'USD': 'USD'}.get(symbol.upper(), 'RUB')
    return {'price_text': text, 'price_min': None if qualifier == 'до' else low,
            'price_max': None if qualifier == 'от' else high, 'currency': currency}


def schema_price(item):
    offer = item.get('offers')
    if isinstance(offer, list) and len(offer) == 1:
        offer = offer[0]
    if not isinstance(offer, dict):
        return {}
    currency = offer.get('priceCurrency')
    if not isinstance(currency, str) or not re.fullmatch(r'[A-Z]{3}', currency):
        return {}
    low = offer.get('lowPrice', offer.get('price'))
    high = offer.get('highPrice', offer.get('price'))
    if low is None or high is None:
        return {}
    if not all(re.fullmatch(AMOUNT, str(value)) for value in (low, high)):
        return {}
    minimum, maximum = amount(str(low)), amount(str(high))
    if minimum > maximum:
        return {}
    value = str(low) if minimum == maximum else f'{low} – {high}'
    return {'price_text': f'{value} {currency}', 'currency': currency,
            'price_min': minimum, 'price_max': maximum}


def price_identity(text):
    fields = price_fields(text)
    if fields:
        return fields['price_min'], fields['price_max'], fields['currency']
    return text


def visible_prices(soup):
    for row in soup.find_all('tr', limit=400):
        cells = row.find_all(['td', 'th'], recursive=False)
        if len(cells) == 2:
            fields = price_fields(cells[1].get_text(' ', strip=True))
            if fields:
                yield cells[0].get_text(' ', strip=True), fields

    for heading in soup.find_all(HEADINGS, limit=400):
        block = heading.parent
        for _ in range(3):
            if not block or block.name in ('body', 'html', 'main', 'table', 'tr', '[document]'):
                break
            if len(block.find_all(HEADINGS, limit=2)) != 1:
                break
            strings = list(block.stripped_strings)
            if sum(map(len, strings)) > 1500:
                break
            # Keep ranges split across inline tags together. Only accept one
            # unambiguous price in the card, including a standalone text node.
            matches = []
            covered = set()
            for node in block.find_all(['span', 'p', 'li', 'div', 'strong', 'b', 'small', 's', 'del']):
                if any(id(parent) in covered for parent in node.parents):
                    continue
                fields = price_fields(node.get_text(' ', strip=True))
                if fields:
                    covered.add(id(node))
                if fields and fields not in matches:
                    matches.append(fields)
            if not matches:
                matches = [fields for value in strings if (fields := price_fields(value))]
            if matches:
                if len(matches) == 1:
                    yield heading.get_text(' ', strip=True), matches[0]
                break
            block = block.parent
