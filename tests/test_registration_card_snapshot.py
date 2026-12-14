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
    parser._extract_data_from_responses.return_value = {'products': products}
    assert read_catalog(page, parser) == {'org_id': '1111133333', 'products': products}
    tab.first.click.assert_called_once()

    def redirect(**kwargs):
        page.url = 'https://yandex.ru/maps/org/2222233333/prices/'

    tab.first.click.side_effect = redirect
    assert read_catalog(page, parser) == {}
    parser._extract_data_from_responses.assert_called_once()
