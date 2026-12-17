"""No network. Exercise the actual service prompt, edits and final review boundary."""
import json
import re

import pytest

from services import service_copy_privacy, service_demand, service_seo, setup_service_editor
from services.llm.analytics import redact_review_text


MASSAGE = dict(original='Энергетический массаж Access Bars', description=(
    'Уникальная техника Access Bars — энергетический массаж 32 точек на голове '
    'для глубокого расслабления и освобождения от стресса. '
    'Мягкое прикосновение активирует процессы самовосстановления, улучшает сон и ясность мышления. '
    'Сеанс 60–90 минут.'))
DEVICE = dict(original='Прокол ушей Studex System 75 (прокол+серьги)', description=(
    'Безопасный прокол мочек ушей стерильной системой Studex System 75 с минимальной болью и риском. '
    'В стоимость 3500 ₽ включены гипоаллергенные серьги-студекс. '
    'Быстрое заживление под контролем опытного мастера.'))
COLOR = dict(original='Окрашивание волос', description='Подбор оттенка. Цена от 3500 ₽.')


def edit(rows, *decisions, sites=(), region='Москва', hits=None):
    prompts = []

    def generate(prompt, *_):
        prompts.append(json.loads(prompt.splitlines()[-1]))
        return json.dumps(dict(edits=[dict(d, id=f'S{i:02d}') for i, d in enumerate(decisions, 1)]))

    drafts, summary = setup_service_editor.edit_catalog(
        rows, dict(city=region), [], ['Анна Иванова. Подбор оттенка. Телефон +7 911 222 33 44.'],
        'business', 'owner', 'job', generate=generate, regional=lambda *_: hits or {}, sites=sites)
    assert len(prompts) == 1
    return drafts, summary, prompts[0]


def test_public_products_survive_service_prompt_and_selection_without_review_privacy_changes():
    drafts, summary, prompt = edit([MASSAGE, DEVICE], dict(action='keep'), dict(action='keep'))
    assert summary['selected'] == 2 and not summary['written']
    for service, payload, row in zip([MASSAGE, DEVICE], prompt['services'].values(), drafts):
        assert payload['title'] == service['original'] and payload['description'] == service['description']
        assert 'keep' in payload['actions'] and 'write' not in payload['actions']
        assert row['ai_edit'] == 'selected' and row['description'] == service['description']
        assert row['proposed_description'] == payload['proposal']
        assert '[NAME_REDACTED]' in redact_review_text(service['description'])
    assert 'REDACTED' not in json.dumps(prompt)
    assert drafts[0]['proposed_description'] == (
        'Техника Access Bars — энергетический массаж 32 точек на голове. Сеанс длится 60–90 минут.')
    assert drafts[1]['proposed_description'] == (
        'Прокол мочек ушей выполняют стерильной системой Studex System 75. '
        'В стоимость 3500 ₽ включены гипоаллергенные серьги-студекс.')
    assert service_seo.review_catalog(drafts, prepare=True) == drafts


@pytest.mark.parametrize('private', [
    'Анна Иванова', 'John Smith', 'Jane Doe', 'мастер Анна', 'клиент: Access Bars',
    'мастер Studex System 75', 'имя: Анна', 'тел. +7 (999) 123-45-67', 'name@example.org',
    'https://example.org', 't.me/example', '@example', '[NAME_REDACTED]', '[PHONE_REDACTED]',
    'Массаж Анна', 'Массаж Анна Иванова', 'Новая Марка', 'Access Barsova', 'Studex System 76',
])
def test_only_contextual_product_spans_may_pass(private):
    assert service_copy_privacy.sensitive(private)
    text = f'Техника Access Bars. {private}'
    rows, stats, prompt = edit([dict(MASSAGE, description=text)], dict(action='keep'))
    assert prompt['services']['S01'] == dict(title='', description='', query=None, actions=['skip'])
    assert not rows[0].get('ai_edit') and stats['rejected'] == 1
    assert not service_demand.safe_title(f'Массаж Access Bars. {private}')


def test_private_region_keyword_website_and_review_never_join_public_service_prompt():
    row = dict(original='Массаж Access Bars', description='')
    site = dict(url='https://example.org', catalog=[
        dict(name=row['original'], description='Техника Access Bars. Мастер Анна Иванова.')])
    hits = {row['original']: [dict(text='Анна Иванова', source='Wordstat', views=73)]}
    result, counts, prompt = edit([row], dict(action='site'), sites=[site], region='Анна Иванова', hits=hits)
    assert not counts['regional'] and not counts['written'] and not result[0].get('reason')
    assert 'Анна' not in json.dumps(prompt, ensure_ascii=False)
    assert prompt['city'] == '' and prompt['services']['S01']['website'] is None


def test_both_wordstat_entry_points_exclude_names_before_lowercasing(monkeypatch):
    from services.initial_business_setup import _SetupWordstatSearch

    class Search:
        def __init__(self):
            self.calls = []

        def get_regions_tree(self):
            return {'regions': [dict(label='Москва', id='213')]}

        def get_popular_queries(self, phrases, region):
            self.calls.extend(phrases)
            return dict(topRequests=[dict(phrase=phrases[0], count=33)])

    client = Search()
    lookup = _SetupWordstatSearch(live=False)
    lookup.client = client
    assert lookup.lookup('Консультация Анна Иванова') == []
    monkeypatch.setattr(setup_service_editor, '_REGION_CACHE', {})
    found = setup_service_editor.regional_queries(
        'Москва', [dict(original='Консультация Анна Иванова'), MASSAGE, DEVICE], client)
    assert client.calls == [MASSAGE['original'], DEVICE['original']] == list(found)


def test_edit_an_exact_span_or_surface_a_price_without_full_document_generation():
    items, stats, prompt = edit([COLOR], dict(action='replace', before='Подбор оттенка', after='Подбираем оттенок'))
    assert {'replace', 'lead'} <= set(prompt['services']['S01']['actions'])
    assert stats['written'] == 1 and items[0]['proposed_description'] == 'Подбираем оттенок. Цена от 3500 ₽.'
    items, stats, _ = edit([COLOR], dict(action='lead', sentence='Цена от 3500 ₽.'))
    assert stats['written'] == 1 and items[0]['proposed_description'] == 'Цена от 3500 ₽. Подбор оттенка.'


@pytest.mark.parametrize('title,source,expected', [
    ('Массаж спины', 'Массаж спины. Продолжительность — 40 минут.', 'Массаж спины длится 40 минут.'),
    ('Массаж головы', 'Массаж головы. Цена 2500 ₽.', 'Массаж головы стоит 2500 ₽.'),
    ('Мужская стрижка машинкой (2–3 насадки)',
     'Мужская стрижка машинкой (2–3 насадки). Продолжительность — 20 минут.',
     'Мужская стрижка машинкой занимает 20 минут. Используем 2–3 насадки.'),
    ('Стрижка ровный срез на густые волосы',
     'Стрижка ровный срез на густые волосы. Продолжительность — 40 минут.',
     'Подстригаем густые волосы ровным срезом. Стрижка занимает 40 минут.'),
    ('Женские стрижки', 'Женские стрижки. Цена от 2500 ₽. Продолжительность — 40 минут.',
     'Женская стрижка занимает 40 минут и стоит от 2500 ₽.'),
    ('Замена фильтра', 'Замена фильтра. Цена до 3500 ₽. Продолжительность — 20–30 минут.',
     'Замена фильтра занимает 20–30 минут и стоит до 3500 ₽.'),
])
def test_short_tariffs_allow_only_prevalidated_joins(title, source, expected):
    service = dict(original=title, description=source)
    for decision in (dict(action='keep', before='', after=None, sentence=None),
                     dict(action='replace', before=source, after=expected)):
        rows, stats, prompt = edit([service], decision)
        assert 'lead' not in prompt['services']['S01']['actions']
        assert stats['selected'] == 1 and stats['rejected'] == stats['written'] == 0
        assert rows[0]['description'] == source and rows[0]['proposed_description'] == expected
    _, stats, _ = edit([service], dict(action='replace', before=source, after=expected + ' Бесплатно.'))
    assert stats['rejection_reasons'] == {'invalid_span': 1}


def test_conflicting_duration_blocks_suggestions_without_selecting_either_value():
    source = '2 ч Общий массаж. Продолжительность — 90 минут.'
    row = dict(original='Общий массаж 90 минут', description=source)
    drafts, stats, prompt = edit([row], dict(action='write', description='Общий массаж длится 90 минут.'))
    assert prompt['services']['S01']['actions'] == ['skip']
    assert stats['rejection_reasons'] == {'duration_conflict': 1}
    assert not drafts[0].get('reason') and drafts[0]['proposed_description'] == source
    assert not service_seo.conflicting_duration('1 ч Общий массаж. Продолжительность — 60 минут.')


def test_only_provably_repeated_hours_may_be_omitted():
    row = dict(original='Общий массаж 60 минут', description='1 ч Общий массаж. Продолжительность — 60 минут.')
    drafts, stats, _ = edit([row], dict(action='keep'))
    assert drafts[0]['proposed_description'] == 'Общий массаж длится 60 минут.' and stats['selected'] == 1
    assert service_seo.review_catalog(drafts, prepare=True) == drafts
    changed = dict(drafts[0], proposed_description='Общий массаж длится 90 минут.')
    assert not service_seo.review_catalog([changed])[0].get('reason')
    assert not service_seo.review_catalog([dict(row, original='Общий массаж 90 минут')], prepare=True)[0].get('reason')


def test_do_not_turn_skin_claims_into_conditions_or_drop_actual_restrictions():
    row = dict(original='Японский массаж лица Кобидо', description=(
        'Японский массаж Кобидо для естественного омоложения. '
        'Работа с мышцами лица улучшает кровообращение без инвазивных процедур. Длительность 60–90 минут.'))
    drafts, stats, _ = edit([row], dict(action='keep'))
    assert stats['selected'] == 1
    assert drafts[0]['proposed_description'] == (
        'Японский массаж Кобидо длится 60–90 минут. Работа с мышцами лица без инвазивных процедур.')
    restricted = dict(row, description=row['description'].replace(' без ', ' только при покупке курса без '))
    assert not edit([restricted], dict(action='skip'))[0][0].get('reason')


def test_mention_of_cost_can_choose_emphasis_but_never_changes_amount_or_other_services():
    source = [dict(original=title, description=title + '. Цена от 3000 ₽. Продолжительность — 40 минут.')
              for title in ('Окрашивание корней', 'Тонирование волос')]
    items, stats = setup_service_editor.edit_catalog(
        service_seo.review_catalog(source, prepare=True), {}, [], ['Окрашивание корней, цена 1 ₽.'],
        'branch', 'owner', 'job', sites=[], regional=lambda *_: {},
        generate=lambda *_: '{"edits":[{"id":"S01","action":"keep"},{"id":"S02","action":"keep"}]}')
    assert stats['selected'] == 2
    assert items[0]['proposed_description'] == 'Окрашивание корней стоит от 3000 ₽ и занимает 40 минут.'
    assert items[1]['proposed_description'] == 'Тонирование волос занимает 40 минут и стоит от 3000 ₽.'
    assert all('_reviews' not in item for item in items)


@pytest.mark.parametrize('source,active', [
    ('Глубокое очищение кожи головы', 'Глубоко очищаем кожу головы'),
    ('Подбор ухода, процедур и рекомендаций', 'Подбираем уход, процедуры и рекомендации'),
])
def test_active_voice_can_change_cases_but_cannot_swap_service_details(source, active):
    service = dict(original='Консультация', description=source + ' для сухих волос.')
    rows, stats, _ = edit([service], dict(action='replace', before=source, after=active))
    assert stats['written'] == 1
    assert rows[0]['proposed_description'] == active + ' для сухих волос.'
    _, stats, _ = edit([service], dict(action='replace', before=source, after=active + ' и массаж'))
    assert stats['rejection_reasons'] == {'unsupported_fact': 1}


def test_offered_sentence_numbers_can_be_used_without_copying_text_or_reintroducing_claims():
    for sentence in (2, '2'):
        rows, stats, prompt = edit([COLOR, DEVICE], dict(action='lead', sentence=sentence), dict(action='skip'))
        assert prompt['services']['S01']['leads'] == {'2': 'Цена'}
        assert 'lead' not in prompt['services']['S02']['actions']
        assert rows[0]['proposed_description'].startswith('Цена от 3500 ₽.')
        assert stats['written'] == 1


@pytest.mark.parametrize('decision,reason', [
    (dict(action='replace', before='3500', after='2500'), 'terms_changed'),
    (dict(action='replace', before='Подбор', after='Подбор секретного'), 'unsupported_fact'),
    (dict(action='replace', before='косметика', after='подбор'), 'span_not_found'),
    (dict(action='replace', before='оттен', after='цвет'), 'partial_word'),
    (dict(action='lead', sentence='Цена 5000 ₽.'), 'invalid_lead'),
    (dict(action='keep', description='секретного'), 'invalid_fields'),
])
def test_only_fixed_decision_codes_are_logged(decision, reason):
    rows, stats, _ = edit([COLOR], decision)
    assert stats['rejected'] == 1 and stats['rejection_reasons'] == {reason: 1}
    assert stats['decisions'] == [dict(position=1, action=decision['action'], status='rejected', reason=reason)]
    assert 'секретного' not in json.dumps(stats, ensure_ascii=False)
    assert rows[0]['description'] == COLOR['description']


@pytest.mark.parametrize('decision', [dict(action='replace', before='Подбор оттенка', after='Подбираем оттенок'),
                                      dict(action='lead', sentence=2)])
def test_final_catalog_replaces_provisional_decisions_for_cross_batch_collisions(decision):
    rows, decisions = [], []
    for title in ('Окрашивание волос', 'Тонирование волос'):
        draft, stats, _ = edit([dict(COLOR, original=title)], decision)
        assert stats['written'] == 1
        decisions.extend(stats['decisions'])
        rows.extend(draft)
    final, stats = setup_service_editor.finish_catalog(rows, dict(assessed=2, decisions=decisions))
    assert stats['rejected'] == 2 and stats['written'] == 0
    assert stats['rejection_reasons'] == {'duplicate_description': 2}
    assert [d['position'] for d in stats['decisions']] == [1, 2]
    assert all(not d.get('ai_edit') and not d.get('reason') for d in final)


@pytest.mark.parametrize('decision', [
    dict(action='lead', sentence='Цена 3500 ₽.'), dict(action='replace', before='Подбор', after=None),
    dict(action='replace', before='бор', after='бираем'), dict(action='replace', before='Подбор', after='Подбор Анна Иванова'),
    dict(action='replace', before='Подбор оттенка', after='Подбираем оттенок бесплатно'),
    dict(action='replace', before='от 3500 ₽', after='3500 ₽'),
    dict(action='replace', before='Подбор оттенка', after='Подбираем оттенок', description='Всё бесплатно'),
    dict(action='replace', before='оттенка', after='[NAME_REDACTED]'),
    dict(action='replace', before=COLOR['description'], after='Подбираем оттенок за 3500 ₽.'),
    dict(action='write', name='Массаж Access Bars', description='Подбор оттенка. Цена от 3500 ₽.'),
])
def test_invalid_edits_are_not_attributed_to_the_model(decision):
    items, stats, _ = edit([COLOR], decision)
    assert not items[0].get('ai_edit') and stats['rejected'] == 1
    assert items[0]['proposed_description'] == COLOR['description']


@pytest.mark.parametrize('before,decision', [
    ('Подбор оттенка. Подбор цвета.', dict(action='replace', before='Подбор', after='Подбираем')),
    ('Сначала подбор оттенка. Цена от 3500 ₽.', dict(action='lead', sentence='Цена от 3500 ₽.')),
    ('Для детей 500 ₽, для взрослых 700 ₽.', dict(action='replace', before='Для детей 500 ₽, для взрослых 700 ₽',
                                               after='Для детей 700 ₽, для взрослых 500 ₽')),
    ('Подбор для детей до 10 лет или взрослых.', dict(action='replace', before='Подбор для детей до 10 лет или взрослых',
                                                   after='Подбираем для детей до 10 лет и взрослых')),
    ('Подбор цвета не входит в цену.', dict(action='replace', before='Подбор цвета не входит в цену',
                                          after='Не подбираем цвета входит в цену')),
])
def test_distinct_conditions_cannot_be_reassigned_or_reordered(before, decision):
    drafts, stats, _ = edit([dict(COLOR, description=before)], decision)
    assert not stats['written'] and not drafts[0].get('ai_edit')


def test_no_product_rename_masked_draft_or_destructive_refresh():
    for text in ('Техника [NAME_REDACTED].', 'Техника Access Bar.', 'Техника Studex System 75.'):
        proposed = dict(MASSAGE, proposed_description=text)
        assert not service_seo.review_catalog([proposed])[0].get('reason')
    for item in (dict(MASSAGE, accepted=True), dict(DEVICE, price_conflict=True)):
        assert not service_seo.review_catalog([item], prepare=True)[0].get('reason')
    for source in (MASSAGE, DEVICE):
        changed = source['description'].replace('самовосстановления', 'самовосстановления только при курсе').replace(
            'опытного мастера', 'опытного мастера при повторном визите')
        draft, = service_seo.review_catalog([dict(source, description=changed)], prepare=True)
        assert not draft.get('reason')


def test_query_and_conditions_are_used_only_together():
    name = 'Первая стрижка ребенка в салоне'
    row = dict(original=name, description='Первая детская стрижка. Цена от 1500 ₽. Продолжительность — 30 минут.')
    hit = dict(text='первая детская стрижка', region_id='2', region='Санкт-Петербург',
               views=7, match_type='variant', source='Wordstat')
    rows, _, _ = edit([row], dict(action='keep'), hits={name: [hit]})
    assert rows[0]['proposed_description'] == 'Первая детская стрижка занимает 30 минут. Цена от 1500 ₽.'
    for hits in ({}, {name: [dict(hit, match_type='broader')]}):
        assert not edit([row], dict(action='skip'), hits=hits)[0][0].get('reason')


def test_service_titles_reach_provider_privacy_check_without_reclassifying_people(monkeypatch):
    from cryptography.fernet import Fernet
    from services import llm
    from services.llm.contracts import LLMTaskResult
    from services.pii_protection.engines import EngineResult, Finding
    from services.pii_protection.gateway import MemoryStore, PIIProtectionError, ProtectionService, Scope

    class Detector:
        def scan(self, text):
            # Simulate a second false positive from a name/organization detector.
            findings = [Finding(m.start(), m.end(), 'PERSON') for m in re.finditer(
                r'Access Bars|Studex System 75|Анна Иванова', text)]
            return EngineResult(text, findings)

    service = ProtectionService(Detector(), MemoryStore(), Fernet.generate_key())
    scope = Scope('business', 'owner', 'test')
    seen = []

    def transport(request):
        assert request.task_key == 'service_copy_generation'
        assert request.pipeline_id == request.usage_reference == 'job:0'
        exchange = service.protect(request.prompt, scope, request.pii_policy, public_context=request.pii_public_context)
        seen.append((request, exchange.text))
        return LLMTaskResult(status='completed', content='{"edits":[]}')

    monkeypatch.setattr(llm, 'run_llm_task', transport)
    setup_service_editor.edit_catalog(
        [MASSAGE, DEVICE, COLOR], {}, [], [], 'business', 'owner', 'job', sites=[], regional=lambda *_: {})
    request, body = seen[0]
    rows = json.loads(body.splitlines()[-1])['services']
    for service_row, data in zip([MASSAGE, DEVICE, COLOR], rows.values()):
        assert data['title'] == service_row['original']
        assert data['description'] == service_row['description']
    assert {s.value for s in request.pii_public_context} == {'Access Bars', 'Studex System 75'}
    with pytest.raises(PIIProtectionError, match='PII_PUBLIC_CONTEXT_INVALID'):
        service.protect(request.prompt, Scope('other', 'owner', 'test'), 'content',
                        public_context=request.pii_public_context)
    raw = 'Техника Access Bars. Анна Иванова. Клиент: +7 (999) 123-45-67. Имя: Studex System 75.'
    exchange = service.protect(raw, scope, 'content', public_context=service_copy_privacy.public_products(raw, 'business'))
    assert 'Access Bars' in exchange.text and 'Studex' not in exchange.text
    assert 'Анна' not in exchange.text
    assert '+7 (999)' not in exchange.text
    assert not service_copy_privacy.public_products('Имя: Access Bars', 'business')
    assert not service_copy_privacy.public_products('Стрижка Анна Иванова', 'business')


def test_remove_only_separate_advertising_not_conditions_or_warranty():
    def review(sentence):
        row = dict(original='Ремонт обуви', description=(
            f'Меняем подошву на зимней обуви. {sentence} В стоимость включены материалы.'))
        return service_seo.review_catalog([row], prepare=True)[0]
    result = review('Гарантируем идеальный результат!')
    assert result['proposed_description'] == 'Меняем подошву на зимней обуви. В стоимость включены материалы.'
    for text in ('Гарантируем идеальный результат при замене пары.', 'Гарантируем возврат в течение 7 дней.'):
        draft = review(text)
        assert draft['proposed_description'] == draft['description']


def test_course_amount_and_discount_remain_together():
    row = dict(original='Курс массажа (8 сеансов)', description=(
        'Курс массажа из 8 сеансов для естественного омоложения. '
        'Процедура гарантирует стойкий результат. '
        'Экономия 1200 рублей при покупке курса — 10 800 вместо 12 000.'))
    draft, = service_seo.review_catalog([row], prepare=True)
    assert draft['proposed_description'] == (
        'Курс массажа из 8 сеансов. Экономия 1200 рублей при покупке курса — 10 800 вместо 12 000.')
    for size in (7, 18):
        mismatch = dict(row, original=f'Курс массажа ({size} сеансов)')
        assert not service_seo.review_catalog([mismatch], prepare=True)[0].get('reason')
