from services import initial_setup_photos as photos


def test_photo_selection_uses_recognition_and_reuses_it_on_correction(monkeypatch):
    keys = ('interior', 'equipment', 'same_equipment', 'unknown', 'document', 'bad', 'tagged')
    card = {'url': 'https://yandex.ru/maps/org/example/1', 'provider': 'yandex', 'photo_candidates': [
        {'key': key, 'image_url': key, 'category': 'entrance' if key == 'tagged' else ''}
        for key in keys
    ]}

    def inspect(candidate):
        key = candidate['key']
        if key == 'bad':
            return None
        digest = 'equipment' if key == 'same_equipment' else key
        return {**candidate, 'hash': digest, 'horizontal': True, 'detail': 5, **(
            {'image_bytes': digest.encode()} if not candidate['category'] else {}
        )}

    monkeypatch.setattr(photos, 'inspect', inspect)
    calls = []

    def recognize(image):
        calls.append(image)
        return {b'interior': 'interior', b'equipment': 'process', b'unknown': '', b'document': 'exclude'}[image]

    cache = {}
    selected, review, _, rejected = photos.review_cards([card], {}, recognize=recognize, recognition=cache)
    assert {(item['key'], item['category']) for item in selected} == {
        ('interior', 'interior'), ('equipment', 'process'), ('tagged', 'entrance'),
    }
    assert [item['key'] for item in review] == ['unknown']
    assert all('image_bytes' not in item for item in selected + review)
    assert calls == [b'interior', b'equipment', b'unknown', b'document']
    assert rejected == 1

    selected, review, _, _ = photos.review_cards(
        [card], {'interior': 'team'}, recognize=recognize, recognition=cache,
    )
    assert ('interior', 'team') in {(item['key'], item['category']) for item in selected}
    assert [item['key'] for item in review] == ['unknown']
    assert len(calls) == 4


def test_photo_provider_failure_keeps_manual_review(monkeypatch):
    rows = [{'key': str(key), 'image_url': str(key), 'category': ''} for key in range(3)]
    monkeypatch.setattr(photos, 'inspect', lambda item: {
        **item, 'image_bytes': item['key'].encode(), 'hash': item['key'], 'horizontal': True, 'detail': 5,
    })
    calls = []

    def unavailable(image):
        calls.append(image)
        return None

    cache = {}
    selected, review, _, _ = photos.review_cards(
        [{'url': 'source', 'provider': 'vk', 'photo_candidates': rows}], {},
        recognize=unavailable, recognition=cache,
    )
    assert not selected
    assert [item['key'] for item in review] == ['0', '1', '2']
    assert calls == [b'0']
    assert not cache
