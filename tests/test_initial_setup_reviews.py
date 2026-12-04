from unittest.mock import patch

from services import initial_setup_reviews


ITEM = {'url': 'https://yandex.ru/maps/org/123456/', 'metrics': {'reviews': '2'}}
REVIEWS = [
    {'reviewId': 'one', 'text': 'Первый отзыв', 'authorName': 'Первый автор'},
    {'reviewId': 'two', 'text': 'Второй отзыв'},
]


def test_reuses_completed_capture_without_a_new_provider_read():
    capture = {'raw_payload_json': {'reviews': [*REVIEWS, REVIEWS[0], {'reviewId': 'without-text'}]}}
    with patch.object(initial_setup_reviews.map_card_initial_audit, 'read_completed_apify_card', return_value=capture) as fetch, \
         patch.object(initial_setup_reviews, '_native_reviews') as native:
        rows, progress = initial_setup_reviews.read_reviews(ITEM, {'run_id': 'complete'})
    fetch.assert_called_once_with(ITEM, 'complete')
    native.assert_not_called()
    assert len(rows) == 2
    assert rows[0]['author'] == 'Первый автор'
    assert progress == {'status': 'ready', 'count': 2, 'total': 2, 'note': ''}


def test_returns_partial_result_when_reviews_are_missing():
    with patch.object(initial_setup_reviews, '_cached_reviews', return_value=REVIEWS[:1]), \
         patch.object(initial_setup_reviews, '_native_reviews', return_value=([], 'Площадка ограничила чтение.')):
        _, progress = initial_setup_reviews.read_reviews(ITEM, {'run_id': 'complete'})
    assert progress['status'] == 'partial'
    assert progress['total'] == 2
    assert progress['count'] == 1


def test_no_review_text_is_reported_even_when_card_has_a_count():
    with patch.object(initial_setup_reviews, '_native_reviews', return_value=([], 'Площадка ограничила чтение.')):
        rows, progress = initial_setup_reviews.read_reviews(ITEM, None)
    assert not rows
    assert progress['status'] == 'unavailable'
    assert progress['count'] == 0
