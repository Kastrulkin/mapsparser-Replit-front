"""Gate a release against a known sidebar rollback, inspecting active modules only."""
from pathlib import Path
import re
import sys


def check_operator(dist: Path) -> None:
    html = (dist / 'index.html').read_text()
    entry = re.search(r'assets/(index-[^"\s]+\.js)', html)
    if not entry: raise ValueError('Frontend entry is missing')
    root = (dist / 'assets' / entry.group(1)).read_text()
    operators = set(re.findall(r'(OperatorPage-[\w.-]+\.js)', root))
    # The shared chat is lazy-loaded by the active dashboard layout.
    for layout in set(re.findall(r'(DashboardLayout-[\w.-]+\.js)', root)):
        body = (dist / 'assets' / layout).read_text()
        operators.update(re.findall(r'(OperatorPage-[\w.-]+\.js)', body))
    if not operators:
        raise ValueError('Active Operator page is missing')
    for page in operators:
        pending = [page]; seen = {entry.group(1)}; copy = ''
        while pending:
            name = pending.pop()
            if name in seen: continue
            seen.add(name)
            body = (dist / 'assets' / name).read_text()
            copy += body
            pending.extend(re.findall(r'\./([\w.-]+\.js)', body))
        for labels in [('Меню Оператора', 'Меню помощника'), ('Текущая задача',),
                       ('К последним сообщениям',), ('outreach_result_event_id',)]:
            if not any(label in copy for label in labels):
                raise ValueError('Outdated Operator: ' + labels[0])


def check_demo(dist: Path) -> None:
    html = (dist / 'index.html').read_text()
    entry = re.search(r'assets/(index-[^"\s]+\.js)', html)
    if not entry:
        raise ValueError('Frontend entry is missing')
    root = (dist / 'assets' / entry.group(1)).read_text()
    # These sample components are eager imports in App, so inspect the active
    # entry rather than a leftover lazy demo chunk from an earlier release.
    for marker in ['/demo/room', 'demo-coat-care', 'Подтвердить проверку в демо', 'reviewTexts', 'reviewTitle']:
        if marker not in root:
            raise ValueError('Outdated demo: ' + marker)


def check(dist: Path) -> None:
    html = (dist / 'index.html').read_text()
    entry = re.search(r'assets/(index-[^"\s]+\.js)', html)
    if not entry:
        raise ValueError('Frontend entry is missing')
    root = (dist / 'assets' / entry.group(1)).read_text()
    # Check the actual route in the entry, rather than an unrelated newer file
    # left in assets by a previous partial release.
    pages = set(re.findall(r'(PartnershipSearchPage-[\w.-]+\.js)', root))
    if not pages:
        raise ValueError('Active partnerships page is missing')
    for page in pages:
        body = (dist / 'assets' / page).read_text()
        for labels in [('Этапы аутрича', 'Маршрут кампании'), ('Компании',),
                       ('Письма',), ('search_task_id',)]:
            if not any(label in body for label in labels):
                raise ValueError('Outdated partnerships page: ' + labels[0])
        if 'btn-iridescent' not in body and '"brand"' not in body:
            raise ValueError('Missing shared brand treatment in partnerships')
    check_operator(dist)
    check_demo(dist)
    layouts = set(re.findall(r'(DashboardLayout-[\w.-]+\.js)', root))
    if not layouts:
        raise ValueError('Active dashboard layout is missing')
    for layout in layouts:
        text = (dist / 'assets' / layout).read_text()
        for route in ['/dashboard/operator', '/dashboard/partnerships', '/dashboard/influencers', '/dashboard/agents']:
            if route not in text:
                raise ValueError('Missing direct sidebar entry: ' + route)
        seen = {entry.group(1)}
        pending = [layout]
        copy = ''
        while pending:
            name = pending.pop()
            if name in seen:
                continue
            seen.add(name)
            body = (dist / 'assets' / name).read_text()
            copy += body
            pending.extend(re.findall(r'\./([\w.-]+\.js)', body))
        for labels in [('Управление через чат', 'Чат с LocalOS'), ('Автоматизация',)]:
            if not any(label in copy for label in labels):
                raise ValueError('Outdated sidebar: ' + labels[0])


if __name__ == '__main__':
    try:
        check(Path(sys.argv[1]))
    except (ValueError, OSError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
    print('Outreach navigation release check passed')
