import copy
import itertools
import uuid

import pytest

from services import initial_setup_completion, initial_setup_network, initial_setup_opportunities
from services import (
    initial_setup_reviews,
    initial_setup_sources,
    initial_setup_materials,
    initial_business_setup,
)


def test_prices_and_size():
    rows = initial_setup_sources.catalog_rows(
        {'products': [{'name': 'Вариант ' + str(i), 'price': 1300, 'currency': 'RUB'} for i in range(251)]},
        'https://test.ru',
    )
    assert len(rows) == 251 and rows[-1]['price_text'] == '1300 RUB'
    data = {
        'sources': {
            'a': {'status': 'ready', 'catalog': [{'name': 'Стрижка', 'price_text': '1300 ₽'}]},
            'b': {'status': 'ready', 'catalog': [{'name': 'Стрижка', 'price_text': '1 300 руб.'}]},
            'c': {
                'status': 'ready',
                'competitor': True,
                'catalog': [{'name': 'Стрижка', 'price_text': '100 ₽'}],
            },
        },
        'services': [{'key': 'mine', 'original': 'Стрижка', 'proposed': 'Моя стрижка'}],
    }
    assert not initial_setup_materials.catalog_checks(data)['checks']
    data['sources']['b']['catalog'][0]['price_text'] = 'от 1300 руб.'
    assert initial_setup_materials.catalog_checks(data)['requires_review'] == 1
    assert data['services'][0]['price_conflict'] and data['services'][0]['proposed'] == 'Моя стрижка'


def test_exact_review_groups_do_not_merge_across_platforms_or_missing_ids():
    template = dict(
        text='Отлично', rating=5, source='yandex_maps', external_review_id='abc', response_text=''
    )
    rows = [
        dict(template, id='1'),
        dict(template, id='2', source='yandex', response_text='Спасибо'),
        dict(template, id='3', source='google_maps'),
        dict(template, id='4', external_review_id=None),
        dict(template, id='5', external_review_id=None),
        dict(template, id='6', rating=4),
    ]
    assert [r['id'] for r, copies in initial_setup_materials.review_groups(rows)] == ['2', '3', '4', '5', '6']
    assert initial_setup_materials.reply(dict(template, text='был порез'))[0] == 'safety'


def test_snapshot_answers_and_non_yandex_no_external_fallback(monkeypatch):
    monkeypatch.setattr(initial_setup_reviews, '_native_reviews', lambda *args: pytest.fail('wrong source'))
    for provider in ('google', '2gis'):
        rows, result = initial_setup_reviews.read_reviews(
            {'provider': provider, 'metrics': {'reviews': '3'}},
            None,
            [{'review_id': 'first', 'text': 'Хорошо', 'ownerResponse': 'Спасибо'}],
        )
        assert len(rows) == 1 and rows[0]['businessComment'] == 'Спасибо'
        assert result['status'] == 'partial'
    rows, result = initial_setup_reviews.read_reviews(
        {'provider': 'yandex', 'metrics': {'reviews': '350'}},
        None,
        [{'reviewId': str(i + 1), 'text': 'Текст'} for i in range(350)],
    )
    assert result['status'] == 'ready' and len(rows) == 350


def test_mass_file_limit_and_conflicts():
    text = '\n'.join(f'https://yandex.ru/maps/org/test/{1000000000+i}/' for i in range(102))
    rows = initial_setup_network.parse_rows(text)
    entries = initial_setup_network.normalized_rows(rows)
    assert len(entries) == 102 and all(r['status'] == 'new' for r in entries)
    with pytest.raises(ValueError):
        initial_setup_network.parse_rows(text + '\n' + text)
    assert initial_setup_network.normalized_rows([rows[0], rows[0]])[-1]['status'] == 'duplicate'


def test_all_new_sections_required():
    parts = {k: {'status': 'ready'} for k in initial_setup_completion.EXTRA_STAGES}
    for key in parts:
        failed = copy.deepcopy(parts)
        failed[key]['status'] = 'needs_attention'
        state = initial_setup_completion.completion_state(
            {}, 1, {'a': {'state': 'ready'}}, {'status': 'ready'}, {'status': 'ready'}, materials=failed
        )
        assert state['status'] == 'needs_attention'
    assert (
        initial_setup_completion.completion_state(
            {}, 1, {'a': {'state': 'ready'}}, {'status': 'ready'}, {'status': 'ready'}, materials=parts
        )['status']
        == 'ready'
    )


def test_no_unknown_partner_fallback():
    from services.initial_setup_partnerships import qualified_offers

    assert not qualified_offers(
        None, {'data': {'network_import': True, 'activity_type': 'Детская парикмахерская'}}, {}
    )
    assert 'школа танцев' in initial_setup_opportunities.categories('Детская парикмахерская')
    offer = qualified_offers(
        None,
        {
            'data': {
                'network_import': True,
                'activity_type': 'Детская парикмахерская',
                'opportunities': {
                    'status': 'ready',
                    'partners': [
                        dict(
                            id='p', location_id='l', url='https://example.com', name='Бизнес', distance_m=500
                        )
                    ],
                },
            }
        },
        {'name': 'Салон'},
    )
    assert offer[0]['partner_location_id'] == 'l' and not offer[0]['publication_authorized']


def test_map_disagreements_are_drafts():
    data = {
        'sources': {
            'y': {
                'provider': 'yandex',
                'kind': 'map',
                'name': 'Точка',
                'url': 'https://example.com',
                'status': 'ready',
                'profile': [{'field': 'address', 'text': 'Новая, 12'}],
            },
            'c': {'provider': '2gis', 'competitor': True, 'kind': 'map', 'status': 'ready'},
        },
        'services': [{'original': 'Пилинг', 'editorial_hold': True}, {'original': 'Стрижка'}],
    }
    maps = initial_setup_materials.map_stage(data, {'address': 'Старая, 1', 'name': 'Салон'})
    assert maps['missing'] == ['2gis', 'google'] and len(maps['cards']) == 1
    assert 'Пилинг' not in str(maps) and 'Стрижка' in str(maps)
    assert any(change.get('current') == 'Новая, 12' for change in maps['cards'][0]['changes'])
    assert not maps['publication_authorized']


def test_actual_zero_reviews_differs_from_unknown_count(monkeypatch):
    monkeypatch.setattr(initial_setup_reviews, '_native_reviews', lambda *args: pytest.fail('zero is known'))
    source = dict(
        status='ready', provider='yandex', kind='map', url='https://example.org', metrics={'reviews': 0}
    )
    data = {'sources': {'y': source}}
    assert initial_setup_reviews.read_reviews(source, None)[1]['status'] == 'ready'
    assert initial_setup_materials.map_stage(data, {})['status'] == 'ready'
    source['metrics'] = {'reviews': 10}
    assert initial_setup_materials.map_stage(data, {})['cards'][0]['missing_metrics'] == ['rating']
    source['metrics'] = {}
    assert initial_setup_materials.map_stage(data, {})['status'] == 'needs_attention'


def test_only_reviewed_unchanged_seo_items_are_excluded():
    item = {'business_id': 'branch', 'identity': 'unit:1', 'name': 'Стрижка', 'price_text': '800 ₽'}
    entry = {'reason': 'Повтор', 'item_stamp': initial_setup_completion.seo_item_stamp(item)}
    exclusions = {item['identity']: entry}
    assert not initial_setup_completion.seo_excluded(item, exclusions)
    entry['reviewed_by'] = 'owner'
    assert initial_setup_completion.seo_excluded(item, exclusions)
    assert not initial_setup_completion.seo_excluded(dict(item, price_text='900 ₽'), exclusions)
    assert not initial_setup_completion.seo_excluded(dict(item, business_id='sibling'), exclusions)
