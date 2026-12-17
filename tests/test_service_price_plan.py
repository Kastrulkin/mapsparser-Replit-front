from copy import deepcopy

import pytest

from services import service_price_plan, service_price_quality, service_seo, today_map_work


def draft():
    cut = 'Детская стрижка для детей до 10 лет. Цена от 1500 ₽. Продолжительность — 30 минут.'
    rows = [
        ('Детская стрижка метро Беговая', cut, '1500'),
        ('Детская стрижка на Савушкина', cut, '1500'),
        ('Биоботокс для волос', 'Уход за волосами. Цена 1 ₽.', '1'),
        ('Ламинирование', '', '1'),
        ('Общий массаж 90 минут', '2 ч Общий массаж. Продолжительность — 90 минут.', '4500'),
    ]
    items = [dict(original=title, key=str(i), description=text, price_text=price, source_business_id='point',
                  source_url='https://yandex.ru/maps/org/123456/', seo_revision=service_seo.REVISION)
             for i, (title, text, price) in enumerate(rows)]
    data = dict(services=items)
    quality = service_price_quality.analyze(items, business='point')
    for decision, answer in zip(quality['decisions'], ['merge', 'price', 'confirm']):
        assert service_price_quality.save_decision(data, 'point', dict(source=decision['source'], choice=answer,
                                                                     amount='от 2500'), 'owner')
    items[-1]['duration_answer'] = dict(source=quality['durations'][0]['source'], choice=90)
    return service_seo.review_catalog(items, prepare=True), data['price_review']


def plan_for(items, answers):
    return service_price_plan.build(items, [item for item in items if item.get('reason')], 'point', answers)


def test_final_list_keeps_sources_and_only_combines_approved_groups():
    items, answers = draft()
    original = deepcopy(items)
    plan = plan_for(items, answers)
    assert original == items
    assert plan['summary']['total'] == 4 and plan['summary']['corrected'] == 1
    assert plan['summary']['pending'] == 0
    first, adjusted, confirmed, massage = plan['rows']
    assert first['source_keys'] == ['0', '1'] and first['proposed'] == 'Детская стрижка'
    assert first['merged_names'] == [item['original'] for item in items[:2]]
    assert adjusted['price_after'] == 'от 2500 ₽' and 'от 2500 ₽' in adjusted['after']
    assert confirmed['price_after'] == '1 ₽' and confirmed['price_confirmed']
    assert massage['minutes'] == 90 and massage['after'] == 'Общий массаж длится 90 минут.'
    source = next(key for key, value in answers.items() if value['choice'] == 'merge')
    answers[source]['choice'] = 'keep'
    distinct = plan_for(items, answers)
    assert distinct['summary']['total'] == 5 and distinct['summary']['kept'] == 1
    assert all(line['separate'] for line in distinct['rows'][:2])
    answers[source]['choice'] = 'later'
    assert plan_for(items, answers)['summary']['pending'] == 1
    items[2]['source_business_id'] = 'other'
    assert plan_for(items, answers) == {'blocked': True}


@pytest.mark.parametrize('fault', ['price', 'missing', 'currency', 'remaining_duplicate', 'minutes', 'copy', 'duplicate_title',
                                   'incorrect_min', 'from', 'old_title', 'unsolicited_price'])
def test_mismatched_snapshot_cannot_verify_the_price_list(fault):
    rows = plan_for(*draft())['rows']
    seen = [dict(name=row['proposed'], description=row['after'], price=row['price_after']) for row in rows]
    assert today_map_work._catalog_matches([dict(items=seen)], rows, full_price=True)
    if fault == 'unsolicited_price':
        rows[2]['price_after'] = ''
    if fault == 'price':
        seen[1]['price'] = '2500'
    if fault == 'missing':
        del seen[2]['price']
    if fault == 'currency':
        seen[1]['currency'] = 'USD'
    if fault == 'remaining_duplicate':
        seen.append(dict(seen[0], name=rows[0]['merged_names'][1]))
    if fault == 'minutes':
        seen[-1]['duration_minutes'] = 120
    if fault == 'copy':
        seen[0]['description'] = 'Прошлая версия'
    if fault == 'duplicate_title':
        seen[2]['name'] = seen[1]['name']
    if fault == 'incorrect_min':
        seen[1]['price_min'] = 1
    if fault == 'from':
        seen[1]['price_from'] = False
    if fault == 'old_title':
        seen[0]['name'] = rows[0]['merged_names'][0]
    assert not today_map_work._catalog_matches(seen, rows, full_price=True)
