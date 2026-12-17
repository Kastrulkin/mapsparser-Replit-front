from unittest.mock import Mock

from services.registration_card_snapshot import normalize_overview, read_overview


def test_first_card_snapshot_reads_public_overview_without_full_review_collection():
    overview = normalize_overview({
        "document_title": "Тест-парк, городской парк, Первая ул., 36, Тверь — Яндекс Карты",
        "rating": "4,7",
        "review_label": "Отзывы\n1\u00a0234",
    })
    assert overview["title"] == "Тест-парк"
    assert overview["address"] == "Первая ул., 36, Тверь"
    assert overview["categories"] == ["городской парк"]
    assert overview["rating"] == "4.7"
    assert overview["reviews_count"] == 1234
    assert overview["registration_overview_verified"] is True


def test_different_organization_or_tab_does_not_provide_registration_snapshot():
    for url in (
        "https://yandex.ru/maps/org/2222233333/",
        "https://yandex.ru/maps/org/1111133333/prices/",
        "https://yandex.ru.example.test/maps/org/1111133333/",
    ):
        page = Mock(url=url)
        assert read_overview(page, "1111133333") == {}
        page.evaluate.assert_not_called()


def test_explicit_zero_reviews_and_missing_count_are_distinct():
    fields = {"heading": "Пекарня", "address": "Первая ул., 2"}
    assert normalize_overview({**fields, "review_label": "Нет отзывов"})["reviews_count"] == 0
    assert "reviews_count" not in normalize_overview({**fields, "review_label": "Отзывы"})
    assert normalize_overview({"heading": "Untitled", "address": "Первая ул., 2"}) == {}


def test_catalog_follows_only_the_selected_organization():
    from services.registration_card_snapshot import read_catalog

    page = Mock(url='https://yandex.ru/maps/org/1111133333/')
    parser = Mock(org_id='1111133333')
    tab = page.locator.return_value.filter.return_value
    tab.count.return_value = 1
    products = [{'name': 'Услуга', 'price': '100'}]
    url = 'https://yandex.ru/maps/api/search?business_oid=1111133333'
    def listing(oid, items):
        return {'id': oid, 'fullObjects': {'categories': [{'categoryItems': items}]},
                'topObjects': {'categories': [{'categoryItems': items[:1]}]}}
    other = listing('2222233333', [{'name': 'Реклама'}] * 50)
    selected = listing('1111133333', products)
    parser.api_responses = {
        url: {'data': {'data': {'items': [other, selected]}}},
        url.replace('business_oid', 'uri'): {'data': {'data': {'items': [other]}}},
    }
    parser._extract_products_from_api.side_effect = lambda obj: obj['categoryItems']
    parser._filter_products_quality.side_effect = lambda items: items
    assert read_catalog(page, parser) == {'org_id': '1111133333', 'products': products}
    tab.first.click.assert_called_once()

    def redirect(**kwargs):
        page.url = 'https://yandex.ru/maps/org/2222233333/prices/'

    tab.first.click.side_effect = redirect
    assert read_catalog(page, parser) == {}
    parser._extract_products_from_api.assert_called_once_with({'categoryItems': products})
    page.url = 'https://yandex.ru/maps/org/1111133333/'
    tab.first.click.side_effect = None
    parser.api_responses[url]['data']['data']['items'] = [other]
    assert read_catalog(page, parser)['products'] == []


def test_welcome_analysis_scoped_to_the_checked_listing_and_preview():
    from services.registration_map_onboarding import _registration_analysis

    url = 'https://yandex.ru/maps/org/203293742306/'
    service = dict(source_business_id='b', source_url=url.rstrip('/'), original='Стрижка', proposed='Детская стрижка',
                   reason='Уточнили услугу', key='cut')
    job = dict(business_id='b', company_location_id='loc', url=url, id='check')
    class Cursor:
        def execute(self, sql, params):
            if 'externalbusinessreviews' in sql:
                assert params == ('b','loc') and 'd.business_id=r.business_id' in sql
            else:
                assert params == ('b','check') and 'registration_check_id' in sql

        def fetchone(self):
            return dict(items=[service,dict(service,accepted=True),dict(service,source_business_id='other'),
                               dict(service,source_url=url.replace('203293742306','123456789'))],
                        working=False,dirty='false')

        def fetchall(self):
            return [dict(id='a',reply='Спасибо'),dict(id='b',reply=None)]
    result = _registration_analysis(Cursor(),job,False)
    assert result == dict(working=False,unanswered=2,drafts=1,changes=1)
    preview = _registration_analysis(Cursor(),job,True)
    assert [edit['key'] for edit in preview['edits']] == ['cut']
    assert [row['id'] for row in preview['replies']] == ['a']


def test_verified_price_decision_in_first_result_is_scoped_and_suppressed_while_working():
    from services.registration_map_onboarding import _registration_analysis
    from services import service_price_quality
    url = 'https://yandex.ru/maps/org/203293742306/'
    service = dict(source_business_id='b', source_url=url, key='one', original='Ламинирование', price_text='1 ₽')
    source = service_price_quality.analyze([service], business='b')['decisions'][0]['source']
    setup = dict(items=[service], working=False, dirty='false', prepared='true', processed='1', regional_checked='1',
                 price_review={source: dict(choice='confirm', actor_id='private')})
    job = dict(business_id='b', company_location_id='loc', url=url, id='check')

    class Cursor:
        def execute(self, sql, params):
            pass
        def fetchone(self):
            return setup
        def fetchall(self):
            return []
    result = _registration_analysis(Cursor(), job, False)
    item, = result['price_quality']['decisions']
    assert item['choice'] == 'confirm' and 'actor_id' not in item
    setup['working'] = True
    assert 'price_quality' not in _registration_analysis(Cursor(), job, False)
    setup.update(working=False, items=[dict(service, source_business_id='other')])
    assert 'price_quality' not in _registration_analysis(Cursor(), job, False)
