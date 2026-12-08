"""Read public communities with platform read access; keep tenant connections scoped."""
import json
import os
import re


def load_binding(cursor, business_id):
    # A platform application token reads public communities without a client login.
    public_token = os.getenv('VK_PUBLIC_READ_TOKEN', '').strip()
    if public_token:
        kind = os.getenv('VK_PUBLIC_READ_TOKEN_KIND', 'service').strip().lower()
        if kind not in ('service', 'user'):
            return None
        return {'token': public_token, 'scope': 'public', 'token_kind': kind}
    from services.social_post_service import _find_active_external_account, _external_account_auth_data
    account = _find_active_external_account(cursor, business_id, ('vk', 'vk_group', 'vk_business'))
    auth = _external_account_auth_data(account)
    token = auth.get('access_token') or auth.get('token')
    group_id = str(auth.get('group_id') or auth.get('community_id') or auth.get('owner_id') or account.get('external_id') or '').lstrip('-')
    if not isinstance(token, str) or not token or not re.fullmatch(r'[1-9][0-9]*', group_id):
        return None
    return {'token': token, 'group_id': group_id, 'scope': 'business',
            'token_kind': 'user' if auth.get('auth_mode') == 'vk_id_oauth' else 'group'}


def read_connected_vk(url, binding, api=None):
    from html import escape
    from services.contact_intelligence_service import extract_contacts_from_html
    from services.initial_setup_sources import _vk_page, _profile_rows, clean, dated, source_url
    from services.outreach_vk_adapter import vk_api_call, VkOutreachAdapterError
    page = _vk_page(url)
    if not page:
        return {'status': 'unavailable', 'note': 'Нужна прямая ссылка на сообщество VK.'}
    if not binding:
        return {'status': 'unavailable', 'note': 'В LocalOS ещё не настроен доступ к публичным страницам VK. Подключать сообщество клиента для этого не требуется.',
                'connection_required': 'vk_public_read'}
    call = api or vk_api_call
    slug = page[1]
    numeric = re.fullmatch(r'(?:public|club)(\d+)', slug)
    group_reference = numeric[1] if numeric else slug
    fields = 'description,contacts,site,city,addresses'
    try:
        try:
            response = call('groups.getById', binding['token'], {'group_ids': group_reference, 'fields': fields})
        except VkOutreachAdapterError as error:
            if numeric or binding.get('scope') != 'public' or error.code != 'vk_provider_failed' or error.retryable:
                raise
            resolved = call('utils.resolveScreenName', binding['token'], {'screen_name': slug})
            resolved = resolved if isinstance(resolved, dict) else {}
            if resolved.get('type') == 'user':
                return {'status': 'link_only', 'note': 'Это личная страница ВКонтакте. Пришлите ссылку на открытое сообщество.'}
            group_reference = str(resolved.get('object_id') or '')
            if resolved.get('type') not in ('group', 'page', 'event') or not re.fullmatch(r'[1-9][0-9]*', group_reference):
                return {'status': 'link_only', 'note': 'ВКонтакте не нашёл сообщество по этой ссылке. Проверьте адрес.'}
            response = call('groups.getById', binding['token'], {'group_ids': group_reference, 'fields': fields})
        groups = response.get('groups', []) if isinstance(response, dict) else response
        group = groups[0] if isinstance(groups, list) and groups and isinstance(groups[0], dict) else {}
        group_id = str(group.get('id') or '')
        if not group_id:
            return {'status': 'unavailable', 'note': 'ВКонтакте не вернул данные сообщества. Проверьте ссылку.'}
        matches_url = group_id == group_reference if group_reference != slug else str(group.get('screen_name') or '').casefold() == slug
        if not matches_url or (binding.get('scope') != 'public' and group_id != binding.get('group_id')):
            return {'status': 'unavailable', 'note': 'Подключение VK относится к другому сообществу. Данные не использованы.'}
        if group.get('is_closed') or group.get('deactivated'):
            return {'status': 'unavailable', 'note': 'Публичные данные этого сообщества VK недоступны.'}
        name = clean(group.get('name'), 250)
        if not name:
            return {'status': 'unavailable', 'note': 'VK API не вернул название сообщества.'}
        description = clean(group.get('description'), 6000)
        city = group.get('city') or {}
        address = (group.get('addresses') or {}).get('main_address') or {}
        profile = _profile_rows(url, name=name, city=city.get('title'), address=address.get('address'),
                                contact_phone=address.get('phone'))
        # Contact fields in the community description must survive an omitted LLM suggestion.
        for contact in extract_contacts_from_html(escape(description), url):
            if contact.get('contact_type') not in ('phone', 'email'):
                continue
            field = 'contact_' + contact['contact_type']
            value = contact['normalized_value']
            if any(row['field'] == field and row['text'] == value for row in profile):
                continue
            rows = _profile_rows(url, **{field: value})
            for row in rows:
                row.update(quote=contact['value'], origin='vk_api')
            profile.extend(rows)
        evidence = [{'url': url, 'text': name + '\n' + description + '\n' + json.dumps(profile, ensure_ascii=False), 'origin': 'vk_api'}]
        catalog, warnings, photos = [], [], []
        kind = binding.get('token_kind', 'user')
        methods = []
        if kind in ('service', 'user'):
            methods.append(('wall.get', {'owner_id': '-' + group_id, 'count': 20, 'filter': 'owner'}))
        else:
            warnings.append('записи: требуется доступ приложения к публичному чтению')
        if kind == 'user':
            methods.append(('market.get', {'owner_id': '-' + group_id, 'count': 40}))
        else:
            warnings.append('каталог товаров: недоступен для этого типа ключа')
        for method, params in methods:
            try:
                value = call(method, binding['token'], params)
            except VkOutreachAdapterError:
                warnings.append('записи' if method == 'wall.get' else 'товары и услуги')
                continue
            for item in (value.get('items', []) if isinstance(value, dict) else [])[:40]:
                if not isinstance(item, dict):
                    continue
                if method == 'wall.get':
                    if str(item.get('owner_id') or '') != '-' + group_id:
                        continue
                    # Only photos attached to this community's own posts; reposts are not traversed.
                    for attachment in (item.get('attachments') or [])[:10]:
                        if not isinstance(attachment, dict) or attachment.get('type') != 'photo':
                            continue
                        sizes = [size for size in (attachment.get('photo') or {}).get('sizes', [])
                                 if isinstance(size, dict) and isinstance(size.get('width'), int)
                                 and isinstance(size.get('height'), int) and isinstance(size.get('url'), str)]
                        if sizes and len(photos) < 24:
                            largest = max(sizes, key=lambda size: size['width'] * size['height'])
                            photos.append({'url': largest['url']})
                    text = clean(item.get('text'), 5000)
                    link = f'https://vk.com/wall-{group_id}_{item.get("id")}' if isinstance(item.get('id'), int) else url
                else:
                    title = clean(item.get('title'), 240)
                    detail = clean(item.get('description'), 900)
                    price = clean((item.get('price') or {}).get('text'), 100)
                    if not title:
                        continue
                    text = ' '.join(filter(None, (title, detail, price)))
                    link = url
                    catalog.append({'name': title, 'description': (detail + (' Цена: ' + price if price else '')).strip(),
                                    'price_text': price, 'url': link, 'quote': text, 'origin': 'vk_api'})
                if text:
                    evidence.append({'url': link, 'text': text, 'origin': 'vk_api'})
        links = []
        if group.get('site'):
            try:
                kind, provider, target = source_url(group['site'])
                links.append({'kind': kind, 'provider': provider, 'url': target, 'found_on': url})
            except ValueError:
                pass
        note = 'Публичные данные сообщества VK получены через LocalOS.' if binding.get('scope') == 'public' else 'Данные сообщества VK получены через подключённый доступ.'
        if warnings:
            note += ' Недоступны: ' + ', '.join(warnings) + '.'
        from services.initial_setup_photos import candidates
        return {'photo_candidates': candidates('vk', {'photos': photos}), 'status': 'ready', 'note': note, 'name': name, 'profile': profile, 'catalog': catalog,
                'facts': [dated(description[:700], url)] if description else [], 'evidence': evidence[:24], 'links': links}
    except VkOutreachAdapterError as error:
        diagnostic = [{'code': error.code}]
        if error.code in ('vk_rate_limit', 'vk_flood_control'):
            return {'status': 'unavailable', 'note': 'ВКонтакте временно ограничил чтение. Повторите позже.', 'diagnostics': diagnostic}
        if error.retryable:
            return {'status': 'unavailable', 'note': 'ВКонтакте не ответил. Повторите чтение.', 'diagnostics': diagnostic}
        if error.code in ('vk_auth_invalid', 'vk_auth_expired'):
            return {'status': 'unavailable', 'note': 'Нужно восстановить доступ LocalOS к публичным страницам ВКонтакте.',
                    'connection_required': 'vk_public_read', 'diagnostics': diagnostic}
        return {'status': 'unavailable', 'note': 'ВКонтакте не отдал данные сообщества. Проверьте ссылку или повторите чтение.',
                'diagnostics': diagnostic}
