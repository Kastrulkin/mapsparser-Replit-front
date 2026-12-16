from datetime import datetime, timezone
from services.initial_setup_result_history import setup_results, dedupe_result_history

CUTOFF = datetime(2026, 12, 9, tzinfo=timezone.utc)

def row():
    return {'business_id': 'oliver', 'business_name': 'Оливер', 'updated_at': CUTOFF,
            'data': {'declared_services': [{'name': 'Стрижка'}], 'seo_prepared': True,
                     'seo_research': {'observed_at': '2026-12-10T10:00:00Z', 'region': 'Санкт-Петербург'},
                     'services': [{'proposed': 'Мужская стрижка', 'accepted': False,
                                   'keywords': [{'text': ' Стрижка ', 'views': 100},
                                                {'text': 'стрижка', 'views': 100},
                                                {'text': 'Без частотности'}]}]}}

def test_setup_shows_real_keywords_and_pending_optimization_without_claiming_apply():
    result = setup_results(row(), CUTOFF)
    assert len(result) == 2
    assert result[1]['title'] == 'Собрали SEO-ключи — 1'
    assert 'ожидают проверки' in result[1]['description']
    assert 'Применение не подтверждено' in result[0]['description']
    assert result[1]['action']['url'] == '/dashboard/card?tab=services&business_id=oliver'

def test_dirty_or_undated_seo_is_not_reported_complete():
    item = row(); item['data']['seo_dirty'] = True
    assert len(setup_results(item, CUTOFF)) == 1
    item['data']['seo_dirty'] = False; item['data']['seo_research'] = {}
    assert len(setup_results(item, CUTOFF)) == 1

def test_old_results_not_rebased_to_today():
    assert setup_results(row(), datetime(2026, 12, 11, tzinfo=timezone.utc)) == []

def test_same_period_plan_versions_deduped_without_crossing_businesses():
    def plan(business, identity, timestamp):
        return {'business_id': business, 'id': identity, 'kind': 'content_plan_prepared',
                'title': 'План', 'description': '13 тем · 10 декабря – 8 января', 'occurred_at': timestamp}
    result = dedupe_result_history([plan('a','old','2026-12-10T10:00:00'),
                                   plan('a','new','2026-12-10T13:00:00'),
                                   plan('b','other','2026-12-10T11:00:00')])
    assert {item['id'] for item in result} == {'new','other'}
