"""Private PDF export of the current first-setup proposal."""
from io import BytesIO
from pathlib import Path
import re
from urllib.parse import quote, urlencode, urlsplit
from xml.sax.saxutils import escape, quoteattr

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from services.content_plan_export import display_date


PLATFORMS = {'yandex': 'Яндекс Карты', '2gis': '2ГИС', 'google': 'Google Maps', 'vk': 'ВКонтакте', 'telegram': 'Telegram'}
SOURCE_STATUS = {'ready': 'Прочитано', 'link_only': 'Ссылка сохранена', 'unavailable': 'Данные не получены'}
FIELDS = {'name': 'Название', 'address': 'Адрес', 'city': 'Город', 'website': 'Сайт', 'contact_phone': 'Телефон', 'contact_email': 'Почта'}

FONTS_PATH = Path(__file__).with_name('setup_report_fonts')
SCRIPT_RUN = re.compile(r'([\u0530-\u058f\ufb13-\ufb17]+|[\u0e00-\u0e7f]+)')
SCRIPT_FONTS = {'Armenian': 'LocalOSArmenian', 'Thai': 'LocalOSThai'}


def _font():
    name = 'LocalOSSetup'
    if name not in pdfmetrics.getRegisteredFontNames():
        paths = (
            '/usr/share/fonts/truetype/liberation2/LiberationSans-Regular.ttf',
            '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
            '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
            '/System/Library/Fonts/Supplemental/Arial.ttf',
        )
        font = next((Path(path) for path in paths if Path(path).is_file()), None)
        if not font:
            raise RuntimeError('PDF font unavailable')
        pdfmetrics.registerFont(TTFont(name, str(font)))
    for script, family in SCRIPT_FONTS.items():
        if family not in pdfmetrics.getRegisteredFontNames():
            pdfmetrics.registerFont(TTFont(family, str(FONTS_PATH / f'NotoSans{script}.ttf')))
    return name


def _text(value):
    value = ''.join(c for c in str(value or '') if c in '\n\t' or ord(c) >= 32)
    pieces = SCRIPT_RUN.split(value)
    for index, text in enumerate(pieces):
        safe = escape(text).replace('\n', '<br/>')
        if index % 2 and text:
            script = 'Thai' if '\u0e00' <= text[0] <= '\u0e7f' else 'Armenian'
            safe = f'<font name="{SCRIPT_FONTS[script]}">{safe}</font>'
        pieces[index] = safe
    return ''.join(pieces)


def _link(label, url):
    if url:
        try:
            target = urlsplit(url)
            if target.scheme in ('https', 'http') and target.hostname and not target.username and not target.password:
                return f'<a href={quoteattr(quote(url, safe=":/?%&=#@+;,-._~"))} color="#28477a">{_text(label)}</a>'
        except ValueError:
            pass
    return _text(label)


def render_report(state):
    """Render current results on demand without persisting another copy of the business data."""
    buffer = BytesIO()
    font = _font()
    ink = colors.HexColor('#0f172a')
    muted = colors.HexColor('#475569')
    gold = colors.HexColor('#f59e0b')
    pale = colors.HexColor('#f5f7fa')
    rule = colors.HexColor('#dce3ec')
    body = ParagraphStyle('body', fontName=font, fontSize=10, leading=14, textColor=ink,
                          spaceAfter=6, splitLongWords=True)
    small = ParagraphStyle('small', parent=body, fontSize=9, leading=12, textColor=muted)
    heading = ParagraphStyle('heading', parent=body, fontSize=14, leading=18, spaceBefore=12, spaceAfter=7, keepWithNext=True)
    title_style = ParagraphStyle('title', parent=heading, fontSize=25, leading=30, spaceBefore=2)
    metric = ParagraphStyle('metric', parent=body, fontSize=20, leading=24)
    section_title = ParagraphStyle('section_title', parent=heading, borderColor=rule, borderWidth=.6,
                                   borderPadding=(6, 10, 6, 10), backColor=pale)
    group = ParagraphStyle('entry', parent=body, spaceBefore=6, textColor=colors.HexColor('#253e61'), keepWithNext=True)
    story = []
    written_queries = set()

    def paragraph(value, style=body):
        story.append(Paragraph(_text(value), style))

    def rich(html, style=body):
        story.append(Paragraph(html, style))

    def section(label):
        paragraph(label, section_title)

    def localos(path, **params):
        return 'https://localos.pro/dashboard/' + path + '?' + urlencode({'business_id': state['business_id'], **params})

    def keywords(items):
        for item in items:
            views = item.get('views')
            key = (str(item.get('text', '')).strip().casefold(), views, item.get('source'), item.get('dated'))
            if key in written_queries:
                continue
            written_queries.add(key)
            detail = f'{views:,} показов'.replace(',', ' ') if isinstance(views, int) else 'Частотность не подтверждена'
            paragraph(' · '.join(filter(None, [item.get('text'), detail, item.get('source'), display_date(item['dated']) if item.get('dated') else ''])), small)

    profile = state['profile']
    follow_up = state.get('report_follow_up') or {}
    business_name = profile.get('name') or 'Компания'
    paragraph('Первичная настройка LocalOS', small)
    paragraph(business_name, title_style)
    paragraph('Кабинет сохранён' if state.get('saved') else 'Черновик для согласования', small)
    address = profile.get('address')
    if address and follow_up.get('address_label'):
        address = f'{follow_up["address_label"]} · {address}'
    context = ' · '.join(filter(None, [profile.get('city'), address, state.get('activity_type')]))
    if context:
        paragraph(context)
    sources = state['sources']
    services = state['services']
    queries = {item['text'].strip().casefold() for item in state['category_keywords']}
    queries.update(item['text'].strip().casefold() for service in services for item in service['keywords'])
    ready_sources = sum(source['status'] == 'ready' and not source.get('competitor') for source in sources)
    metrics = [(ready_sources, 'Источники прочитаны'), (len(services), 'Услуги в подборке'),
               (len(queries), 'Поисковые запросы')]
    summary = Table([[(Paragraph(str(number), metric), Paragraph(label, small)) for number, label in metrics]],
                    colWidths=[(A4[0] - 96) / len(metrics)] * len(metrics))
    summary.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), pale),
        ('BOX', (0, 0), (-1, -1), .6, rule),
        ('INNERGRID', (0, 0), (-1, -1), .6, rule),
        ('LINEABOVE', (0, 0), (-1, 0), 1.5, gold),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(summary)
    story.append(Spacer(1, 8))
    rich(_link('Открыть чат настройки', localos('operator', setup=1, scope_type='business')))
    rich(' &nbsp;·&nbsp; '.join([
        _link('Профиль', localos('profile')), _link('Услуги', localos('card', tab='services')),
        _link('Поисковые запросы', localos('card', tab='keywords')), _link('Медиатека', localos('content', tab='media')),
    ]), small)

    requests = follow_up.get('requests') or {}
    if any(requests.values()):
        section('Открытые пункты')
        for key, label in [('photos', 'Фото'), ('data', 'Данные'), ('access', 'Доступы')]:
            if value := requests.get(key):
                rich(f'<b>{_text(label)}</b> · {_text(value)}')

    if state.get('preparation_progress'):
        section('Что проверили')
        status_labels = {'ready': 'Проверено', 'working': 'В работе', 'needs_input': 'Нужны данные', 'needs_attention': 'Требует внимания'}
        for task in state['preparation_progress']:
            paragraph(task['label'] + ' · ' + status_labels.get(task['status'], task['status']), group)
            paragraph(task['detail'], small)

    section('Карты, сайт и контакты')
    findings = follow_up.get('listings', [])
    for finding in findings:
        rich(_link(finding['label'], finding.get('url')) + ' · ' + _text(finding['text']))
    if not findings and not any(item['kind'] == 'map' and item['status'] == 'ready' and not item.get('competitor') for item in sources):
        paragraph('Проверьте действующие карточки компании. Пришлите ссылки, если они уже есть.')
    if not any(item['kind'] == 'website' and not item.get('competitor') for item in sources):
        paragraph('Если у компании есть сайт, добавьте ссылку для SEO-проверки.')
    for source in sources:
        platform = PLATFORMS.get(source['provider'], {'website': 'Сайт', 'social': 'Соцсеть'}.get(source['kind'], source['provider']))
        prefix = 'Конкурент · ' if source.get('competitor') else ''
        rich(_link(prefix + platform, source.get('url')) + ' · ' + _text(SOURCE_STATUS.get(source['status'], 'Ожидает проверки')))
        audit = source.get('website_audit') or {}
        if audit.get('status') == 'ready':
            for page in audit.get('pages', []):
                rich(_link(page['url'], page['url']), small)
                for finding in page['findings']:
                    paragraph(f'{finding["title"]}. {finding["fix"]}', small)
        elif audit.get('status') == 'unavailable':
            paragraph(audit.get('note') or 'SEO-проверка сайта требует повтора.', small)
    for item in state['profile_choices']:
        if item['text'] != profile.get(item['field']):
            rich(_text(f'Уточнить {FIELDS.get(item["field"], item["field"]).lower()} · {item["text"]}') +
                 (' · ' + _link('Источник', item['url']) if item.get('url') else ''), small)
    for field in ('contact_phone', 'contact_email', 'address'):
        if not profile.get(field) and not any(item['field'] == field for item in state['profile_choices']):
            paragraph(f'Уточнить {FIELDS[field].lower()}.', small)
    if not services:
        paragraph('Добавьте подтверждённый список услуг для подготовки предложений.', small)

    photo = state.get('photo_report') or {}
    section('Фото для карт')
    if photo.get('status') == 'ready':
        shortlist = photo.get('shortlist') or []
        review = photo.get('review') or []
        library_count = photo.get('library_count') or 0
        if shortlist:
            paragraph(f'Подборка из источников · {len(shortlist)} фото', group)
            for item in shortlist:
                rich(_link(item['label'], item['image_url']) + ' · ' + _link('Источник', item['source_url']), small)
        if review:
            paragraph(f'На проверке · {len(review)} фото', small)
        if library_count:
            categories = ', '.join(photo.get('library_categories') or [])
            paragraph(f'В медиатеке · {library_count} фото' + (f' · {categories}' if categories else ''))
        if not (shortlist or review or library_count):
            paragraph('Пока не нашли фото для подборки.')
        if photo['missing'] and not requests.get('photos'):
            paragraph('Что доснять', group)
            for item in photo['missing']:
                paragraph(item['tip'])
    else:
        paragraph(photo.get('note') or 'Фото ещё нужно проверить.')
    stages = (state.get('completion') or {}).get('stages') or {}
    maps = stages.get('maps') or {}
    if maps.get('cards'):
        from services.initial_setup_materials import MAPS
        section('Предложения для карточек')
        for card in maps['cards']:
            rich(_link(MAPS[card['provider']],card['url']),group)
            for change in card['changes']:
                before = (change.get('current') + ' → ') if change.get('current') else ''
                paragraph(change['label'] + ' · ' + before + change['proposed'], small)
        if maps.get('missing'):
            paragraph('Нужно подтвердить ссылки · ' + ', '.join(MAPS[key] for key in maps['missing']), small)
        if maps.get('website'):
            paragraph('Заголовок для сайта · ' + maps['website']['title'], small)
            paragraph('Описание · ' + maps['website']['description'], small)
    if stages.get('reviews'):
        section('Отзывы и ответы')
        for task in state.get('preparation_progress') or []:
            if task.get('key') == 'reviews':
                paragraph(task['detail'])
    plan = state.get('content_plan')
    if plan:
        section('Контент-план на 30 дней')
        paragraph(f'Подготовлено тем · {len(plan.get("topics", []))}. ' +
                  ('Темы утверждены владельцем.' if plan.get('reviewed') else 'Темы ожидают проверки и утверждения владельцем.'))
        paragraph(f'Тексты ещё не подготовлены · {plan.get("needs_text", 0)}. Публикации не запускались этим сценарием.', small)
        for index, topic in enumerate(plan.get('topics', []), 1):
            paragraph(f'{index}. {topic}', small)
        rich(_link('Открыть контент-план в LocalOS', localos('content')), small)
    if state['facts']:
        section('Факты для контента')
        for item in state['facts']:
            rich(_text(item['text']) + (' · ' + _link('Источник', item['url']) if item.get('url') else ''), small)
    if state['comparisons']:
        section('Сравнение с конкурентами')
        for item in state['comparisons']:
            rich(_link(item['name'] or 'Конкурент', item.get('url')))
            for label, values in [('Компания', item.get('ours')), ('Конкурент', item.get('theirs'))]:
                if values:
                    paragraph(f'{label} · оценка {values.get("rating") or "—"} · отзывы {values.get("reviews") or "—"}', small)

    opportunities = state.get('opportunities') or {}
    if opportunities.get('status') == 'ready':
        section('Продвижение рядом')
        if opportunities.get('suggested_categories'):
            paragraph('Для совместных акций подойдут ' + ', '.join(opportunities['suggested_categories']) + '.')
        for item in opportunities.get('partners', []):
            rich(_link(item['name'], item.get('url')) + ' · ' + _text(f'{item["distance_m"]} м'), small)
        for creator in opportunities.get('creators', []):
            rich(_link(creator['name'], creator.get('url')), small)
        if not opportunities.get('creators') and opportunities.get('city'):
            paragraph(f"В проверенном каталоге подходящих блогеров для города {opportunities['city']} не найдено.", small)

    if services or state['category_keywords']:
        story.append(Spacer(1, 6))
        section('Приложение. Услуги и поисковые запросы')
        if state['category_keywords']:
            paragraph('Запросы по виду деятельности', group)
            keywords(state['category_keywords'])
        for service in services:
            paragraph(service['proposed'] or service['original'], group)
            if service.get('has_original'):
                paragraph('В каталоге · ' + service['original'], small)
                if service.get('description') and service['description'] != service.get('proposed_description'):
                    paragraph(service['description'], small)
            else:
                paragraph('Предложение для каталога', small)
            if service.get('proposed_description'):
                paragraph(service['proposed_description'])
            if service.get('reason'):
                paragraph(service['reason'], small)
            keywords(service['keywords'])

    def footer(canvas, document):
        width, height = A4
        canvas.setStrokeColor(rule)
        canvas.setLineWidth(.6)
        for y, offset in ((height - 25, 0), (height - 32, 21), (height - 39, 42)):
            start = width - 186 + offset
            path = canvas.beginPath()
            path.moveTo(start, y)
            path.lineTo(start + 52, y)
            path.lineTo(start + 65, y + 7)
            path.lineTo(width - 42, y + 7)
            canvas.drawPath(path)
            canvas.setFillColor(gold)
            canvas.circle(start, y, 1.3, fill=1, stroke=0)
        canvas.line(42, 34, width - 42, 34)
        canvas.setFillColor(muted)
        canvas.setFont(font, 9)
        canvas.drawString(42, 24, 'LocalOS')
        canvas.drawRightString(A4[0] - 42, 24, str(document.page))

    SimpleDocTemplate(buffer, pagesize=A4, title=f'{business_name} · Первичная настройка LocalOS',
                      author='LocalOS', leftMargin=42, rightMargin=42, topMargin=42, bottomMargin=42).build(
                          story, onFirstPage=footer, onLaterPages=footer)
    buffer.seek(0)
    return buffer
