import json
from types import SimpleNamespace

import pytest

from services import public_map_content


OID = '81110234328'
BASE = 'https://yandex.ru/maps/org/' + OID + '/'


def page(number=0, *, other_id=OID, status='open', next_page=True):
    product = dict(title='Стрижка', minPrice={'value': 900}, volume='30 мин', matchKey='a')
    group = dict(categoryName='Детям', categoryItems=[product, product])
    review = dict(reviewId='r' + str(number), businessId=OID, text='Отзыв', rating=5, author={'name': 'Private'},
                  businessComment={'text': 'Спасибо'}, updatedTime='2026-12-01T12:00:00Z')
    reviews = [review, dict(review, reviewId='other', businessId='123456789'), dict(review, text='')]
    if number == 2:
        reviews.append(dict(review, reviewId='r1'))
    item = dict(type='business', id=other_id, uri='ymapsbm1://org?oid=' + other_id, status=status,
                title='Весёлая расчёска', address='просп. Энгельса, 154, Санкт-Петербург',
                ratingData={'ratingValue': 4.9, 'reviewCount': 2},
                reviewResults=dict(params=dict(page=number), reviews=reviews),
                fullObjects={'categories': [group]},
                competitor={'fullObjects': {'categories': [dict(group, categoryName='Другой')]}})
    state = dict(config={'landing': {'orgId': 81110234328}},
                 stack=[dict(mode='orgpage', tab='reviews' if number else 'prices', results={'items': [item]})])
    html = '<script class="state-view">' + json.dumps(state) + '</script>'
    if next_page:
        html += f'<a href="/maps/org/salon/{OID}/reviews/?page={number+1}">Next</a>'
    return SimpleNamespace(status_code=200, headers={}, body=html.encode())


def replay(*responses, pages=5):
    pending = iter(responses)
    urls = []
    def fetch(url):
        urls.append(url)
        return next(pending)
    data = public_map_content.read_public_yandex(OID, pages=pages, fetch=fetch, pause=lambda _: None)
    return urls, data


def test_complete_prices_and_reviews():
    urls, data = replay(page(), page(1), page(2, next_page=False))
    assert urls == [BASE + path for path in ('menu/', 'reviews/', 'reviews/?page=2')]
    assert data['overview']['reviews_status'] == 'complete'
    assert [r['id'] for r in data['reviews']] == ['r1', 'r2']
    assert all(r['response_text'] == 'Спасибо' for r in data['reviews'])
    saved = json.loads(json.dumps(data['overview']))['review_snapshot']
    assert saved['observed_at'] == data['observed_at'] and saved['source_url'] == BASE + 'reviews/'
    assert saved['items'] == data['reviews'] and all('author' not in row for row in saved['items'])
    assert len(data['products']) == 1
    service = data['products'][0]
    assert (service['category'], service['price'], service['description']) == ('Детям', 'от 900', '30 мин')


def test_wrong_branch_or_closed_never_attaches():
    for response in [page(1, other_id='123456789'), page(1, status='permanent-closed')]:
        _, data = replay(page(), response)
        assert data['error'] in ('branch_mismatch', 'not_open') and 'products' not in data


def test_partial_is_explicit():
    _, data = replay(page(), page(1), pages=1)
    assert data['reviews_count'] == 2 and data['overview']['reviews_status'] == 'partial'
    _, data = replay(page(), page(1), page(1))
    assert 'wrong_review_page' in data['warnings']
    assert len(data['reviews']) == 1


@pytest.mark.parametrize('code,body', [(429, b''), (403, b''), (200, b'<script src="https://servicepipe.tech/loaders/test.js">')])
def test_challenge_stops_immediately(code, body):
    urls, data = replay(SimpleNamespace(status_code=code, body=body, headers={}))
    assert len(urls) == 1 and data['error'] in {'yandex_rate_limited', 'captcha_detected'}


def test_no_open_redirect_or_foreign_id(monkeypatch):
    monkeypatch.setattr(public_map_content, 'read_public_yandex', lambda oid, **kw: oid)
    for url in [BASE + '?oid=123456789', BASE.replace('yandex.ru', 'yandex.ru.test'), BASE + '?uri=other']:
        assert public_map_content.read_registry_url(url)['error'] == 'invalid_registry_url'
    assert public_map_content.read_registry_url(BASE) == OID


def test_early_route_without_browser(monkeypatch):
    import parser_interception
    monkeypatch.setattr(public_map_content, 'read_public_yandex', lambda oid, **kw: {'oid': oid})
    assert parser_interception.parse_yandex_card(BASE, parse_mode='registry_snapshot') == {'oid': OID}


def test_retry_after_and_incomplete_catalog():
    _, data = replay(SimpleNamespace(status_code=429, headers={'retry-after': '120'}, body=b''))
    assert data['retry_after_seconds'] == 120
    _, data = replay(SimpleNamespace(status_code=404, headers={}, body=b''), page(1), pages=1)
    assert data['overview']['catalog_status'] == 'unconfirmed' and data['products'] == []
    assert data['overview']['reviews_collected'] == 1


def test_all_advertised_pages_beyond_500_reviews():
    pages = [page()]
    for number in range(1, 12):
        response = page(number, next_page=number < 11)
        head, raw = response.body.decode().split('>', 1)
        encoded, end = raw.split('</script>')
        state = json.loads(encoded)
        item = state['stack'][0]['results']['items'][0]
        item['reviewResults']['params']['totalPages'] = 11
        item['reviewResults']['reviews'] = [
            dict(reviewId=f'r{i}', businessId=OID, text='Отзыв') for i in
            range((number - 1) * 50, min(508, number * 50))]
        response.body = (head + '>' + json.dumps(state) + '</script>' + end).encode()
        pages.append(response)
    pages[0].body = pages[0].body.replace(b'"reviewCount": 2', b'"reviewCount": 508')
    urls, data = replay(*pages, pages=None)
    assert urls[-1] == BASE + 'reviews/?page=11'
    assert len(data['reviews']) == 508 and data['overview']['reviews_status'] == 'complete'


def test_public_paging_stops_on_repeated_ids():
    repeated = page(2)
    repeated.body = repeated.body.replace(b'"r2"', b'"r1"')
    urls, data = replay(page(), page(1), repeated, pages=None)
    assert len(urls) == 3 and 'no_new_review_ids' in data['warnings']
