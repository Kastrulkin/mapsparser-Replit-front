from unittest.mock import Mock, patch

from services import initial_business_setup as setup, initial_setup_registry_sources as registry, initial_setup_reviews
from services.initial_setup_sources import read_map

YANDEX = 'https://yandex.ru/maps/org/example/41118370895/'
ALIAS = 'https://yandex.com/maps/org/start_kom/41118370895'
TWO_GIS = 'https://2gis.ru/orel/firm/70000001100362959'
ITEM = {'kind': 'map', 'provider': 'yandex', 'url': YANDEX, 'metrics': {'reviews': '2'}}


def profile(url=ALIAS, identifier='41118370895', location='branch', provider='apify_yandex'):
    return {'id': '00000000-0000-0000-0000-000000000001', 'company_location_id': location,
            'company_id': 'company', 'provider': provider, 'external_id': identifier,
            'canonical_url': url, 'latitude': 52.9, 'longitude': 36.0}


def test_registry_reuses_both_card_and_reviews_and_skips_provider():
    cursor = Mock()
    saved = {'title': 'Старт-Ком', 'url': ALIAS, 'reviews_count': 2, 'site': 'https://example.com/',
             'products': [{'name': 'Интернет'}], 'created_at': '2026-12-04'}
    review_rows = [{'reviewId': 'one', 'text': 'Первый отзыв', 'authorName': 'Автор'},
                   {'reviewId': 'two', 'text': 'Второй отзыв'}]
    cursor.fetchall.side_effect = [
        [saved], [{'source_url': ALIAS, 'normalized': {'description': 'Провайдер связи'},
                   'observed_at': '2026-12-04', 'reviews': None}],
        [{'source_url': ALIAS, 'normalized': {}, 'observed_at': '2026-12-04', 'reviews': review_rows}],
    ]
    with patch.object(registry, 'linked_profiles', return_value=[profile()]), \
         patch.object(registry.map_card_initial_audit, 'initial_native_readers') as parser, \
         patch.object(initial_setup_reviews, '_native_reviews') as review_parser:
        card = registry.snapshot(cursor, 'new-cabinet', ITEM)
        result = read_map(ITEM, card, capture_method='registry')
        reviews, progress = initial_setup_reviews.read_reviews(ITEM, None, registry.reviews(cursor, 'new-cabinet', ITEM))
    parser.assert_not_called()
    review_parser.assert_not_called()
    assert result['name'] == 'Старт-Ком'
    assert result['catalog'][0]['name'] == 'Интернет'
    assert result['facts'][0]['text'] == 'Провайдер связи'
    assert len(reviews) == progress['count'] == 2
    assert progress['status'] == 'ready'
    query, params = cursor.execute.call_args_list[0].args
    assert 'company_location_id=%s' in query and 'external_profile_id=ANY' in query
    assert params[0] == 'branch'


def test_rejects_wrong_branch_ambiguous_profiles_competitors_and_non_card_urls():
    for item, rows in (
        (ITEM, [profile(), profile(location='other-branch')]),
        ({**ITEM, 'competitor': True}, [profile()]),
        ({**ITEM, 'url': 'https://yandex.ru/maps/geo/example/41118370895/'}, [profile()]),
    ):
        cursor = Mock()
        with patch.object(registry, 'linked_profiles', return_value=rows):
            assert registry.snapshot(cursor, 'new-cabinet', item) is None
        cursor.execute.assert_not_called()


def test_no_texts_for_an_explicit_zero_and_read_only_review_fallback():
    with patch.object(initial_setup_reviews, '_native_reviews', return_value=(
        [{'reviewId': 'two', 'text': 'Дочитанный отзыв'}], '')) as parser:
        _, empty = initial_setup_reviews.read_reviews({**ITEM, 'metrics': {'reviews': '0'}}, None)
        parser.assert_not_called()
        assert empty['status'] == 'ready'
        rows, progress = initial_setup_reviews.read_reviews(ITEM, None, [{'reviewId': 'one', 'text': 'Сохранённый отзыв'}])
        parser.assert_called_once_with(ITEM)
    assert len(rows) == progress['count'] == 2
    assert progress['status'] == 'ready'


def test_prefills_confirmed_platform_links_only_for_one_branch():
    cursor = Mock()
    yandex = profile()
    two_gis = profile(TWO_GIS, '70000001100362959', provider='apify_2gis')
    with patch.object(registry, 'linked_profiles', return_value=[yandex, two_gis]):
        assert registry.source_urls(cursor, 'new-cabinet') == [ALIAS, TWO_GIS]
    with patch.object(registry, 'linked_profiles', return_value=[yandex, {**two_gis, 'company_location_id': 'other-branch'}]):
        assert registry.source_urls(cursor, 'new-cabinet') == []


def test_registry_is_consulted_when_the_new_cabinet_has_no_card():
    cursor = Mock()
    cursor.fetchall.return_value = []
    expected = {'title': 'Старт-Ком'}
    with patch('services.card_growth_service._latest_sources', return_value=({}, {})), \
         patch.object(registry, 'snapshot', return_value=expected) as shared:
        assert setup.snapshot(cursor, 'new-cabinet', ITEM) == expected
    shared.assert_called_once_with(cursor, 'new-cabinet', ITEM)


def test_unlinked_cabinet_uses_exact_public_capture_instead_of_empty_placeholder():
    cursor = Mock()
    stored = {'source_url': ALIAS, 'normalized': {'name': 'Старт-Ком', 'reviews_count': 1},
              'observed_at': '2026-12-04', 'reviews': None}
    public = profile(location='public-branch')
    placeholder = profile(location='placeholder', provider='yandex')
    review = {'reviewId': 'one', 'text': 'Сохранённый отзыв'}
    cursor.fetchall.side_effect = [
        [], [], [public], [stored],
        [], [public], [{**stored, 'reviews': [review]}],
    ]
    with patch.object(registry, 'linked_profiles', return_value=[placeholder]), \
         patch.object(registry.map_card_initial_audit, 'initial_native_readers') as parser:
        card = registry.snapshot(cursor, 'new-cabinet', ITEM)
        assert read_map(ITEM, card, capture_method='registry')['name'] == 'Старт-Ком'
        assert registry.reviews(cursor, 'new-cabinet', ITEM) == [review]
    parser.assert_not_called()
    query, params = cursor.execute.call_args_list[2].args
    assert 'p.external_id=%s' in query and params[1] == '41118370895'
    assert 'map_card_snapshot' in query and params[3] == 'apify_yandex'


def test_unlinked_cabinet_does_not_read_public_capture_from_ambiguous_branches():
    cursor = Mock()
    cursor.fetchall.return_value = [profile(), profile(location='ambiguous')]
    with patch.object(registry, 'linked_profiles', return_value=[profile(identifier='different-card')]):
        assert registry.snapshot(cursor, 'new-cabinet', ITEM) is None
    cursor.execute.assert_called_once()
