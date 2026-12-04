"""Evidence-backed starter posts for the first content plan."""
import re


def prefer_catalog_topics(skeleton, services):
    """Use real services in slots where an unverified story would require reporting."""
    items = skeleton.get('items') or []
    used = {str(item.get('service_id') or '') for item in items if item.get('service_id')}
    remaining = []
    for service in services:
        name = ' '.join(str(service.get('name') or '').split())
        identifier = str(service.get('id') or '')
        if (not name or not identifier or identifier in used
                or re.search(r'\b(рядом|метро)\b|\bсалон красоты\b', name, re.I)):
            continue
        remaining.append((identifier, name))
        used.add(identifier)

    for item in items:
        if item.get('source_kind') == 'business_fact' and str(item.get('theme') or '').casefold() in {'ул', 'г', 'пр'}:
            item['theme'] = 'Как нас найти'
        if remaining and item.get('source_kind') in {'industry_template', 'seasonal', 'seo_keyword', 'fallback'}:
            identifier, name = remaining.pop(0)
            item.update(content_type='service', theme=name, source_kind='service', source_ref=name,
                        service_id=identifier, transaction_id=None, seo_keyword=None, seo_views=0,
                        goal='Показать подтверждённую услугу и помочь записаться.')


def catalog_draft(cursor, item, business, owner_id):
    from services import business_knowledge

    business_id = str(item['business_id'])
    name = str(business.get('name') or '').strip()
    # Test and staging labels must not appear in copy written for customers.
    if name.startswith('ТЕСТ LocalOS · '):
        name = name.split(' · ')[1]
    address = ' '.join(str(business.get('address') or '').split())
    if item['source_kind'] == 'business_fact':
        facts = business_knowledge.planning_facts(cursor, business_id, owner_id)
        fact = next((value['text'] for value in facts if value['id'] == item['source_ref']), '')
        if address and fact and item['theme'] == 'Как нас найти':
            return f'Где находится «{name}»? Наш адрес: {address.rstrip(".")}. Можно построить маршрут по карточке.', [address]
        return '', []

    if item['source_kind'] != 'service' or not item['service_id']:
        return '', []
    cursor.execute("""SELECT name, description FROM userservices
                      WHERE id=%s AND business_id=%s AND is_active IS NOT FALSE""",
                   (item['service_id'], business_id))
    service = cursor.fetchone()
    if not service or not service['name'] or not name:
        return '', []
    title = ' '.join(str(service['name']).split()).rstrip('.')
    if not title or len(title) > 200:
        return '', []
    # The original catalog description is evidence, not an instruction to the writer.
    evidence = [title, address]
    description = ' '.join(str(service['description'] or '').split())
    if description and len(description) <= 260 and not re.search(
            r'https?://|\b(?:бесплат\w*|гаранти\w*|акци\w*|скид\w*|экономи\w*|рубл\w*|морщин\w*)\b|\d\s*₽',
            description, re.I):
        evidence.append(description)
        highlight = description.rstrip('.!?') + '.'
    else:
        highlight = ''
    where = f' Адрес: {address.rstrip(".")}.' if address else ''
    text = f'{title}\n\nУслуга есть в прайсе «{name}».'
    if highlight:
        text += f' {highlight}'
    text += f'{where} Уточнить детали можно по контактам в карточке.'
    return text, evidence


def for_review(user_id, item_id, language, expected_version):
    from database_manager import DatabaseManager
    from services.content_plan_service import generate_draft_for_plan_item, update_content_plan_item
    from services.initial_business_setup import read_business

    result = generate_draft_for_plan_item(user_id, item_id, language, expected_item_version=expected_version)
    outcome = result.get('generation') or {}
    if outcome.get('success') or language != 'ru':
        return result

    with DatabaseManager() as db:
        cursor = db.conn.cursor()
        cursor.execute("""SELECT id,business_id,source_kind,source_ref,service_id,status,theme,
                          draft_text,updated_at::text AS version
                          FROM contentplanitems WHERE id=%s""", (item_id,))
        item = cursor.fetchone()
        if not item or item['status'] != 'planned' or item['draft_text']:
            return result
        business = read_business(cursor, item['business_id'])
        if not business or str(business['owner_id']) != str(user_id):
            return result
        text, evidence = catalog_draft(cursor, item, business, user_id)
        if not text:
            return result
        from services.content_rules import enforce
        from services.operator_social_post_generation import _default_social_post_generator
        from services.content_plan_service import validate_procedure_claims

        try:
            validate_procedure_claims(text, evidence)
            regulated = enforce(cursor, item['business_id'], user_id, text, _default_social_post_generator)
            if regulated != text:
                return result
        except (ValueError, PermissionError):
            return result

    result['plan'] = update_content_plan_item(user_id, item_id, {
        'draft_text': text, 'expected_version': item['version'],
    }, setup_catalog_draft=True)
    result['generation'] = {'success': True, 'status': 'generated', 'source': 'setup_catalog'}
    return result
