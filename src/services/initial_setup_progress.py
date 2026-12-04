"""Visible preparation outcomes; saving a cabinet does not complete every task."""


def preparation_progress(data, profile, sources, photo_report, *, map_search_budget_used=False):
    own = [source for source in sources if not source.get('competitor')]
    queries = list(data.get('category_keywords', []))
    queries += [query for service in data.get('services', []) for query in service.get('keywords', [])]
    measured = any(isinstance(query.get('views'), int) for query in queries)
    opportunities = data.get('opportunities') or {}
    partner_status = opportunities.get('status')
    if partner_status in ('queued', 'running'):
        partner_progress = 'working', 'Проверяем точку по адресу, ищем партнёров рядом и проверяем каталог блогеров.'
    elif not profile.get('city') or (partner_status == 'ready' and not opportunities.get('has_location')):
        detail = 'Уточните адрес или пришлите ссылку на карточку на карте.' if profile.get('address') and profile.get('city') else 'Укажите город и адрес компании.'
        partner_progress = 'needs_input', detail
    elif opportunities.get('partner_search_unavailable'):
        partner_progress = 'needs_attention', 'Поиск на карте не завершился. Проверьте раздел партнёров и блогеров.'
    elif map_search_budget_used and not opportunities.get('partners'):
        partner_progress = 'needs_attention', 'В базе подборка пуста. Для поиска на карте нужен доступный лимит.'
    elif partner_status == 'ready':
        count = len(opportunities.get('partners') or [])
        detail = f'Кандидаты в радиусе 2 км · {count}' if count else 'В радиусе 2 км подходящих партнёров не найдено.'
        if opportunities.get('location_source') == 'openstreetmap':
            detail += ' Точка по данным OpenStreetMap (© OpenStreetMap contributors, ODbL).'
        partner_progress = 'ready', detail
    else:
        partner_progress = 'needs_attention', 'Запустите подбор партнёров и блогеров.'
    photo = photo_report or {}
    return [
        {'key': 'sources', 'label': 'Данные и услуги из источников',
         'status': 'ready' if own and all(source.get('status') == 'ready' for source in own) else 'needs_attention',
         'detail': 'Данные собраны; полноту каталога проверяет владелец.'},
        {'key': 'seo', 'label': 'Семантика и предложения SEO',
         'status': 'working' if data.get('draft_job', {}).get('id') else 'needs_attention' if data.get('seo_dirty') else 'ready' if measured else 'needs_attention',
         'detail': 'Источники обновились. Обновите услуги и SEO.' if data.get('seo_dirty') else 'Есть запросы с подтверждённой частотностью.' if measured else 'Есть только темы. Частотность запросов пока не подтверждена.'},
        {'key': 'photos', 'label': 'Фотографии и рекомендации',
         'status': 'working' if photo.get('status') in ('queued', 'running') else 'needs_input' if photo.get('status') != 'ready' or photo.get('missing') or photo.get('review') else 'ready',
         'detail': 'Проверьте подборку и список недостающих материалов.' if photo.get('status') == 'ready' else 'Запустите проверку фотографий.'},
        {'key': 'opportunities', 'label': 'Партнёры и блогеры',
         'status': partner_progress[0], 'detail': partner_progress[1]},
    ]
