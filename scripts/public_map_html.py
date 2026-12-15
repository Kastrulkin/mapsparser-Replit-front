"""Offline extraction from public map pages and company websites."""
import html
import json
import re
from urllib.parse import parse_qs, unquote, urlsplit

from plan_registry_refresh import identify


def direct(url):
    if not isinstance(url, str) or len(url) > 3000 or '\\' in url:
        return None
    try:
        parts = urlsplit(html.unescape(url))
        if parts.scheme not in ('http', 'https') or not parts.hostname or parts.netloc != parts.hostname:
            return None
        host = parts.hostname.removeprefix('www.')
        path = parts.path
        if host in ('yandex.ru','yandex.com','yandex.kz','yandex.by','maps.yandex.ru'):
            keys = set()
            found = re.fullmatch(r'/(?:profile|maps-reviews-widget|maps-reviews|maps/(?:\d+/[^/]+/)?org(?:/[^/]+)?)/([1-9]\d{6,14})(?:/(?:reviews|menu|photos|gallery|prices|features|panorama))?/?',path)
            if found:
                keys.add(found[1])
            plain = identify(url)
            if plain:
                keys.add(plain[1])
            if re.match(r'^/(?:maps|map-widget)(?:/|$)',path):
                args = parse_qs(parts.query)
                if 'ol' in args and args['ol'] != ['biz']:
                    return None
                keys.update(args.get('oid',[]))
                for uri in args.get('uri',[]):
                    keys.update(re.findall(r'ymapsbm1://org\?oid=(\d+)',unquote(uri)))
            if len(keys)==1:
                key=next(iter(keys))
                if re.fullmatch('[1-9][0-9]{6,14}',key):
                    return ('yandex',key,'https://yandex.ru/maps/org/'+key+'/')
            return None
        if host=='2gis.ru':
            m=re.fullmatch(r'/(?:([a-z_-]+)/)?firm/([1-9]\d{8,19})(?:/(?:tab/[a-z_-]+|[\d.,-]+))?/?',path)
            if m:
                region=(m[1]+'/') if m[1] else ''
                return ('2gis',m[2],'https://2gis.ru/'+region+'firm/'+m[2])
        if host in ('google.com','google.ru','maps.google.com','maps.google.ru') and path.startswith('/maps'):
            return identify(url.replace('://maps.google.ru/', '://google.ru/'))
    except (ValueError, UnicodeError):
        return None
    return None


def website_cards(raw):
    text=html.unescape(raw.replace(r'\/','/').replace(r'\u0026','&').replace(r'\u002F','/'))
    if '%2f' in text.lower():
        text=unquote(text)
    found={}
    for hit in re.finditer(r"""(?i)(?:https?:)?//(?:(?:www|maps)\.)?(?:yandex\.(?:ru|com|by|kz)|2gis\.ru|google\.(?:ru|com))/[^\s<>"'\\]{3,1600}""",text):
        url=hit[0].rstrip(');,')
        if url.startswith('//'):
            url='https:'+url
        card=direct(url)
        if card:
            site,key,canonical=card
            found[site,key]=dict(provider=site,external_id=key,url=canonical)
        if len(found)>=40:
            break
    return list(found.values())


def yandex_page(raw):
    """Only the visible result list and the businesses in a selected building."""
    block=re.search(r"""<script\b[^>]*\bclass=["']state-view["'][^>]*>(.*?)</script>""",raw,re.S)
    if not block:
        return None
    state=json.loads(block[1])
    cards={}
    for panel in state.get('stack') or []:
        for field in ('results','response'):
            listing=panel.get(field)
            if not isinstance(listing,dict):
                continue
            for entry in listing.get('items') or []:
                if not isinstance(entry,dict):
                    continue
                tenants=entry.get('businesses') or {}
                for item in [entry]+(tenants.get('items',[]) if isinstance(tenants,dict) else []):
                    if not isinstance(item,dict) or item.get('type')!='business':
                        continue
                    key=str(item.get('id',''))
                    if not re.fullmatch(r'[1-9]\d{6,14}',key) or item.get('uri')!='ymapsbm1://org?oid='+key:
                        continue
                    name=item.get('title') or ''
                    address=item.get('address') or item.get('fullAddress') or ''
                    if not name or not address:
                        continue
                    url='https://yandex.ru/maps/org/'+key+'/'
                    cards[key]=dict(provider='yandex',external_id=key,url=url,source=url,
                        title=name+', '+address, name=name, address=address,
                        full_address=item.get('fullAddress') or '', coordinates=item.get('coordinates'),
                        status=item.get('status'), closed=bool(re.search('closed|moved|removed|inactive',str(item.get('status')),re.I) or
                                    item.get('closed') or item.get('permanentClosed') or
                                    item.get('temporarilyClosed') or item.get('closedStatus')))
    return list(cards.values())
