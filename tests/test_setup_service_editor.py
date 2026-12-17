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


@pytest.mark.parametrize('raw,code', [
    ('broken', 'invalid_json'), ('[]', 'invalid_response'), ('{"edits":[]}', 'missing_id'),
    ('{"edits":[{"id":"S01","action":"secret text from the model"}]}', 'invalid_action'),
    ('{"edits":[{"id":"S01","action":"keep"},{"id":"S01","action":"skip"}]}', 'duplicate_id'),
])
def test_broken_answers_count_as_missing_without_persisting_raw_output(raw, code):
    rows, stats = run([dict(ROW, key='a' * 64)], lambda *_: raw)
    assert stats['missing'] == 1 and stats['assessed'] == stats['rejected'] == 0
    assert stats['missing_reasons'] == {code: 1}
    assert stats['decisions'] == [dict(key='a' * 64, position=1, status='missing', reason=code)]
    assert rows[0]['proposed_description'] == DETAIL
    assert 'secret' not in json.dumps(stats)


def test_provider_failure_does_not_hide_exclusions_or_log_credentials():
    def offline(*_):
        raise RuntimeError('secret')

    services = [dict(ROW, accepted=True), dict(ROW, price_conflict=True), dict(ROW, previous_name='Other'),
                dict(ROW, key='secret'), dict(original='', description='')]
    _, stats = run(services, offline)
    assert stats['missing_reasons'] == {'provider_error': 1}
    assert [d['reason'] for d in stats['decisions']] == [
        'approved', 'price_conflict', 'manual_edit', 'provider_error', 'missing_title']
    assert stats['missing'] == 1 and stats['rejection_reasons'] == {}
    assert 'secret' not in json.dumps(stats)


def test_same_catalog_totals_can_have_different_causes_and_position_numbers_do_not_restart():
    services = [dict(original=f'Ремонт {n}', description=f'Проверка изделия. Проверка изделия. Цена от {1000 + n} ₽.')
                for n in range(63)]

    def decisions(prompt, *_):
        edits = []
        for key, row in json.loads(prompt.splitlines()[-1])['services'].items():
            name = row['title']
            if name in first:
                edits.append(dict(id=key, action='keep', before=None))
            elif name in unchanged:
                edits.append(dict(id=key, action='skip'))
            elif name in wrong_price:
                edits.append(dict(id=key, action='replace', before='от', after='до'))
            else:
                edits.append(dict(id=key, action='replace', before='Примерка', after='Примеряем'))
        return json.dumps(dict(edits=edits))

    first = {s['original'] for s in services[:8]}
    unchanged = {s['original'] for s in services[8:12]}
    wrong_price = {s['original'] for s in services[12:32]}
    _, stats = run(services, decisions)
    assert [stats[k] for k in ('assessed', 'selected', 'skipped', 'written', 'rejected')] == [63, 8, 4, 0, 51]
    assert stats['rejection_reasons'] == {'terms_changed': 20, 'span_not_found': 31}
    assert stats['decisions'][12]['reason'] == 'terms_changed'
    assert stats['decisions'][32]['reason'] == 'span_not_found'
    assert [d['position'] for d in stats['decisions']] == list(range(1, 64))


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


def test_every_service_including_empty_protected_duplicate_and_late_names(monkeypatch):
    calls = []

    class Client:
        def get_regions_tree(self):
            return TREE

        def get_popular_queries(self, keywords, region):
            name = keywords[0]
            calls.append(name)
            if name == 'Диагностика':
                raise TimeoutError
            if name == 'Новый уход':
                return [{'topRequests': []}]
            return [{'topRequests': [{'phrase': name, 'count': '7'}]}]

    monkeypatch.setattr(setup_service_editor, '_REGION_CACHE', {})
    rows = [dict(original='Педикюр ' + str(i), description='') for i in range(35)]
    rows.extend([dict(original='Диагностика'), dict(original='Новый уход'), dict(original=NAME, accepted=True),
                 dict(original=NAME), dict(original='Стрижка +7 911 333 22 11')])
    found = setup_service_editor.regional_queries(CITY, rows, Client())
    assert len(calls) == 38 and calls.count(NAME) == 1
    assert found['Диагностика'] is None and found['Новый уход'] == []
    assert found[NAME][0]['views'] == 7
    assert rows[-1]['original'] not in found


def test_full_menu_separates_checked_hits_ai_decisions_and_invalid_outputs():
    rows = [dict(original=f'Услуга номер {i}', description='') for i in range(137)]
    batches = []

    def generate(prompt, *args):
        data = json.loads(prompt.splitlines()[-1])['services']
        batches.append(len(data))
        decisions = [dict(id=key, action='skip') for key in data]
        decisions[0] = dict(id='S01', action='write', description='Лучшая цена, гарантия 5 лет')
        return json.dumps(dict(edits=decisions))

    def regional(city, named):
        return {item['original']: [] for item in named[:-1]}

    result, stats = setup_service_editor.edit_catalog(
        rows, dict(city=CITY), [], [], 'owner', 'branch', 'run', generate=generate, regional=regional)
    assert len(result) == stats['assessed'] == stats['total'] == sum(batches) == 137
    assert stats['regional_checked'] == 136 and not stats['regional']
    assert stats['rejected'] == len(batches) and stats['skipped'] + stats['rejected'] == 137
    assert not any(item.get('reason') for item in result)
    assert not stats['written'] and not stats['missing']


def test_rate_limit_returns_completed_prefix_for_resumption(monkeypatch):
    from wordstat_client import WordstatRateLimited

    class Client:
        def get_regions_tree(self):
            return TREE

        def get_popular_queries(self, keywords, region):
            if keywords[0] == NAME:
                return [{'topRequests': [{'phrase': NAME, 'count': 17}]}]
            raise WordstatRateLimited(retry_after=90)

    monkeypatch.setattr(setup_service_editor, '_REGION_CACHE', {})
    error = pytest.raises(WordstatRateLimited, setup_service_editor.regional_queries,
                          CITY, [ROW, dict(original='Полировка')], Client())
    assert error.value.retry_after == 90
    assert error.value.partial[NAME][0]['views'] == 17


def test_network_demand_isolated_by_branch_even_for_identical_service_names(monkeypatch):
    from services import setup_service_job

    calls = []
    prompts = []
    snapshot = dict(profile=dict(city=CITY), reviews=[NAME + ' долго'], sources=[],
                    branches={'child': dict(city='Москва')},
                    items=[dict(ROW, source_business_id='child'), dict(ROW, source_business_id='main')])
    job = dict(id='job', user_id='owner', business_id='main')
    work = dict(items=[], summary={})

    def queries(city, rows, **options):
        calls.append(city)
        return {NAME: []}

    def generate(prompt, *args):
        prompts.append(json.loads(prompt.splitlines()[-1])['services']['S01']['reviews']['mentions'])
        return '{"edits":[{"id":"S01","action":"skip"}]}'

    monkeypatch.setattr(setup_service_editor, 'regional_queries', queries)
    monkeypatch.setattr(setup_service_editor, '_generate', generate)
    assert setup_service_job._slice(snapshot, job, work) > 0
    assert setup_service_job._slice(snapshot, job, work) == 0
    assert calls == ['Москва', CITY] and prompts == [0, 1]
    assert work['summary']['regional_checked'] == 2


def test_successful_empty_wordstat_messages_count_without_fabricating_keywords(monkeypatch):
    from wordstat_client import WordstatClient

    client = WordstatClient(api_key='fixture', folder_id='fixture')
    replies = iter([{}, {'totalCount': '3'}, {}, {}, None])
    monkeypatch.setattr(client, '_make_request', lambda *_: next(replies))
    monkeypatch.setattr(client, 'get_regions_tree', lambda: TREE)
    monkeypatch.setattr(setup_service_editor, '_REGION_CACHE', {})
    rows = [dict(original=name) for name in ('Уход за волосами', 'Общий массаж 60 минут', 'Массаж стоп')]
    found = setup_service_editor.regional_queries(CITY, rows, client)
    assert found == {'Уход за волосами': [], 'Общий массаж 60 минут': [], 'Массаж стоп': None}


def test_schedule_is_not_a_wordstat_operator_and_service_conditions_stay_intact(monkeypatch):
    title = 'Льготная стрижка для пенсионеров (будни 10:00-13:00)'
    phrase = 'Льготная стрижка для пенсионеров'
    original = dict(original=title, description='По будням с 10:00 до 13:00.')
    calls = []

    class Client:
        def get_regions_tree(self):
            return TREE

        def get_popular_queries(self, keywords, region):
            calls.extend(keywords)
            return [{'results': [{'phrase': phrase, 'count': '2'}]}]

    monkeypatch.setattr(setup_service_editor, '_REGION_CACHE', {})
    evidence = setup_service_editor.regional_queries(CITY, [original], Client())
    assert calls == [phrase] and evidence[title][0]['text'] == phrase
    assert original['original'] == title


def test_editor_allowance_expires_and_never_changes_other_scopes_or_monthly_caps():
    from datetime import datetime, timezone
    from services import ai_spend_budget

    scope = dict(business_id='6f35b1d2-88af-4d8d-bd86-5e55abaf7bc5', task_key='service_copy_generation')
    limits = ai_spend_budget.CLOUD_RU_LIMITS
    day = datetime(2026, 12, 15, tzinfo=timezone.utc)
    ref = 'setup-seo-fixture'
    approved = ai_spend_budget._approved_service_review
    assert approved(limits, day, 'cloudru', scope, ref) == dict(limits, daily_calls=26)
    assert approved(limits, day.replace(day=16), 'cloudru', scope, ref) == limits
    assert approved(limits, day, 'cloudru', dict(scope, business_id='other'), ref) == limits
    assert approved(limits, day, 'cloudru', dict(scope, task_key='news'), ref) == limits
    assert approved(limits, day, 'cloudru', scope, '') == limits
    assert approved(limits, day, 'deepseek', scope, ref) == limits
    policy = approved(limits, day, 'cloudru', scope, ref)
    usage = dict(daily_tokens=76076, monthly_tokens=205618, operation_tokens=0,
                 daily_calls=25, monthly_calls=95, operation_calls=0)
    ai_spend_budget._check(usage, policy, 10000)
    with pytest.raises(ai_spend_budget.BudgetDenied):
        ai_spend_budget._check(dict(usage, daily_calls=26), policy, 10000)
    with pytest.raises(ai_spend_budget.BudgetDenied):
        ai_spend_budget._check(dict(usage, monthly_calls=100), policy, 10000)


def test_editor_requests_every_actual_id_without_two_preselected_answers():
    rows = [dict(original=f'Услуга номер {i}', description='') for i in range(15)]
    seen = []

    def generate(prompt, *args):
        instructions, data = prompt.rsplit('\n', 1)
        keys = list(json.loads(data)['services'])
        seen.append(len(keys))
        assert ', '.join(keys) in instructions
        assert f'из {len(keys)} объектов' in instructions
        assert '"action":' not in instructions
        # A syntactically valid two-decision response is still incomplete.
        return '{"edits":[{"id":"S01","action":"skip"},{"id":"S02","action":"skip"}]}'

    _, stats = run(rows, generate)
    assert seen == [12, 3]
    assert stats['assessed'] == stats['skipped'] == 4
    assert stats['missing'] == 11
    assert stats['missing_reasons'] == {'missing_id': 11}
    assert stats['written'] == stats['selected'] == stats['rejected'] == 0


def test_registration_rechecks_final_demand_without_using_broader_keywords():
    from services.setup_service_job import reconcile_registration_demand

    hit = dict(text='studex прокол ушей', views=36, source='Wordstat', region_id='2',
               region=CITY, match_type='broader', dated='2026-12-16')
    item = dict(key='k', completion_identity='s', keywords=[], related_query=hit)
    record = dict(key='k', state='needs_attention')
    seo = dict(total=1, ready=0, gaps=['s'], status='needs_attention')
    data = dict(registration_check_id='check', services=[item], completion_checkpoint={'results':{'s':record}},
                completion=dict(status='needs_attention', stages={'seo':seo,'posts':{'status':'blocked'}}))
    for invalid in [dict(views=0),dict(region_id=None),dict(match_type='direct'),dict(source='Тема')]:
        item['related_query'] = dict(hit, **invalid)
        reconcile_registration_demand(data)
        assert not data['seo_prepared'] and seo['gaps'] == ['s']
    item['related_query'] = hit
    item['key'] = 'old'
    reconcile_registration_demand(data)
    assert not data['seo_prepared']
    item['key'] = 'k'
    reconcile_registration_demand(data)
    assert not item['keywords'] and item['seo_check']['queries'] == 0
    assert record['scope'] == 'related' and seo['ready'] == seo['related'] == 1
    assert data['seo_prepared'] and not seo['gaps'] and data['completion']['status'] == 'needs_attention'


def test_editor_budget_stop_survives_leases_and_finishes_wordstat(monkeypatch, caplog):
    from services import ai_spend_budget, llm, setup_service_job
    from types import SimpleNamespace

    attempts = []
    def deny(request):
        attempts.append(request.task_key)
        used = dict(monthly_calls=100, daily_calls=0, operation_calls=0,
                    monthly_tokens=237135, daily_tokens=0, operation_tokens=0)
        with pytest.raises(ai_spend_budget.BudgetDenied):
            ai_spend_budget._check(used, ai_spend_budget.CLOUD_RU_LIMITS, 12000)
        return SimpleNamespace(status='budget_exceeded', fallback_reason='cloudru_budget_exceeded')

    monkeypatch.setattr(llm, 'run_llm_task', deny)
    monkeypatch.setattr(setup_service_editor, 'regional_queries',
                        lambda city, items, **opts: {item['original']: [] for item in items})
    job = dict(id='trial', user_id='owner', business_id='point')
    source = [dict(ROW, original=f'Стрижка {n}') for n in range(63)]
    snapshot = dict(items=source, profile=dict(city=CITY), reviews=[], sources=[])
    work = dict(items=[], summary={}, sites=[])
    for index in range(6):
        assert bool(setup_service_job._slice(snapshot, job, work)) == (index < 5)
        work = json.loads(json.dumps(work))
    rows, stats = setup_service_editor.finish_catalog(work['items'], work['summary'])
    assert attempts == ['service_copy_generation']
    assert stats['state'] == 'fallback' and stats['fallback_reason'] == 'budget_exceeded'
    assert stats['budget_limit'] == 'monthly_calls'
    assert stats['assessed'] == 0 and stats['missing'] == stats['regional_checked'] == len(rows) == 63
    assert stats['missing_reasons'] == {'budget_exceeded': 63}
    assert 'budget_exceeded' in caplog.text and DETAIL not in caplog.text


@pytest.mark.parametrize('limit', ['daily_calls', 'monthly_calls', 'operation_calls', 'request_tokens'])
def test_only_shared_call_limits_stop_unrelated_batches(limit):
    from services import ai_spend_budget

    policy = ai_spend_budget.limits('cloudru')
    used = dict(monthly_calls=0, daily_calls=0, operation_calls=0,
                monthly_tokens=0, daily_tokens=0, operation_tokens=0)
    if limit != 'request_tokens':
        used[limit] = policy[limit]
    receipt = {}
    with ai_spend_budget.request_scope(service_editor_limit=receipt):
        with pytest.raises(ai_spend_budget.BudgetDenied):
            ai_spend_budget._check(used, policy, 60001 if limit == 'request_tokens' else 100)
    assert receipt == ({'limit': limit} if limit in ('daily_calls', 'monthly_calls') else {})
    assert ai_spend_budget.limits('cloudru') == policy
