"""Service proposals are based on a single branch's actual catalog, never on search volume alone."""
import pytest

from services import first_listing_report, service_seo, today_map_work


def measured(text, views=27):
    return dict(text=text, source='Wordstat', views=views, dated='2026-07-08')


def service(title, description='', **extra):
    return dict(original=title, description=description, **extra)


def test_measured_specific_query_clarifies_short_title_without_copying_query_facts():
    description = 'Замена масла в двигателе. Стоимость от 1 200 ₽. Фильтр оплачивается отдельно.'
    row = service('Замена масла', description, keywords=[
        measured('масла', 999999), measured('замена масла бесплатно', 2000),
        measured('замена масла в двигателе'), measured('замена масла 500', 5000),
    ])
    edited, = first_listing_report._changes([row])
    assert edited['proposed'] == 'Замена масла в двигателе'
    assert edited['after'] == 'Стоимость от 1 200 ₽. Фильтр оплачивается отдельно.'
    assert edited['search_query'] == dict(text='замена масла в двигателе', views=27, dated='2026-07-08')
    assert 'название' in edited['reason']
    assert not row.get('proposed')
    assert not first_listing_report._changes([dict(row, keywords=[])])


@pytest.mark.parametrize('query', [
    dict(text='женская стрижка', source='Тема из каталога', views=999),
    measured('женская стрижка', 0), measured('женская стрижка', True),
    measured('стрижка'), measured('женская стрижка на дому'), measured('стрижка ли'),
])
def test_unmeasured_or_unsupported_query_cannot_create_an_edit(query):
    assert first_listing_report._changes([service('Стрижка женская', keywords=[query])]) == []


def test_word_order_needs_exact_evidence_and_does_not_duplicate_an_existing_service():
    item = service('Стрижка женская', keywords=[measured('женская стрижка')])
    assert first_listing_report._changes([item])[0]['proposed'] == 'Женская стрижка'
    assert first_listing_report._changes([item, service('Женская стрижка')]) == []


def test_legacy_templates_do_not_survive_or_mutate_approved_versions():
    catalog = [
        service('Ремонт', 'Цена от 500 ₽.', proposed_description='Цена от 500 ₽. Ремонт — Сервис, Омск.'),
        service('Консультация', proposed_description='Консультация — Сервис, Омск.'),
        service('Массаж', 'Продолжительность — 60 минут.', proposed_description='продолжительность 60 минут!'),
        service('Доставка', 'Выезд.', proposed_description='Выезд бесплатно.', price_conflict=True),
        service('Осмотр', 'Осмотр кузова.', proposed_description='Выбранный текст.', accepted=True),
    ]
    reviewed = service_seo.review_catalog(catalog, prepare=True)
    assert reviewed[-1] == catalog[-1]
    assert len(reviewed) == len(catalog)
    assert not first_listing_report._changes(reviewed)
    assert all(s['proposed_description'] == s['description'] for s in reviewed[:-1])


def test_only_unambiguous_matching_source_can_supply_missing_copy():
    own = dict(name='Пошив формы', description='В стоимость входит 1 примерка и подгонка длины.')
    other = dict(name='Пошив пальто', description='В стоимость входит новая подкладка.')
    row = service('Пошив формы', source_variants=[own, other, dict(own, competitor=True, description='Чужая цена')])
    assert first_listing_report._changes([row])[0]['after'] == own['description']
    prepared = service_seo.review_catalog([row], prepare=True)
    assert first_listing_report._changes(prepared)[0]['after'] == own['description']
    row['source_variants'].append(dict(own, description='Примерка оплачивается отдельно.'))
    assert not first_listing_report._changes([row])


def test_content_and_query_evidence_are_stable_even_when_reopened():
    item = service('Окрашивание бровей',
                   'Окрашивание бровей краской или хной с подбором оттенка. Стойкость до 4 недель. Включает коррекцию формы.',
                   keywords=[measured('бровей ли'), measured('брови', 500), measured('окрашивание бровей')])
    reviewed = service_seo.review_catalog([item], prepare=True)
    assert reviewed == service_seo.review_catalog(reviewed, prepare=True)
    assert reviewed[0]['proposed'] == 'Окрашивание бровей краской или хной'
    assert reviewed[0]['proposed_description'] == 'Подбираем оттенок. Услуга включает коррекцию формы. Стойкость до 4 недель.'
    assert 'бровей ли' not in [q['text'] for q in reviewed[0]['keywords']]
    assert reviewed[0]['reason'] and reviewed[0]['search_query']['views'] == 27
    assert first_listing_report._changes([item]) == first_listing_report._changes(reviewed)


def test_separate_business_facts_from_boilerplate_and_preserve_qualifiers():
    rows = [
        service('Ремонт обуви', 'Замена набоек. Замена набоек. Цена от 900 ₽. Срок до 3 дней.'),
        service('Замена стекла', 'Гарантируем лучший результат. Запишитесь сейчас!'),
        service('Укладка', 'Укладка. Индивидуальный подход к каждому.'),
    ]
    changes = first_listing_report._changes(rows)
    assert len(changes) == 1
    assert changes[0]['after'] == 'Замена набоек. Цена от 900 ₽. Срок до 3 дней.'
    assert 'search_query' not in changes[0]


def test_repeated_descriptions_and_advertising_endings_are_not_offered():
    same = 'Две примерки входят в стоимость.'
    end = ' Наши специалисты всегда готовы помочь с выбором.'
    assert not first_listing_report._changes([
        service('Юбка', proposed_description=same), service('Платье', proposed_description=same),
        service('Печать', proposed_description='Печать на хлопке.' + end),
        service('Вышивка', proposed_description='Вышивка на льне.' + end),
    ])


def test_explanation_does_not_reopen_a_completed_order():
    offer = dict(kind='update_yandex_services', changes=[dict(id='one', name='Пошив', before='', after='С примеркой')])
    version = today_map_work._offer_version(offer)
    offer['changes'][0].update(reason='Пояснение', search_query=measured('пошив'))
    assert today_map_work._offer_version(offer) == version
    offer['changes'][0].update(after='Две примерки')
    assert today_map_work._offer_version(offer) != version


@pytest.mark.parametrize('draft', [
    'Срок до 2 дней. Цена 500 ₽.', 'Срок до 1 дня. Цена от 500 ₽.',
    'Срок до 2 дней. Цена от 500 ₽. Доставка бесплатно.',
])
def test_existing_drafts_cannot_upgrade_prices_time_or_benefits(draft):
    assert not first_listing_report._changes([
        service('Ремонт', 'Срок до 2 дней. Цена от 500 ₽.', proposed_description=draft)
    ])
