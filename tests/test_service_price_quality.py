import pytest

from services import initial_setup_sources, service_price_quality, service_seo


def entry(name, text, price=None, **other):
    return dict(original=name, description=text, price_text=price, proposed=name,
                proposed_description=text, seo_revision=service_seo.REVISION, **other)


def test_tariffs_keep_every_original_and_give_one_grounded_edit_per_pair():
    items = []
    for kind, text, amount in [
        ('Детская', 'Детская стрижка для детей до 10 лет. Цена от 1500 ₽. Продолжительность — 30 минут.', 1500),
        ('Женская', 'Женская стрижка. Цена от 2500 ₽. Продолжительность — 40 минут.', 2500),
        ('Мужская', 'Мужская модельная стрижка. Цена 2000 ₽. Продолжительность — 20 минут.', 2000),
    ]:
        items.extend(entry(kind + ' стрижка ' + location, text, amount)
                     for location in ('у метро Парк', 'на Садовой'))
    items.extend([
        entry('Окрашивание волос рядом', 'Окрашивание волос в один тон. Цена от 5000 ₽.', 5000),
        entry('Ламинирование волос', 'Ламинирование волос для гладкости, блеска и защиты от повреждений. '
              'Помогает уменьшить пушение и облегчает ежедневную укладку волос.', 1),
    ])
    checked = service_seo.review_catalog(items, prepare=True)
    assert [row['original'] for row in checked] == [row['original'] for row in items]
    assert [row['proposed_description'] for row in checked if row.get('reason')] == [
        'Стрижка для детей до 10 лет занимает 30 минут и стоит от 1500 ₽.',
        'Женская стрижка занимает 40 минут и стоит от 2500 ₽.',
        'Мужская модельная стрижка занимает 20 минут и стоит 2000 ₽.',
        'Окрашивание волос в один тон стоит от 5000 ₽.',
        'Ламинирование помогает уменьшить пушение волос и облегчить ежедневную укладку.',
    ]
    assert checked == service_seo.review_catalog(checked, prepare=True)
    assert len(service_price_quality.analyze(checked)['duplicates']) == 3
    assert not any(item.get('reason') for item in items)


@pytest.mark.parametrize('diff', [
    dict(category='Пакет'), dict(price_text=2600), dict(source_business_id='elsewhere'),
    dict(source_url='other'), dict(price_conflict=True),
])
def test_same_text_does_not_mix_branches_tariffs_or_categories(diff):
    first = entry('Женская стрижка на Садовой', 'Женская стрижка. Цена от 2500 ₽. Продолжительность — 40 минут.', 2500)
    second = dict(first, original='Женская стрижка у метро Парк', **diff)
    assert service_price_quality.analyze([first, second]) is None
    assert list(service_price_quality.suggestions([first, second])) == []


def test_protect_existing_edits_and_do_not_quote_an_inconsistent_price():
    row = entry('Маникюр с покрытием', 'Маникюр с покрытием. Стоимость 2400 ₽.', '2 400 ₽')
    item = dict(row, original='Маникюр')
    assert len(list(service_price_quality.suggestions([item]))) == 1
    for update in [dict(previous_description='Ручная правка'), dict(accepted=True), dict(price_text=1),
                   dict(price_text='до 2400 ₽'), dict(price_conflict=True), dict(reason='Уже проверили')]:
        assert not list(service_price_quality.suggestions([dict(item, **update)]))


def test_price_one_survives_import_but_only_exact_ruble_amounts_are_flagged():
    amounts = [1, 1.0, '1 ₽', '1,00 руб.', '1 500 ₽', '10', '1,50', '1 USD', True, None]
    catalog = initial_setup_sources.catalog_rows({'services': [
        dict(name=f'Услуга {i}', price=price, description='Описание') for i, price in enumerate(amounts)
    ]}, 'https://example.org')
    rows = [dict(row, original=row['name']) for row in catalog]
    assert service_price_quality.analyze(rows)['prices'] == [f'Услуга {i}' for i in range(4)]
    assert rows[0]['price_text'] == '1'
    assert 'price_text' not in rows[-1]
    foreign, = initial_setup_sources.catalog_rows({'services': [
        dict(name='Консультация', description='Описание', price=1, currency='USD')
    ]}, 'https://example.org')
    assert service_price_quality.analyze([dict(foreign, original=foreign['name'])]) is None
    empty = service_price_quality.analyze([entry('Салон красоты рядом', '')])
    assert empty['search_titles'] == empty['missing'] == ['Салон красоты рядом']


def test_duration_needs_a_matching_answer_and_cannot_drop_extra_conditions():
    row = entry('Общий массаж 90 минут', '2 ч Общий массаж. Продолжительность — 90 минут.', 4500, key='m')
    options = service_price_quality.duration_options(row)
    assert options['minutes'] == [90, 120]
    assert not service_seo.review_catalog([row], prepare=True)[0].get('reason')
    chosen = dict(row, duration_answer=dict(source=options['source'], choice=120))
    assert service_price_quality.duration_proposal(chosen)['proposed'] == 'Общий массаж 120 минут'
    for update in [dict(source_business_id='other'), dict(price_text=5000), dict(accepted=True),
                   dict(previous_description='Ручная правка'), dict(description=row['description'] + ' Только по будням.'),
                   dict(description='2 ч Общий массаж. Продолжительность — 120 минут.'),
                   dict(duration_answer=dict(source=options['source'], choice=60))]:
        assert not service_price_quality.duration_proposal(dict(chosen, **update))


def test_registration_offer_and_report_agree_on_edits_for_one_branch():
    from services import first_listing_report, registration_map_onboarding
    url = 'https://yandex.ru/maps/org/1234567/'
    rows = [entry('Женская стрижка ' + location, 'Женская стрижка. Цена от 2500 ₽. Продолжительность — 40 минут.',
                  2500, key=location, source_business_id='selected', source_url=url)
            for location in ('на Садовой', 'у метро Парк')]
    other = dict(rows[0], key='other', source_business_id='second')
    setup = dict(items=[other, *rows], dirty='false')
    items, changes = registration_map_onboarding.service_changes(setup, 'selected', url)
    assert len(items) == 2
    assert len(changes) == len(first_listing_report._changes(rows)) == 1
    assert changes[0]['key'] == 'на Садовой'
    assert registration_map_onboarding.service_changes(setup, 'selected', url.replace('1234567', '7654321')) == ([], [])
    assert not registration_map_onboarding.service_changes(dict(setup, dirty='true'), 'selected', url)[1]


def test_merge_is_a_separate_source_bound_draft_and_can_be_reconsidered():
    text = 'Женская стрижка. Цена от 2500 ₽. Продолжительность — 40 минут.'
    names = ['Женская стрижка на Садовой', 'Женская стрижка у метро Парк']
    rows = [entry(name, text, 2500, key=str(i), source_business_id='point') for i, name in enumerate(names)]
    data = dict(services=[dict(row) for row in rows])
    issue, = service_price_quality.analyze(rows, business='point')['decisions']
    payload = dict(source=issue['source'], choice='merge', title='Не от клиента', names=['Другая услуга'])
    assert not service_price_quality.save_decision(data, 'other', payload, 'owner')
    assert service_price_quality.save_decision(data, 'point', payload, 'owner')
    stored = data['price_review'][issue['source']]
    assert stored['title'] == 'Женская стрижка' and stored['aliases'] == names
    assert stored['description'] == text and stored['actor_id'] == 'owner'
    assert data['services'] == rows
    for choice in ('keep', 'later'):
        assert service_price_quality.save_decision(data, 'point', dict(payload, choice=choice), 'owner')
        updated = service_price_quality.analyze(rows, business='point', answers=data['price_review'])
        assert updated['decisions'][0]['choice'] == choice
        assert 'aliases' not in data['price_review'][issue['source']]
    for row in data['services']:
        row['price_text'] = 2600
    assert not service_price_quality.save_decision(data, 'point', payload, 'owner')
    assert service_price_quality.analyze(data['services'], business='point', answers=data['price_review'])['decisions'][0]['choice'] is None


def test_price_suggestion_uses_only_unique_branch_evidence():
    row = entry('Биоботокс для волос', 'Описание процедуры', '1 ₽', key='one', category='Уход', source_url='primary')
    price = dict(name=row['original'], category='Уход', price_text='от 2 500 ₽')
    source = dict(kind='website', status='ready', catalog=[price])
    def current(**sources):
        return service_price_quality.analyze([row], sources=sources, business='point')['decisions'][0]
    assert current(one=source)['suggestion'] == 'от 2500 ₽'
    for other in [dict(source, competitor=True), dict(source, status='added'), dict(source, url='primary'),
                  dict(source, business_id='other'), dict(source, source_business_id='other')]:
        assert current(one=other)['suggestion'] is None
    for changes in [dict(category='Пакет'), dict(currency='USD'), dict(business_id='another'),
                    dict(source_business_id='another'), dict(name='Биоботокс'), dict(price_conflict=True)]:
        assert current(one=dict(source, catalog=[dict(price, **changes)]))['suggestion'] is None
    conflict = current(one=source, two=dict(source, kind='map', catalog=[dict(price, price_text='3800')]))
    assert conflict['conflicting'] and conflict['suggestion'] is None
    data = dict(services=[row])
    payload = dict(source=current()['source'], choice='price')
    for invalid in (None, '0', -1, True, '1', 'от 1.0 ₽', ' USD 200', '1e3', '999 999 999', '2–4 тысячи'):
        with pytest.raises(ValueError):
            service_price_quality.save_decision(data, 'point', dict(payload, amount=invalid), 'owner')
    assert 'price_review' not in data
    with pytest.raises(ValueError):
        service_price_quality.save_decision(data, 'point', dict(payload, choice='merge'), 'owner')
    assert service_price_quality.save_decision(data, 'point', dict(payload, amount='от 2 500,50'), 'owner')
    assert data['price_review'][payload['source']]['amount'] == 'от 2500,50 ₽'
    assert row['price_text'] == '1 ₽'


def test_website_price_requires_one_explicit_ruble_offer():
    offer = dict(priceCurrency='RUB', price=2700)
    assert initial_setup_sources._website_price(dict(offers=[offer]))['reference_price'] == '2700'
    for candidate in (None, [offer, offer], dict(price=3), dict(offer, priceCurrency='EUR'), dict(offer, price='сегодня')):
        assert initial_setup_sources._website_price(dict(offers=candidate)) == {}
