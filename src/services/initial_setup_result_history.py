"""Dated, read-only Today results from the existing initial-setup record."""
from datetime import datetime, timezone
from urllib.parse import urlencode


def _date(value):
    if isinstance(value, datetime):
        return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value
    if not isinstance(value, str):
        return None
    try:
        return _date(datetime.fromisoformat(value.replace('Z', '+00:00')))
    except ValueError:
        return None


def setup_results(row, cutoff):
    data = row.get('data') or {}
    if not isinstance(data, dict):
        return []
    services = [item for item in data.get('services', []) if isinstance(item, dict)]
    proposals = [item for item in services if not item.get('accepted') and
                 (item.get('proposed') or item.get('proposed_description'))]
    observed = _date((data.get('seo_research') or {}).get('observed_at'))
    updated = _date(row.get('updated_at'))
    business_id = row['business_id']
    url = '/dashboard/card?tab=services&' + urlencode({'business_id': business_id})
    base = {'business_id': business_id, 'business_name': row.get('business_name'),
            'status': 'completed', 'source': 'Первичная настройка',
            'action': {'label': 'Посмотреть результат', 'url': url}}
    result = []
    declared = {item.get('name', '').strip().casefold() for item in data.get('declared_services', [])
                if isinstance(item, dict) and item.get('name', '').strip()}
    if declared and updated and updated >= cutoff:
        result.append({**base, 'id': 'setup-prices:' + business_id, 'kind': 'services_prepared',
                       'title': f'Подготовили новый прайс для {len(declared)} услуг',
                       'description': 'Цены и названия из прайса владельца сохранены для проверки. Применение не подтверждено.',
                       'occurred_at': updated.isoformat(), 'screen': 'services'})
    keywords = {keyword['text'].strip().casefold()
                for service in services for keyword in service.get('keywords', [])
                if isinstance(keyword, dict) and isinstance(keyword.get('text'), str)
                and keyword['text'].strip() and isinstance(keyword.get('views'), (int, float))}
    if data.get('seo_prepared') and not data.get('seo_dirty') and keywords and observed and observed >= cutoff:
        description = 'Уникальные поисковые фразы с частотностью; регион — ' + ((data.get('seo_research') or {}).get('region') or 'указан в исследовании') + '.'
        if proposals:
            description += f' Есть предложения по оптимизации названий и описаний {len(proposals)} услуг — ожидают проверки.'
        result.append({**base, 'id': 'setup-keywords:' + business_id, 'kind': 'search_queries_collected',
                       'title': f'Собрали SEO-ключи — {len(keywords)}',
                       'description': description, 'occurred_at': observed.isoformat(), 'screen': 'services'})
    return result


def load_setup_results(cursor, business_ids, cutoff):
    if not business_ids:
        return []
    cursor.execute("SELECT to_regclass('public.initial_business_setups') table_ref")
    if not cursor.fetchone()['table_ref']:
        return []
    cursor.execute('''SELECT s.business_id,s.data,s.updated_at,b.name business_name
        FROM initial_business_setups s JOIN businesses b ON b.id=s.business_id
        WHERE s.business_id=ANY(%s)''', (business_ids,))
    return [item for row in cursor.fetchall() for item in setup_results(dict(row), cutoff)]


def dedupe_result_history(results):
    """Keep the latest version of a same-period plan, retaining other businesses."""
    unique = {}
    for item in sorted(results, key=lambda value: value.get('occurred_at') or '', reverse=True):
        if item.get('kind') == 'content_plan_prepared':
            key = (item.get('business_id'), item['kind'], item.get('title'), item.get('description'))
        else:
            key = (item.get('business_id'), item.get('id'))
        unique.setdefault(key, item)
    return list(unique.values())
