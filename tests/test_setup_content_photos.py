from services.setup_content_photos import _choices, _to_analyze


def photo(photo_id, name, *, caption='', quality=0, tags=(), category='result', source='disk_reference'):
    return {
        'id': photo_id,
        'source': source,
        'storage_key': '',
        'analysis_status': 'analyzed' if caption else 'not_analyzed',
        'quality_score': quality,
        'category': category,
        'metadata_json': {'upload': {'original_name': name}, 'analysis': {'caption': caption}},
        'service_tags': list(tags),
    }


def post(theme):
    return {'id': theme, 'theme': theme, 'goal': ''}


def test_picks_at_most_three_files_and_favors_specific_topic_names():
    candidates = [
        photo('1', 'массаж.jpg'), photo('2', 'массаж (1).jpg'),
        photo('3', 'массаж кобидо.jpg'), photo('4', 'педикюр.jpg'),
        photo('5', 'педикюр паспорт.jpg'), photo('6', 'IMG_6490.jpg'),
    ]
    chosen = _to_analyze([post('Массаж тела'), post('Японский массаж Кобидо'), post('Педикюр')], candidates)
    assert [item['id'] for item in chosen] == ['1', '3', '4']
    assert _to_analyze([], candidates) == []


def test_uses_only_relevant_analyzed_photos_and_does_not_repeat_a_frame():
    posts = [post('Педикюр без покрытия'), post('Педикюр с покрытием'), post('Как нас найти'), post('Массаж Кобидо')]
    assets = [
        photo('wrong', 'маникюр.jpg', caption='Маникюр', quality=93),
        photo('dark', 'педикюр.jpg', caption='Педикюр', quality=35),
        photo('correct', 'p.jpg', caption='На фото педикюр', quality=75),
        photo('entrance', 'front.jpg', caption='Дверь и вывеска', quality=79, category='entrance'),
        photo('general', 'massage.jpg', caption='Массаж тела', quality=84),
    ]
    chosen = _choices(posts, assets, set())
    assert [(item['id'], asset['id']) for item, asset in chosen] == [
        ('Педикюр без покрытия', 'correct'), ('Как нас найти', 'entrance')
    ]
    assert [asset['id'] for _, asset in _choices(posts, assets, {'correct'})] == ['entrance']
