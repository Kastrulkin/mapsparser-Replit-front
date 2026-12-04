from pypdf import PdfReader

from services.initial_setup_report import render_report


def _photo_section(**photo_report):
    result = render_report({
        'business_id': 'test-company',
        'profile': {'name': 'Клиника'},
        'saved': True,
        'sources': [],
        'services': [],
        'category_keywords': [],
        'profile_choices': [],
        'facts': [],
        'comparisons': [],
        'photo_report': {
            'status': 'ready',
            'library_count': 0,
            'library_categories': [],
            'shortlist': [],
            'missing': [],
            'review': [],
            **photo_report,
        },
    })
    text = '\n'.join(page.extract_text() for page in PdfReader(result).pages)
    return text.split('Фото для карт', 1)[1]


def test_report_shows_source_shortlist_even_when_library_is_empty():
    section = _photo_section(
        shortlist=[
            {'label': 'Интерьер', 'image_url': 'https://example.org/photo.jpg', 'source_url': 'https://example.org/'},
        ],
        review=[{'key': 'unlabelled'}],
        missing=[{'tip': 'Добавьте фото команды.'}],
    )
    assert 'Подборка из источников · 1 фото' in section
    assert 'Интерьер · Источник' in section
    assert 'На проверке · 1 фото' in section
    assert 'В медиатеке' not in section
    assert section.index('Интерьер · Источник') < section.index('Что доснять')


def test_report_keeps_nonempty_media_library_count():
    section = _photo_section(library_count=2, library_categories=['Интерьер'])
    assert 'В медиатеке · 2 фото · Интерьер' in section
    assert 'Подборка из источников' not in section
    assert 'Пока не нашли фото для подборки.' not in section


def test_report_labels_an_empty_photo_result():
    assert 'Пока не нашли фото для подборки.' in _photo_section()
