import json

import pytest

from services import setup_service_editor


NAME = 'Окрашивание бровей'
CITY = 'Санкт-Петербург'
TREE = dict(regions=[dict(label='Россия', children=[dict(label=CITY, id='2')])])
DETAIL = 'Перед окрашиванием мастер подбирает оттенок вместе с клиентом.'
ROW = dict(original=NAME, description='Окрашивание бровей. ' + DETAIL, keywords=[
    dict(text=NAME, views=25399, source='Wordstat')])


def run(items, generate, *, sites=(), preferences=None):
    def queries(city, rows):
        assert city == CITY
        return {NAME: [dict(text=NAME, views=1267, source='Wordstat', region=CITY, region_id='2')]}
    profile = dict(city=CITY, **(preferences or {}))
    return setup_service_editor.edit_catalog(
        items, profile, sites, ['Вера, vera@example.com. Окрашивание бровей. Как выбрать оттенок?'],
        'branch', 'owner', 'job', generate=generate, regional=queries)


def test_unique_city_only_and_regional_provider(monkeypatch):
    assert setup_service_editor.resolve_region(TREE, 'г. Санкт Петербург') == ('2', CITY)
    assert not setup_service_editor.resolve_region(TREE, 'Петербург')
    assert not setup_service_editor.resolve_region(dict(regions=[
        dict(label=CITY, id='2'), dict(label=CITY, id='3')]), CITY)

    class Client:
        def get_regions_tree(self):
            return TREE

        def get_popular_queries(self, keywords, region):
            assert region == '2'
            return dict(topRequests=[dict(phrase=keywords[0], count=1267)])

    monkeypatch.setattr(setup_service_editor, '_REGION_CACHE', {})
    assert not setup_service_editor.regional_queries('Другой город', [ROW], Client())
    result = setup_service_editor.regional_queries(CITY, [ROW, ROW], Client())
    assert result[NAME][0]['views'] == 1267
    assert result[NAME][0]['region'] == CITY


def test_review_privacy_and_regional_query_outrank_unscoped_snapshot():
    def generate(prompt, *args):
        assert 'Вера' not in prompt and 'example.com' not in prompt
        data = json.loads(prompt.splitlines()[-1])['services']['S01']
        assert data['reviews'] == dict(mentions=1, topics={'варианты': 1})
        assert data['query']['views'] == 1267 and data['query']['region'] == CITY
        return '{"edits":[{"id":"S01","action":"keep"}]}'
    rows, result = run([ROW], generate)
    assert result['assessed'] == result['selected'] == result['regional'] == 1
    assert rows[0]['search_query']['region_id'] == '2'
    assert rows[0]['ai_edit'] == 'selected'
    assert not any(key.startswith('_') for key in rows[0])


def test_website_facts_only_from_single_matching_service_and_origin():
    def generate(prompt, *args):
        assert 'competitor text' not in prompt and 'other service' not in prompt
        return '{"edits":[{"id":"S01","action":"site"}]}'
    site = dict(kind='website', url='https://example.org', status='ready', catalog=[
        dict(name=NAME, description=DETAIL), dict(name='Другое', description='other service'),
        dict(name=NAME, url='https://elsewhere.org/', description='competitor text for another site')])
    other = dict(site, competitor=True, catalog=[dict(name=NAME, description='competitor text for another company')])
    rows, result = run([dict(original=NAME, description='')], generate, sites=[site, other])
    assert rows[0]['proposed_description'] == DETAIL
    assert result['written'] == result['sites'] == 1
    assert rows[0]['ai_edit'] == 'site'
    site['catalog'].append(dict(name=NAME, description='Также есть другое противоречащее описание.'))
    assert not setup_service_editor._site_detail(ROW, [site])


@pytest.mark.parametrize('data', ['broken', '{"edits":[{"id":"S01","action":"skip"},{"id":"S01","action":"keep"}]}',
                                  '{"edits":[{"id":"S01","action":"write","description":"Бесплатно за 20 минут"}]}'])
def test_bad_response_keeps_prior_draft_without_attributing_to_ai(data):
    rows, result = run([ROW], lambda *_: data)
    assert rows[0]['proposed_description'] == DETAIL
    assert not rows[0].get('ai_edit') and result['written'] == 0


def test_model_can_rewrite_but_must_respect_business_exclusions():
    def generate(prompt, *args):
        assert json.loads(prompt.splitlines()[-1])['services']['S01']['query'] is None
        return json.dumps(dict(edits=[dict(id='S01', action='write', name=NAME + ' с подбором оттенка',
                                           description='Мастер обсуждает цвет с клиентом.')]))
    row = dict(ROW, description='С подбором оттенка. Мастер обсуждает цвет с клиентом.')
    items, summary = run([row], generate, preferences=dict(excluded=[NAME.lower()]))
    assert summary['regional'] == 0 and summary['written'] == 1
    assert items[0]['ai_edit'] == 'written'
    assert not items[0].get('search_query')
