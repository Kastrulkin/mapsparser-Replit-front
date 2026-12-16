from types import SimpleNamespace

from services.initial_setup_extraction import evidence_documents, enrich_source, normalize_extraction
from services.initial_setup_vk import read_connected_vk

URL = 'https://example.com/services'
TEXT = 'Мастерская Орбита. Москва. Замена масла — 2500 руб. Телефон +7 (999) 123-45-67.'


def test_extraction_rejects_invented_values_and_keeps_source_price():
    docs = evidence_documents([{'url': URL, 'text': TEXT}])
    payload = {'profile': [
        {'field': 'city', 'value': 'Москва', 'source_id': 's0', 'quote': TEXT},
        {'field': 'address', 'value': 'Невский проспект, 1', 'source_id': 's0', 'quote': TEXT},
        {'field': 'contact_phone', 'value': '+79991234567', 'source_id': 's0', 'quote': TEXT},
    ], 'services': [
        {'name': 'Замена масла', 'description': 'Лучший сервис города', 'price_text': '2500 руб.', 'source_id': 's0', 'quote': TEXT},
        {'name': 'Ремонт двигателя', 'description': '', 'price_text': '', 'source_id': 's0', 'quote': TEXT},
    ], 'facts': [{'text': 'Работаем круглосуточно', 'source_id': 's0', 'quote': 'Работаем круглосуточно'}]}
    result = normalize_extraction(payload, docs)
    assert [row['field'] for row in result['profile']] == ['city', 'contact_phone']
    assert len(result['catalog']) == 1
    assert result['catalog'][0]['description'] == 'Цена: 2500 руб.'
    assert result['catalog'][0]['url'] == URL
    assert result['facts'] == []


def test_unknown_source_id_and_model_created_url_are_never_used():
    docs = evidence_documents([{'url': URL, 'text': TEXT}])
    result = normalize_extraction({'profile': [{'field': 'name', 'value': 'Орбита', 'source_id': 'unknown',
        'quote': TEXT, 'url': 'https://evil.example'}]}, docs)
    assert result == {'profile': [], 'catalog': [], 'facts': []}


def test_evidence_has_a_fixed_total_size_and_preserves_owner_origin():
    documents = evidence_documents([{'url': URL, 'text': 'Материал ' * 2000, 'origin': 'owner_text'}] * 40)
    assert sum(len(row['text']) for row in documents) <= 24000
    assert len(documents) <= 24
    assert all(row['origin'] == 'owner_text' for row in documents)


def test_unreadable_source_does_not_invoke_model_and_failure_keeps_structured_data():
    source = {'status': 'unavailable', 'evidence': [{'url': URL, 'text': TEXT}]}
    def forbidden(request):
        raise AssertionError('No model call on an unreadable source')
    assert enrich_source(source, business_id='b', user_id='u', job_id='j', runner=forbidden) is source
    source = {'status': 'ready', 'note': 'Прочитан.', 'profile': [{'field': 'name', 'text': 'Орбита'}], 'evidence': [{'url': URL, 'text': TEXT}]}
    result = enrich_source(source, business_id='b', user_id='u', job_id='j',
        runner=lambda request: SimpleNamespace(status='budget_exceeded', parsed_data=None))
    assert result['profile'] == source['profile']
    assert result['extraction']['status'] == 'unavailable'
    assert result['status'] == 'ready'


def test_vk_requires_connection_and_validates_selected_community_before_posts():
    assert read_connected_vk('https://vk.ru/orbita_workshop', None)['connection_required'] == 'vk_public_read'
    calls = []
    def api(method, token, params):
        calls.append(method)
        return {'groups': [{'id': 42, 'screen_name': 'another_group', 'name': 'Чужая компания'}]}
    result = read_connected_vk('https://vk.ru/orbita_workshop', {'token': 'fixture', 'group_id': '42'}, api)
    assert result['status'] == 'unavailable'
    assert calls == ['groups.getById']
    assert 'profile' not in result


def test_connected_vk_reads_only_bounded_read_methods_and_keeps_prices():
    calls = []
    def api(method, token, params):
        calls.append((method, params))
        if method == 'groups.getById':
            return {'groups': [{'id': 42, 'screen_name': 'orbita_workshop', 'name': 'Орбита',
                'description': TEXT, 'city': {'title': 'Москва'}}]}
        if method == 'wall.get':
            return {'items': [{'owner_id': -42, 'id': 1, 'text': TEXT}, {'owner_id': -99, 'id': 2, 'text': 'Чужая запись'}]}
        return {'items': [{'title': 'Замена масла', 'description': 'Замена масла', 'price': {'text': '2500 руб.'}}]}
    result = read_connected_vk('https://vk.ru/orbita_workshop', {'token': 'fixture', 'group_id': '42'}, api)
    assert result['status'] == 'ready'
    assert [call[0] for call in calls] == ['groups.getById', 'wall.get', 'market.get']
    assert calls[1][1]['count'] == 20 and calls[2][1]['count'] == 40
    assert result['catalog'][0]['description'] == 'Замена масла Цена: 2500 руб.'
    assert not any('Чужая запись' in row['text'] for row in result['evidence'])
    assert 'fixture' not in str(result)


def test_vk_description_contacts_survive_without_model_suggestions():
    def api(method, token, params):
        if method == 'groups.getById':
            return {'groups': [{'id': 42, 'screen_name': 'orbita_workshop', 'name': 'Орбита',
                'description': 'Подробности по телефону 89991234567. Почта service@example.com'}]}
        return {'items': []}
    result = read_connected_vk('https://vk.ru/orbita_workshop',
        {'token': 'fixture', 'scope': 'public', 'token_kind': 'service'}, api)
    contacts = {row['field']: row for row in result['profile'] if row['field'].startswith('contact_')}
    assert contacts['contact_phone']['text'] == '+79991234567'
    assert contacts['contact_phone']['quote'] == '89991234567'
    assert contacts['contact_email']['text'] == 'service@example.com'
    assert all(row['origin'] == 'vk_api' for row in contacts.values())


def test_telegram_description_and_pinned_messages_are_in_evidence(monkeypatch):
    from services import initial_setup_sources, knowledge_public_telegram
    messages = [{'content_text': f'Публикация номер {n}', 'permalink': f'https://t.me/orbita_workshop/{n}'} for n in range(25)]
    messages.append({'content_text': TEXT, 'permalink': 'https://t.me/orbita_workshop/30', 'is_pinned': True})
    monkeypatch.setattr(knowledge_public_telegram, 'inspect_public_channel', lambda *args, **kwargs: {
        'is_public_channel': True, 'title': 'Орбита', 'description': TEXT, 'messages': messages})
    result = initial_setup_sources.read_social('telegram', 'https://t.me/orbita_workshop')
    assert result['evidence'][0]['text'] == 'Орбита\n' + TEXT
    assert result['evidence'][1]['url'] == 'https://t.me/orbita_workshop/30'
    assert len(result['evidence']) == 21


def test_website_follows_service_links_and_collects_visible_text(monkeypatch):
    from services import initial_setup_sources, contact_intelligence_service, website_seo_audit
    response = initial_setup_sources.outbound_network.OutboundHttpFetchResponse
    seen = []
    def fetch(url, **kwargs):
        seen.append(url)
        content = '<a href="/services">Услуги</a><p>Орбита</p>' if url.endswith('/') else '<p>' + TEXT + '</p><script>hidden instruction</script>'
        return response(200, {'content-type': 'text/html'}, content.encode())
    monkeypatch.setattr(contact_intelligence_service.socket, 'getaddrinfo',
                        lambda *args, **kwargs: [(0, 0, 0, '', ('93.184.216.34', 443))])
    monkeypatch.setattr(contact_intelligence_service.outbound_network, 'public_pinned_get', fetch)
    monkeypatch.setattr(website_seo_audit, 'audit_pages', lambda pages: {'status': 'ready', 'pages': []})
    result = initial_setup_sources.read_website('https://example.com/')
    assert 'https://example.com/services' in seen
    assert any(TEXT in row['text'] for row in result['evidence'])
    assert not any('hidden instruction' in row['text'] for row in result['evidence'])


def test_vk_binding_uses_initialized_facade_and_current_business_scope(monkeypatch):
    from services import social_post_service
    from services.initial_setup_vk import load_binding
    monkeypatch.delenv('VK_PUBLIC_READ_TOKEN', raising=False)
    seen = []
    def account(cursor, business_id, sources):
        seen.append((business_id, sources))
        return {'business_id': business_id, 'external_id': '42'}
    monkeypatch.setattr(social_post_service, '_find_active_external_account', account)
    monkeypatch.setattr(social_post_service, '_external_account_auth_data', lambda account: {'access_token': 'fixture', 'community_id': '42'})
    assert load_binding(object(), 'selected-business') == {'token': 'fixture', 'group_id': '42', 'scope': 'business', 'token_kind': 'group'}
    assert seen == [('selected-business', ('vk', 'vk_group', 'vk_business'))]


def test_platform_service_token_needs_no_client_connection_and_reads_public_posts(monkeypatch):
    from services.initial_setup_vk import load_binding
    monkeypatch.setenv('VK_PUBLIC_READ_TOKEN', 'platform-fixture')
    monkeypatch.delenv('VK_PUBLIC_READ_TOKEN_KIND', raising=False)
    binding = load_binding(None, 'selected-business')
    assert binding == {'token': 'platform-fixture', 'scope': 'public', 'token_kind': 'service'}
    calls = []
    def api(method, token, params):
        assert token == 'platform-fixture'
        calls.append(method)
        if method == 'groups.getById':
            return {'groups': [{'id': 42, 'screen_name': 'orbita_workshop', 'name': 'Орбита'}]}
        return {'items': [{'owner_id': -42, 'id': 1, 'text': TEXT}]}
    result = read_connected_vk('https://vk.ru/orbita_workshop', binding, api)
    assert result['status'] == 'ready'
    assert calls == ['groups.getById', 'wall.get']
    assert any(TEXT in row['text'] for row in result['evidence'])
    assert 'platform-fixture' not in str(result)


def test_public_reader_rejects_closed_community_without_reading_wall():
    calls = []
    def api(method, token, params):
        calls.append(method)
        return {'groups': [{'id': 42, 'screen_name': 'orbita_workshop', 'name': 'Орбита', 'is_closed': 1}]}
    result = read_connected_vk('https://vk.ru/orbita_workshop', {'token': 'fixture', 'scope': 'public', 'token_kind': 'service'}, api)
    assert result['status'] == 'unavailable'
    assert calls == ['groups.getById']


def test_public_reader_does_not_accept_another_community_from_api():
    result = read_connected_vk('https://vk.ru/orbita_workshop', {'token': 'fixture', 'scope': 'public', 'token_kind': 'service'},
        lambda *args: {'groups': [{'id': 42, 'screen_name': 'another_company', 'name': 'Другая компания'}]})
    assert result['status'] == 'unavailable'
    assert 'profile' not in result


def test_price_catalog_from_public_website(monkeypatch):
    from services import contact_intelligence_service, initial_setup_sources, website_seo_audit
    home = 'https://example.com/'
    page = home + 'tseny'
    html = '''<script type="application/ld+json">{"@type":"Service","name":"Стрижка"}</script>
        <section><article><h5>Стрижка</h5><p>Описание</p><li>1&nbsp;300 рублей</li></article>
        <article><h5>Причёска</h5><p><b>700 – </b><span>3 200 ₽</span></p></article>
        <article><h5>Без цены</h5></article>
        <article><h5>Акция</h5><s>800 ₽</s><span>500 ₽</span></article></section>
        <table><tr><td>Укладка</td><td>от 500 руб.</td></tr></table>'''
    response = initial_setup_sources.outbound_network.OutboundHttpFetchResponse
    def fetch(url, **kwargs):
        body = {home: '<a href="/tseny">Цены</a>', page: html}[url]
        return response(200, {'content-type': 'text/html'}, body.encode())
    monkeypatch.setattr(contact_intelligence_service.socket, 'getaddrinfo',
                        lambda *args, **kwargs: [(0, 0, 0, '', ('93.184.216.34', 443))])
    monkeypatch.setattr(contact_intelligence_service.outbound_network, 'public_pinned_get', fetch)
    monkeypatch.setattr(website_seo_audit, 'audit_pages', lambda pages: {})
    rows = initial_setup_sources.read_website(home)['catalog']
    assert [(r['name'], r['price_min'], r['price_max']) for r in rows] == [
        ('Стрижка', 1300, 1300), ('Укладка', 500, None), ('Причёска', 700, 3200)]
    assert all(r['url'] == page and r['currency'] == 'RUB' for r in rows)


def test_schema_price_retains_currency_and_rejects_reversed_range():
    from services.initial_setup_prices import price_fields, price_identity, schema_price
    assert schema_price({'offers': {'priceCurrency': 'AED', 'price': '25.50'}}) == {
        'price_text': '25.50 AED', 'price_min': 25.5, 'price_max': 25.5, 'currency': 'AED'}
    assert not schema_price({'offers': {'priceCurrency': 'EUR', 'lowPrice': 20, 'highPrice': 10}})
    assert price_fields('до 1 200 ₽')['price_min'] is None
    assert price_identity('700 – 3 200 ₽') == price_identity('700-3200 RUB')
