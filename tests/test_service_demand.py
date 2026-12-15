"""Source-grounded drafts, direct local demand and related category demand."""
import json

import pytest

from services import service_demand, service_seo, setup_service_editor
from wordstat_client import WordstatRateLimited


CITY = 'Санкт-Петербург'


class Search:
    def __init__(self, replies):
        self.replies = replies
        self.calls = []

    def get_regions_tree(self):
        return dict(regions=[dict(label=CITY, id='2'), dict(label='Омск', id='66')])

    def get_popular_queries(self, keywords, region):
        self.calls.append((region, keywords[0]))
        response = self.replies.get(keywords[0], [])
        if isinstance(response, Exception):
            raise response
        return dict(topRequests=[dict(phrase=p, count=v) for p, v in response])


@pytest.fixture(autouse=True)
def directory(monkeypatch):
    monkeypatch.setattr(setup_service_editor, '_REGION_CACHE', {})


def row(name, description=''):
    return dict(original=name, description=description)


def preview(rows, client, profile=None):
    profile = profile or dict(city=CITY)
    captured = []

    def generate(prompt, *_):
        captured.append(json.loads(prompt.splitlines()[-1])['services'])
        return None

    drafts, stats = setup_service_editor.edit_catalog(
        rows, profile, [], [], 'test', 'user', 'reference', generate=generate,
        regional=lambda city, batch: setup_service_editor.regional_queries(city, batch, client, profile=profile))
    return drafts, stats, captured[0]


def test_same_service_and_category_volume_stay_separate_even_after_reopening():
    cut = row('Мужская стрижка с техникой фейд', 'Мужская стрижка с техникой фейд. Продолжительность — 20 минут.')
    kids = row('Детская стрижка (до 2 лет)', 'Детская стрижка до 2 лет. Цена от 1500 ₽. Продолжительность — 30 минут.')
    kids['keywords'] = [dict(text='летов', source='Wordstat', views=100),
                        dict(text='детские стрижки', source='Wordstat', views=5000)]
    search = Search({'мужская стрижка фейд': [('фейд стрижка мужская', 296)],
                     'детская стрижка': [('детские стрижки', 1744), ('стрижка для взрослых', 30210)]})
    items, stats, prompt = preview([cut, kids], search)
    assert stats['regional_checked'] == 2
    assert stats['regional'] == stats['regional_variants'] == stats['regional_related'] == 1
    assert items[0]['search_query']['views'] == 296
    assert '20 минут' in items[0]['proposed_description']
    assert 'до 2 лет' in items[1]['proposed_description'] and 'от 1500 ₽' in items[1]['proposed_description']
    assert items[1]['related_query']['views'] == 1744 and items[1]['related_query']['region_id'] == '2'
    assert not items[1]['keywords'] and not items[1].get('search_query')
    assert prompt['S02']['query'] is None and '1744' not in json.dumps(prompt)
    assert sum(q[1] == 'детская стрижка' for q in search.calls) == 1
    assert service_seo.review_catalog(items, prepare=True) == items
    assert not service_seo.query_for(kids['original'], [items[1]['related_query']], '')


def test_category_cache_resumes_after_quota_and_keeps_city_and_scope_separate():
    search = Search({'детская стрижка': WordstatRateLimited(retry_after=61)})
    cache = {}
    first = row('Детская стрижка метро Озерки')
    second = row('Детская стрижка у метро Пионерская')
    lookup = setup_service_editor.regional_queries
    error = pytest.raises(WordstatRateLimited, lookup, CITY, [first], search, checkpoint=cache)
    assert not error.value.partial
    search.replies['детская стрижка'] = [('детская стрижка', 71)]
    assert lookup(CITY, [first], search, checkpoint=cache)[first['original']][0]['views'] == 71
    assert lookup(CITY, [second], search, checkpoint=cache)[second['original']][0]['views'] == 71
    assert search.calls.count(('2', first['original'])) == 1
    assert search.calls.count(('2', 'детская стрижка')) == 2
    search.replies['детская стрижка'] = [('детская стрижка', 16)]
    assert lookup('Омск', [first], search, checkpoint=cache)[first['original']][0]['views'] == 16
    assert not lookup(CITY, [second], search, checkpoint=cache,
                      profile={'excluded': ['детская стрижка']})[second['original']]


def test_no_weak_substitution_or_unrelated_rewrite_on_missing_data():
    rows = [row('Стрижка чёлки'), row('Уход за лицом без массажа'), row('Стрижка +7 812 555 55 55')]
    search = Search({'Стрижка чёлки': [('стрижка с челкой', 4567), ('стрижка без челки', 99)],
                     'Уход за лицом без массажа': [('массаж лица', 6000)]})
    drafts, stats, prompt = preview(rows, search)
    assert stats['regional_checked'] == 2 and not stats['regional_related'] and not stats['regional']
    assert not any(d.get('reason') for d in drafts)
    assert not any('812' in text for _, text in search.calls)
    assert not service_demand.alternatives('Уход за лицом без массажа')
    assert all(not item['query'] for item in prompt.values())


def test_direct_match_uses_inflection_but_never_swaps_an_option_or_uses_a_zero_result():
    lesson = row('Обучение макияжу для себя')
    search = Search({lesson['original']: [('макияж для себя обучение', 94), ('визажист обучение', 8000)]})
    drafts, stats, _ = preview([lesson], search)
    assert len(search.calls) == 1 and stats['regional_variants'] == 1
    assert drafts[0]['keywords'][0]['views'] == 94
    assert not service_demand.equivalent('Маникюр без покрытия', 'Маникюр с покрытием')
    assert not service_demand.equivalent('Массаж 60 минут', 'Массаж 90 минут')
    assert not service_demand.equivalent('Стрижка чёлки', 'Стрижка с чёлкой')
    assert not service_demand.equivalent('Окрашивание волос рядами', 'Окрашивание волос рядом')
    assert not service_demand.equivalent('Контуринг', 'Контуринги')
    assert ('ремонт часов на дому', 'variant') in service_demand.alternatives('Ремонт часов с выездом на дом')
    assert ('пошив костюма', 'broader') in service_demand.alternatives('Пошив костюма на заказ')
    short = row('Прокол ушей аппаратом')
    search = Search({'прокол ушей': [('прокол ушей', 0), ('прокол ушей бесплатно', 25)]})
    assert not preview([short], search)[1]['regional_related']


@pytest.mark.parametrize('title,original,lead', [
    ('Ремонт экрана', 'Замена экрана. Проверка изображения. Доплата за срочность - до 1 500 ₽.',
     'Замена экрана. Доплата за срочность — до 1 500 ₽.'),
    ('Диагностика двигателя', 'Диагностика двигателя с помощью сканера. Срок до 2 часов.',
     'С помощью сканера проводим диагностику двигателя.'),
    ('Обучение рисунку', 'Индивидуальное обучение рисунку. Разбор работ и подбор материалов.',
     'Разбор работ и подбор материалов.'),
])
def test_individual_copy_uses_actual_method_program_and_charges(title, original, lead):
    source = row(title, original)
    draft, = service_seo.review_catalog([source], prepare=True)
    assert draft['reason'] and draft['proposed_description'].startswith(lead)
    assert draft['description'] == original and source == row(title, original)
    assert service_seo.review_catalog([draft], prepare=True) == [draft]
    for protected in (dict(source, accepted=True), dict(source, price_conflict=True)):
        assert not service_seo.review_catalog([protected], prepare=True)[0].get('reason')


def test_model_can_write_an_active_sentence_but_cannot_invent_a_fact():
    source = row('Подбор оттенка', 'Подбор оттенка. Продолжительность — 20 минут.')

    def edit(description):
        result, stats = setup_service_editor.edit_catalog(
            [source], {'city': CITY}, [], [], 'b', 'u', 'ref',
            generate=lambda *_: json.dumps(dict(edits=[dict(id='S01', action='write', description=description)])),
            regional=lambda *_: {})
        return result[0], stats
    draft, stats = edit('Подбор оттенка занимает 20 минут.')
    assert stats['written'] == 1 and draft['ai_edit'] == 'written'
    for text in ('Подбор оттенка занимает 10 минут.', 'Подбор оттенка занимает 20 минут. Бесплатная укладка.',
                 'Подбор оттенка занимает 20 минут. Проверяем кожу головы.'):
        draft, stats = edit(text)
        assert not stats['written'] and not draft.get('ai_edit')
