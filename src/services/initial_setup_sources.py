"""Bounded public observations for initial setup, using the existing readers."""
import json
import logging
import re
from datetime import datetime, timezone
from urllib.error import HTTPError as UrllibHTTPError
from urllib.parse import parse_qsl, urlencode, urljoin, urlsplit, urlunsplit

from bs4 import BeautifulSoup
from services.initial_setup_prices import price_identity, schema_price, visible_prices, price_fields
from urllib3.exceptions import HTTPError

from core import outbound_network
from services import initial_setup_photos, map_card_initial_audit, website_seo_audit


logger = logging.getLogger(__name__)

SOCIALS = {
    't.me': 'telegram', 'telegram.me': 'telegram', 'vk.com': 'vk', 'vk.ru': 'vk',
    'm.vk.com': 'vk', 'm.vk.ru': 'vk',
    'instagram.com': 'instagram', 'facebook.com': 'facebook', 'wa.me': 'whatsapp',
    'whatsapp.com': 'whatsapp', 'youtube.com': 'youtube', 'youtu.be': 'youtube', 'tiktok.com': 'tiktok',
}
TELEGRAM_CHANNEL_HINT = 'Пришлите публичную ссылку на канал Telegram вида https://t.me/имя_канала.'


class TelegramChannelLinkRequired(ValueError):
    pass


def clean(value, limit=500):
    return ' '.join(str(value or '').split())[:limit] if isinstance(value, (str, int, float)) else ''


def source_url(value):
    if not isinstance(value, str):
        raise ValueError('Укажите публичную ссылку.')
    try:
        parsed = urlsplit(value.strip())
        domain = (parsed.hostname or '').lower().rstrip('.')
        port = parsed.port
    except ValueError:
        raise ValueError('Укажите публичную ссылку.') from None
    if (parsed.scheme not in ('http', 'https') or parsed.username or parsed.password or port not in (None, 80, 443)
            or not re.fullmatch(r'[a-z0-9-]+(?:\.[a-z0-9-]+)+', domain)
            or domain.endswith(('.local', '.localhost')) or re.fullmatch(r'[0-9.]+', domain)
            or len(value) > 1500 or re.search(r'[\s\\]', str(value))):
        raise ValueError('Укажите публичную ссылку вида https://example.com.')
    host = domain.removeprefix('www.')
    query = urlencode([(k, v) for k, v in parse_qsl(parsed.query) if k in ('cid', 'query_place_id', 'place_id', 'id')])
    url = urlunsplit((parsed.scheme, domain, parsed.path.rstrip('/') or '/', query, ''))
    maps = (
        ('yandex', ('yandex.ru', 'yandex.com', 'yandex.kz', 'yandex.com.tr', 'yandex.eu', 'ya.ru'), '/maps'),
        ('2gis', ('2gis.ru', '2gis.com', '2gis.kz', '2gis.am', '2gis.ae', '2gis.kg'), ''),
        ('google', ('google.com', 'google.ru', 'google.am', 'google.co.th'), '/maps'),
    )
    for provider, domains, path in maps:
        if (host in domains and parsed.path.startswith(path)) or (
            provider == 'google' and host in ('maps.app.goo.gl', 'maps.google.com', 'goo.gl')
        ):
            return 'map', provider, url
    if host in SOCIALS:
        platform = SOCIALS[host]
        if platform == 'telegram':
            slug = parsed.path.removeprefix('/s/').strip('/').split('/')[0]
            if not re.fullmatch(r'[A-Za-z0-9_]{5,32}', slug) or slug.lower() in ('share', 'login', 'proxy', 'joinchat'):
                raise TelegramChannelLinkRequired(TELEGRAM_CHANNEL_HINT)
            url = 'https://t.me/' + slug.lower()
        return 'social', platform, url
    return 'website', 'website', url


def automatic_source_allowed(provider, url):
    """Contacts, embeds, and redirects are not public company feeds."""
    slug = urlsplit(url).path.strip('/').casefold()
    if provider == 'telegram':
        return not (slug.isdigit() or slug.endswith('_bot') or slug == 'joinchat')
    if provider == 'vk':
        return not (slug in {'away.php', 'video_ext.php'} or
                    re.fullmatch(r'id[0-9]+|(?:topic|video|photo|wall)-?[0-9]+(?:_[0-9]+)?', slug))
    return True


def dated(text, url):
    return {'text': text, 'url': url, 'observed_at': datetime.now(timezone.utc).isoformat()}


BUSINESS_SCHEMA_TYPES = {
    'Organization', 'LocalBusiness', 'AutomotiveBusiness', 'AutoRepair', 'AutoDealer',
    'Store', 'Restaurant', 'CafeOrCoffeeShop', 'FoodEstablishment', 'HealthAndBeautyBusiness',
    'BeautySalon', 'HairSalon', 'Dentist', 'MedicalBusiness', 'ProfessionalService',
    'LodgingBusiness', 'Hotel', 'SportsActivityLocation', 'EntertainmentBusiness',
    'EducationalOrganization', 'School', 'Corporation',
}


def _structured_items(soup):
    for tag in soup.select('script[type="application/ld+json"]')[:20]:
        try:
            value = json.loads(tag.string or tag.get_text())
        except (ValueError, RecursionError):
            continue
        nodes = value if isinstance(value, list) else [value]
        for node in nodes[:50]:
            if isinstance(node, dict):
                yield node
                graph = node.get('@graph')
                if isinstance(graph, list):
                    yield from (item for item in graph[:50] if isinstance(item, dict))


def _schema_types(item):
    value = item.get('@type')
    values = value if isinstance(value, list) else [value]
    return {entry.rsplit('/', 1)[-1] for entry in values if isinstance(entry, str)}


def _profile_rows(url, **fields):
    return [{'field': field, **dated(value, url)} for field, raw in fields.items()
            if (value := clean(raw, 250))]


def _business_profile(soup, url):
    rows = []
    items = _structured_items(soup)
    for item in items:
        if not (_schema_types(item) & BUSINESS_SCHEMA_TYPES):
            continue
        address = item.get('address')
        city = ''
        if isinstance(address, dict):
            city = clean(address.get('addressLocality'), 120)
            address = ', '.join(part for field in ('postalCode', 'addressRegion', 'addressLocality', 'streetAddress')
                                if (part := clean(address.get(field), 160)))
        rows.extend(_profile_rows(url, name=item.get('name'), address=address, city=city))
        if len(rows) >= 20:
            break
    return rows[:20]


def read_website(url):
    from services.contact_intelligence_service import collect_public_website_intelligence

    facts, catalog, pages, links = [], [], [], {}
    audit_inputs = {}
    business_profile = []
    evidence = []
    requested = urlsplit(url)
    page_limit = 1 if requested.path.strip('/') or requested.query else 3
    requested_host = (requested.hostname or '').removeprefix('www.')

    blocked_pages = []

    def visit(page, html):
        if (urlsplit(page).hostname or '').removeprefix('www.') != requested_host:
            return
        soup = BeautifulSoup(html, 'html.parser')
        title = clean(soup.title.get_text(' ', strip=True) if soup.title else '', 200).casefold()
        if title.rstrip('.!') in {'доменное имя временно заблокировано', 'domain has been assigned'}:
            blocked_pages.append(page)
            return
        pages.append(page)
        if len(audit_inputs) < page_limit:
            audit_inputs.setdefault(page, html)
        for anchor in soup.find_all('a', href=True, limit=800):
            try:
                target = urljoin(page, anchor['href'])
                if (urlsplit(target).hostname or '').removeprefix('www.') not in SOCIALS:
                    continue
                kind, provider, link = source_url(target)
            except ValueError:
                continue
            if kind == 'social' and automatic_source_allowed(provider, link):
                links.setdefault(link, {'kind': kind, 'provider': provider, 'url': link, 'found_on': page})
        description = soup.find('meta', attrs={'name': 'description'}) or soup.find('meta', attrs={'property': 'og:description'})
        if description and len(facts) < 6:
            content = clean(description.get('content'), 700)
            if content and not any(fact['text'] == content for fact in facts):
                facts.append(dated(content, page))
        if len(business_profile) < 20:
            page_profile = _business_profile(soup, page)
            site_name = soup.find('meta', attrs={'property': 'og:site_name'})
            if site_name and not any(row['field'] == 'name' for row in page_profile):
                page_profile.extend(_profile_rows(page, name=site_name.get('content')))
            business_profile.extend(page_profile)
        page_start = len(catalog)
        for item in _structured_items(soup):
            if len(catalog) >= 2000:
                break
            if _schema_types(item) & {'Service', 'Product', 'MenuItem'}:
                name = clean(item.get('name'), 240)
                if name:
                    catalog.append({'name': name, 'description': clean(item.get('description'), 900), 'url': page, **schema_price(item)})

        for hidden in soup.select('script,style,noscript,svg,form'):
            hidden.decompose()
        for raw_name, price in visible_prices(soup):
            name = clean(raw_name, 240)
            if not name or not any(char.isalpha() for char in name):
                continue
            existing = [row for row in catalog[page_start:] if row['name'].casefold() == name.casefold()]
            if any(price_identity(row['price_text']) == price_identity(price['price_text']) for row in existing if row.get('price_text')):
                continue
            row = next((entry for entry in existing if not entry.get('price_text')), None)
            if row is None:
                if len(catalog) >= 2000:
                    continue
                row = {'name': name, 'description': '', 'url': page}
                catalog.append(row)
            row.update(price)
        text = clean(soup.get_text(' ', strip=True), 6000)
        if text:
            evidence.append({'url': page, 'text': text})

    contacts, _, _ = collect_public_website_intelligence(url, observe_page=visit,
        page_hints=('service', 'услуг', 'price', 'прайс', 'цен', 'tseny', 'catalog', 'каталог'))
    if not pages and blocked_pages:
        return {'status': 'unavailable', 'note': 'По адресу сайта открывается служебная страница хостинга.'}
    if not pages:
        return {'status': 'unavailable', 'note': 'Сайт не удалось прочитать. Можно проверить ссылку и повторить.'}
    values = []
    for row in contacts:
        page = row.get('source_url') or ''
        if page not in pages or row.get('owner_type') == 'person':
            continue
        value = row.get('value') or row.get('normalized_value') or row.get('raw_value')
        contact = row.get('contact_type')
        if contact in ('phone', 'email') and clean(value, 250):
            values.append({'field': 'contact_' + contact, **dated(clean(value, 250), page)})
        elif isinstance(value, str) and value.startswith(('https://', 'http://')):
            try:
                kind, provider, link = source_url(value)
            except ValueError:
                continue
            if kind == 'social' and automatic_source_allowed(provider, link):
                links.setdefault(link, {'kind': kind, 'provider': provider, 'url': link, 'found_on': page})
    audit = website_seo_audit.audit_pages([{'url': page, 'html': html} for page, html in audit_inputs.items()])
    return {'status': 'ready', 'note': 'Сайт прочитан.', 'facts': facts, 'catalog': catalog,
            'profile': [*values[:20], *business_profile[:20]], 'links': list(links.values())[:15], 'website_audit': audit, 'evidence': evidence[:6]}


VK_HOSTS = {'vk.ru', 'vk.com', 'm.vk.ru', 'm.vk.com'}
VK_RESERVED_PATHS = {'feed', 'login', 'im', 'join', 'signup', 'search', 'groups', 'away', 'captcha', 'challenge'}
VK_NUMERIC_GROUP = re.compile(r'(?:club|public)(\d+)')


def _vk_page(url):
    try:
        kind, provider, normalized = source_url(url)
    except ValueError:
        return None
    parsed = urlsplit(normalized)
    host = parsed.hostname.removeprefix('www.')
    if (kind, provider) != ('social', 'vk') or host not in VK_HOSTS:
        return None
    slug = parsed.path.strip('/').lower()
    if (not re.fullmatch(r'[a-z0-9_.-]{3,64}', slug) or slug in VK_RESERVED_PATHS
            or re.match(r'^(?:id\d+$|(?:wall|photo|video|market|topic)-?\d)', slug)):
        return None
    return f'https://{host}/{slug}', slug


def _read_vk(url):
    from html import escape

    from services.contact_intelligence_service import _decode_website_html, extract_contacts_from_html

    diagnostics = []

    def unavailable(note):
        logger.warning('Initial setup VK read unavailable: %s; responses=%s', note, json.dumps(diagnostics, ensure_ascii=False))
        return {'status': 'unavailable', 'note': note, 'diagnostics': diagnostics}


    page = _vk_page(url)
    if not page:
        return {'status': 'link_only', 'note': 'Для чтения VK нужна прямая ссылка на публичное сообщество.'}
    target, slug = page
    requested_group = VK_NUMERIC_GROUP.fullmatch(slug)
    accepted_slugs = {slug}
    visited = set()

    def numeric_alias(candidate):
        group = VK_NUMERIC_GROUP.fullmatch(candidate)
        return bool(group and (not requested_group or group[1] == requested_group[1]))

    headers = {'User-Agent': 'LocalOS Contact Intelligence/1.0 (+https://localos.pro)', 'Accept': 'text/html'}
    try:
        for _ in range(3):
            visited.add(target)
            response = outbound_network.public_pinned_get(target, headers=headers, timeout=8)
            diagnostics.append({'url': target, 'http_status': response.status_code,
                                'content_type': clean(response.headers.get('content-type'), 100),
                                'bytes': len(response.body)})
            if not 300 <= response.status_code < 400:
                break
            location = response.headers.get('location')
            redirect = _vk_page(urljoin(target, location)) if location else None
            if not redirect or redirect[0] in visited:
                return unavailable('VK перенаправил запрос за пределы публичной страницы сообщества.')
            # VK may redirect its public vanity URL to the community's numeric URL.
            if target == page[0] and numeric_alias(redirect[1]):
                accepted_slugs.add(redirect[1])
            if redirect[1] not in accepted_slugs:
                return unavailable('VK перенаправил запрос на другую страницу. Проверьте ссылку.')
            target = redirect[0]
        if response.status_code != 200:
            return unavailable(f'VK не вернул страницу сообщества (HTTP {response.status_code}).')
        content_type = response.headers.get('content-type', '')
        if 'text/html' not in content_type.lower() or len(response.body) > 1_000_000:
            return unavailable('Ответ VK имеет неподдерживаемый формат или слишком большой размер.')
    except (HTTPError, OSError, ValueError):
        return unavailable('Сервер LocalOS не смог установить соединение с VK.')

    soup = BeautifulSoup(_decode_website_html(response.body, content_type), 'html.parser')
    metadata = {tag['property']: tag['content'] for tag in soup.select('meta[property][content]')}
    canonical = metadata.get('og:url')
    if canonical:
        canonical_page = _vk_page(urljoin(target, canonical))
        if not canonical_page or (
            canonical_page[1] not in accepted_slugs
            and not (target == page[0] and numeric_alias(canonical_page[1]))
        ):
            return unavailable('В ответе VK указан адрес другой страницы. Данные не использованы.')
    if metadata.get('og:type', '').casefold() == 'profile':
        return unavailable('VK вернул личный профиль. Укажите ссылку на сообщество.')
    title = clean(re.sub(r'\s*[|—–]\s*(?:VK|ВКонтакте)$', '', metadata.get('og:title', ''), flags=re.I), 250)
    if not title or re.fullmatch(r'(?:vk|вконтакте|вход.*|регистрация.*|страница недоступна.*)', title, re.I):
        page_title = clean(soup.title.get_text() if soup.title else '', 120)
        diagnostics[-1]['page_title'] = page_title
        diagnostics[-1]['reason'] = 'public_profile_missing'
        outdated = 'Ваш браузер устарел' in soup.get_text(' ', strip=True)
        if outdated:
            diagnostics[-1]['reason'] = 'unsupported_browser'
            return unavailable('VK вернул HTTP 200 и сообщение «Ваш браузер устарел» вместо данных сообщества. Можно повторить сбор или добавить данные вручную.')
        return unavailable('VK вернул HTTP 200, но в ответе нет названия и данных публичного сообщества. Можно повторить сбор или добавить данные вручную.')
    description_meta = soup.find('meta', attrs={'name': 'description'})
    description = clean(metadata.get('og:description') or (description_meta.get('content') if description_meta else ''), 700)
    profile = _profile_rows(target, name=title)
    profile.extend(row for row in _business_profile(soup, target) if row['field'] != 'name')
    for contact in extract_contacts_from_html(escape(description), target):
        field = contact.get('contact_type')
        if field in ('phone', 'email'):
            profile.extend(_profile_rows(target, **{'contact_' + field: contact['normalized_value']}))
    catalog = []
    for item in _structured_items(soup):
        if _schema_types(item) & {'Service', 'Product', 'MenuItem'}:
            name = clean(item.get('name'), 240)
            if name:
                catalog.append({'name': name, 'description': clean(item.get('description'), 900), 'url': target})
        if len(catalog) == 40:
            break
    return {'status': 'ready', 'note': 'Публичный профиль VK прочитан.', 'name': title,
            'profile': profile[:20], 'facts': [dated(description, target)] if description else [], 'catalog': catalog,
            'diagnostics': diagnostics}


def _read_public_social_profile(provider, url):
    from services.contact_intelligence_service import _decode_website_html, outbound_network
    from requests import RequestException
    from urllib3.exceptions import HTTPError

    unavailable = {'status': 'link_only', 'note': 'Ссылка сохранена. Публичные данные профиля недоступны.'}
    page = url
    for _ in range(3):
        try:
            response = outbound_network.public_pinned_get(
                page, headers={'User-Agent': 'LocalOS Contact Intelligence/1.0 (+https://localos.pro)'}, timeout=6)
            if 300 <= response.status_code < 400:
                kind, platform, destination = source_url(urljoin(page, response.headers.get('location') or ''))
                if kind != 'social' or platform != provider or destination == page:
                    return unavailable
                page = destination
                continue
        except (ValueError, RequestException, HTTPError, OSError):
            return unavailable
        break
    if response.status_code != 200 or 'text/html' not in response.headers.get('content-type', '').lower():
        return unavailable
    soup = BeautifulSoup(_decode_website_html(response.body, response.headers.get('content-type', '')), 'html.parser')
    facts = {}
    for script in soup.select('script[type="application/ld+json"]')[:12]:
        try:
            payload = json.loads(script.string or script.get_text())
        except (ValueError, RecursionError):
            continue
        nodes = payload if isinstance(payload, list) else [payload]
        for node in nodes[:30]:
            if not isinstance(node, dict):
                continue
            graph = node.get('@graph')
            for entry in [node, *(graph[:30] if isinstance(graph, list) else [])]:
                if not isinstance(entry, dict) or entry.get('@type') not in ('SocialMediaPosting', 'VideoObject'):
                    continue
                text = clean(entry.get('articleBody') or entry.get('description'), 450)
                try:
                    kind, platform, reference = source_url(urljoin(page, entry.get('url') or page))
                except (ValueError, TypeError):
                    continue
                if text and platform == provider and kind == 'social':
                    facts.setdefault(text, dated(text, reference))
    title = soup.find('meta', attrs={'property': 'og:title'})
    description = soup.find('meta', attrs={'property': 'og:description'})
    name = clean(title.get('content')) if title else ''
    text = clean(description.get('content'), 450) if description else ''
    boilerplate = ('log in', 'sign up', 'войдите', 'зарегистрируйтесь', 'see photos and videos',
                   'see instagram photos', 'see posts', 'connect with friends', 'на платформе vk видео')
    if name and len(text) >= 35 and not any(value in text.casefold() for value in boilerplate):
        facts.setdefault(text, dated(text, page))
    if not facts:
        return unavailable
    return {'status': 'ready', 'note': 'Открытые данные профиля прочитаны.',
            'facts': list(facts.values())[:5], 'name': name}


def read_social(provider, url):
    if provider == 'vk':
        return _read_vk(url)
    if provider == 'whatsapp':
        return {'status': 'link_only', 'note': 'Ссылка для связи сохранена.'}
    if provider != 'telegram':
        return _read_public_social_profile(provider, url)
    from services.knowledge_public_telegram import inspect_public_channel
    try:
        _, _, canonical = source_url(url)
    except ValueError:
        return {'status': 'link_only', 'note': TELEGRAM_CHANNEL_HINT}
    try:
        result = inspect_public_channel(canonical, timeout=12, max_bytes=800_000)
    except UrllibHTTPError as error:
        note = 'Telegram временно ограничил чтение. Повторите позже.' if error.code == 429 else (
            'Telegram не открыл публичную страницу канала. Проверьте ссылку или повторите чтение.')
        return {'status': 'unavailable', 'note': note, 'diagnostics': [{'http_status': error.code}]}
    except OSError:
        return {'status': 'unavailable', 'note': 'Telegram не ответил. Повторите чтение.',
                'diagnostics': [{'code': 'telegram_transport_failed'}]}
    except ValueError:
        return {'status': 'unavailable', 'note': 'Не удалось разобрать страницу Telegram. Проверьте ссылку или повторите чтение.',
                'diagnostics': [{'code': 'telegram_preview_unreadable'}]}
    if not result['is_public_channel']:
        return {'status': 'link_only', 'note': 'По этой ссылке нет открытых публикаций. ' + TELEGRAM_CHANNEL_HINT}
    final = urlsplit(result.get('final_url') or canonical)
    slug = urlsplit(canonical).path.strip('/')
    if final.netloc != 't.me' or final.scheme != 'https' or final.path.rstrip('/').casefold() not in ('/s/' + slug, '/' + slug):
        return {'status': 'unavailable', 'note': 'Telegram вернул другую страницу. Данные не использованы.'}
    title = clean(result.get('title'), 250)
    description = clean(result.get('description'), 5000)
    evidence = [{'url': url, 'text': title + '\n' + description}]
    messages = sorted(result['messages'], key=lambda message: not message.get('is_pinned'))[:20]
    for message in messages:
        text = clean(message.get('content_text'), 5000)
        link = message.get('permalink') or url
        if not isinstance(link, str) or not re.fullmatch(r'https://t\.me/' + re.escape(slug) + r'/[0-9]+', link, re.I):
            link = url
        if text:
            evidence.append({'url': link, 'text': text})
    return {'status': 'ready', 'note': 'Прочитаны описание канала и доступные публикации Telegram.',
            'facts': [dated(description[:700], url)] if description else [],
            'name': title, 'profile': _profile_rows(url, name=title), 'evidence': evidence}


def catalog_rows(raw, url, *, limit=2000):
    value = raw.get('serviceItems') or raw.get('products') or raw.get('services_json') or raw.get('services') or []
    if isinstance(value, str):
        try:
            value = json.loads(value)
        except ValueError:
            return []
    rows = []
    for row in map_card_initial_audit._flatten_services(value):
        if not isinstance(row, dict):
            continue
        structured = row.get('structuredServiceItem') or {}
        free = row.get('freeFormServiceItem') or {}
        label = free.get('label') or {}
        name = clean(row.get('name') or row.get('title') or label.get('displayName'), 240)
        if name:
            value = row.get('price_text') or row.get('price') or row.get('price_value')
            price = schema_price(row)
            if isinstance(value, (str, int, float)) and not isinstance(value, bool):
                currency = str(row.get('currency') or row.get('priceCurrency') or '').upper()
                price = price_fields(str(value)) or price_fields(f'{value} {currency}') or price
                if not price and re.fullmatch(r'[0-9]{1,9}(?:[.,][0-9]{1,2})?', str(value)):
                    price = {'price_text': str(value)}
            rows.append({'name': name, **price, 'description': clean(row.get('description') or label.get('description') or structured.get('description'), 900),
                         'category': clean(row.get('category'), 140), 'url': url})
        if len(rows) == limit:
            break
    return rows


def _map_source_links(source, raw, website):
    if source.get('competitor'):
        return []
    from services.prospecting_service import ProspectingService

    links = {}

    def add(value, allowed_kinds):
        try:
            kind, provider, url = source_url(value)
        except ValueError:
            return
        if kind in allowed_kinds and automatic_source_allowed(provider, url):
            links.setdefault(url, {'kind': kind, 'provider': provider, 'url': url, 'found_on': source['url']})

    def social_links(value):
        try:
            payload = map_card_initial_audit.record(value)
        except ValueError:
            return None
        return payload.get('social_links') if isinstance(payload, dict) else None

    if website:
        add(website if '://' in website else 'https://' + website.lstrip('/'), ('website', 'social'))
    for social in ProspectingService._collect_nested_strings([
        raw.get('telegram_url'), raw.get('whatsapp_url'), raw.get('social_links'), raw.get('messenger_links'),
        social_links(raw.get('overview')), social_links(raw.get('search_payload_json')),
    ])[:30]:
        add(social, ('social',))
    return list(links.values())[:15]


def read_yandex_places(city, category, latitude, longitude, lat_span, lon_span):
    """Read the public search results from the built-in Yandex Maps reader."""
    center = f'{longitude:.6f},{latitude:.6f}'
    query = urlencode({
        'text': f'{category} {city}', 'll': center, 'sll': center,
        'spn': f'{lon_span:.6f},{lat_span:.6f}', 'z': '14',
    })
    response = outbound_network.public_pinned_get(
        'https://yandex.ru/maps/?' + query, {'Accept': 'text/html'}, timeout=8, max_bytes=2_000_000,
    )
    if response.status_code != 200 or len(response.body) >= 2_000_000:
        raise ValueError('Yandex Maps search page unavailable')
    state = BeautifulSoup(response.body, 'html.parser').select_one('script.state-view[type="application/json"]')
    if not state or not state.string:
        raise ValueError('Yandex Maps search results unavailable')
    data = json.loads(state.string)
    stack = data.get('stack') if isinstance(data, dict) else None
    if not isinstance(stack, list):
        raise ValueError('Yandex Maps did not return a search page')
    results = next((entry['results'] for entry in stack if isinstance(entry, dict)
                    and isinstance(entry.get('results'), dict)), {})
    items = results.get('items')
    if not isinstance(items, list):
        raise ValueError('Yandex Maps did not return a result list')
    candidates = []
    for item in items[:25]:
        if not isinstance(item, dict) or item.get('type') != 'business':
            continue
        identifier = clean(item.get('id'), 32)
        name = clean(item.get('title'), 250)
        if not re.fullmatch(r'[0-9]{1,24}', identifier) or not name:
            continue
        coordinates = item.get('coordinates')
        lon, lat = coordinates if isinstance(coordinates, list) and len(coordinates) == 2 else (None, None)
        categories = item.get('categories')
        labels = [clean(rubric.get('name'), 140) for rubric in categories if isinstance(rubric, dict)] if isinstance(categories, list) else []
        slug = clean(item.get('seoname'), 150)
        location_path = f'{slug}/{identifier}' if re.fullmatch(r'[a-zA-Z0-9_-]+', slug) else identifier
        category_name = next((label for label in labels if category.casefold() in label.casefold()), '')
        candidates.append({
            'name': name, 'address': clean(item.get('address'), 500), 'city': city,
            'category': category_name or next((label for label in labels if label), ''),
            'source': 'yandex_maps', 'source_external_id': identifier,
            'source_url': f'https://yandex.ru/maps/org/{location_path}/',
            'longitude': lon, 'latitude': lat,
        })
    return candidates


def read_map(source, snapshot, *, capture_method=None):
    provider, url = source['provider'], source['url']
    if snapshot:
        raw = snapshot
        message = ('Карточка прочитана.' if capture_method == 'apify'
                   else 'Использован сохранённый снимок этой карточки.')
    elif provider in ('yandex', '2gis') and map_card_initial_audit.public_url(provider, url):
        raw = map_card_initial_audit.initial_native_readers(content_only=True)[provider](url)
        message = 'Карточка прочитана.'
    else:
        reason = 'Для Google добавьте подключение или сначала получите снимок точной карточки.' if provider == 'google' else 'Нужна прямая ссылка на карточку компании.'
        return {'status': 'link_only', 'note': reason}
    if isinstance(raw, dict) and raw.get('error') == 'yandex_rate_limited':
        return {'status': 'unavailable', 'note': 'Яндекс временно ограничил чтение карточки. Повторите сбор позже.'}
    if not isinstance(raw, dict) or raw.get('error') or raw.get('captcha_required'):
        return {'status': 'unavailable', 'note': 'Площадка не отдала карточку. Проверьте ссылку или повторите чтение позже.'}
    title = clean(raw.get('name') or raw.get('title') or raw.get('title_or_name'), 260)
    if not title or title.casefold() == 'untitled':
        return {'status': 'unavailable', 'note': 'Парсер не подтвердил название карточки.'}
    description = clean(raw.get('description') or map_card_initial_audit.record(raw.get('profile')).get('description'), 700)
    website = clean(raw.get('website') or raw.get('site') or raw.get('websiteUri'), 500)
    from services.company_registry_service import resolve_company_coordinates
    latitude, longitude = resolve_company_coordinates(raw)
    postal = map_card_initial_audit.record(raw.get('postalAddress'))
    profile = [{'field': field, **dated(value, url)} for field, value in (
        ('contact_phone', clean(raw.get('phone') or map_card_initial_audit.record(raw.get('phoneNumbers')).get('primaryPhone'), 100)),
        ('address', clean(raw.get('address'))),
        ('city', clean(raw.get('city') or raw.get('locality') or postal.get('locality'), 120)),
        ('website', website),
    ) if value]
    observed_at = raw.get('updated_at') or raw.get('created_at')
    if isinstance(observed_at, datetime):
        observed_at = observed_at.isoformat()
    photos = initial_setup_photos.candidates(provider, raw) if not source.get('competitor') else []
    method = capture_method or ('snapshot' if snapshot else 'live')
    schedule = next((text for field in ('working_hours', 'hours_full', 'regularHours', 'hours')
                     if (text := clean(raw.get(field), 300)) and re.search(
                         r'(?i)\b(?:пн|вт|ср|чт|пт|сб|вс|понедельник|ежедневно|круглосуточно|mon|monday|daily)\b|24\s*/\s*7',
                         text)), '')
    categories = raw.get('categories') or raw.get('rubrics') or []
    if not isinstance(categories,list):
        categories = [categories]
    activity = next((text for item in categories if (text := clean(item.get('name') if isinstance(item,dict) else item,140))), '')
    review_count = raw.get('reviews_count')
    from services.initial_setup_reviews import snapshot_reviews
    reviews = snapshot_reviews(raw) if not source.get('competitor') else []
    return {'status': 'ready', 'note': message, 'name': title, 'catalog': catalog_rows(raw, url), 'profile': profile,
            'activity': activity, 'working_hours': clean(schedule, 300), 'latitude': latitude, 'longitude': longitude,
            'links': _map_source_links(source, raw, website),
            'facts': [dated(description, url)] if description else [],
            'metrics': {'rating': clean(raw.get('rating'), 20), 'reviews': '0' if review_count == 0 else clean(review_count, 20)},
            'observed_at': clean(observed_at, 60), 'photo_candidates': photos,
            'capture_method': method, '_review_rows': reviews}
