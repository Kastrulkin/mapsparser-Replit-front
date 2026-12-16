"""Ground initial content planning in the owner's service declarations."""


def declared_service_context(context, data):
    declarations = data.get('declared_services') or []
    categories = {}
    for draft in data.get('services') or []:
        names = [draft.get('original'), draft.get('proposed'),
                 str(draft.get('source_quote') or '').split(' — ', 1)[0]]
        for name in names:
            if name:
                categories[str(name).strip().casefold()] = draft.get('category') or ''
    services = []
    seen = set()
    for item in declarations:
        name = ' '.join(str(item.get('name') or '').split())
        if not name or len(name) > 240 or name.casefold() in seen:
            continue
        seen.add(name.casefold())
        services.append({'id': None, 'name': name,
            'description': str(item.get('description') or '')[:900],
            'category': categories.get(name.casefold(), ''), 'source': 'owner_setup_declaration'})
    if not services:
        return context
    return {**context, 'services': services, 'setup_services_source': 'owner_setup_declarations'}
