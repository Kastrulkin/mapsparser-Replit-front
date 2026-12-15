import json
from types import SimpleNamespace

import pytest
from services import public_map_browser

DG = 'https://2gis.ru/spb/firm/70000001038811459'
GO = 'https://www.google.com/maps?cid=11328617591715994039'


def test_public_identity():
    assert public_map_browser.identity(DG + '/tab/reviews') == public_map_browser.identity(DG)
    assert public_map_browser.identity('https://www.google.com/maps/place/salon/data=!1s0x4696359bd22eaf33:0x9d3755ad967919b7!8m2') == public_map_browser.identity(GO)
    for link in (DG.replace('2gis.ru', '2gis.ru.invalid'), GO+'&cid=123456789',
                 'https://www.google.com/maps?query=coffee', 'http://localhost/', DG+'/another'):
        assert public_map_browser.identity(link) is None


def test_wrong_platform_and_captcha():
    assert public_map_browser.read_public_browser(DG, 'google_maps')['error'] == 'invalid_registry_url'
    with pytest.raises(ValueError, match='access_check'):
        public_map_browser._check(SimpleNamespace(url='https://captcha.2gis.ru/form'), public_map_browser.identity(DG))
    with pytest.raises(ValueError, match='branch_mismatch'):
        public_map_browser._check(SimpleNamespace(url=GO+'2'), public_map_browser.identity(GO))


def test_selected_firm_schema_and_prices():
    ref = public_map_browser.identity(DG)
    business = dict(url=DG, name='Салон', address='Садовая, 5', hasOfferCatalog=dict(
        name='Услуги', itemListElement=[dict(price='1400',itemOffered={'name':'Стрижка'})]))
    ad = dict(business, url=DG+'1')
    selected = public_map_browser._schema([json.dumps({'@graph':[ad,business]})],ref)
    assert selected == business
    assert public_map_browser._schema([json.dumps(ad)],ref) == {}
    assert list(public_map_browser._offers(selected)) == [
        dict(name='Стрижка',price='1400',category='Услуги',currency='')]


class Fixture:
    def __init__(self, first):
        self.first = self
        self.dom = first
    def goto(self, url, **opts):
        self.url = url
        return SimpleNamespace(ok=True,status=200)
    def wait_for_timeout(self, delay):
        pass
    def wait_for(self, **opts):
        pass
    def locator(self, selector):
        return self
    def count(self):
        return 0
    def title(self):
        return 'Salon'
    def evaluate(self, js):
        return self.dom


def test_google_limited_view_is_not_zero_reviews():
    page = Fixture(dict(title='Весёлая расчёска', address='Санкт-Петербург, Энгельса, 154',
                        category='Парикмахерская',rating='4,0',limited=True,reviews=[],schema=[]))
    data = public_map_browser._collect(page,public_map_browser.identity(GO))
    assert data['reviews_count'] is None and data['rating'] == 4
    assert data['overview']['reviews_status']=='unconfirmed' and data['overview']['limited_view']
    assert data['overview']['catalog_status']=='unconfirmed'


def test_2gis_review_source_and_duplicate_suppression():
    review = dict(reviewBody='Спасибо',reviewRating=dict(ratingValue=5),author='not stored')
    org = dict(url=DG,name='Салон',address=dict(addressLocality='СПб', streetAddress='Садовая, 5'),
               review=[review,review],aggregateRating={'ratingValue':4.1,'reviewCount':2})
    page = Fixture(dict(title='',address='',category='',reviews=[],limited=False,schema=[json.dumps(org)]))
    data = public_map_browser._collect(page,public_map_browser.identity(DG))
    assert data['reviews_count']==2 and data['overview']['reviews_status']=='partial'
    assert len(data['reviews'])==1 and data['reviews'][0]['source_url']==DG
    assert 'author' not in data['reviews'][0]


def test_registry_2gis_does_not_use_catalog_or_fallback(monkeypatch):
    import worker
    monkeypatch.setattr(worker, 'parse_2gis_card', lambda *a, **k: pytest.fail("legacy API"))
    monkeypatch.setattr(public_map_browser, 'read_public_browser',
                        lambda url, platform: dict(url=url, platform=platform, error='access_check'))
    assert worker._parse_2gis_card_with_playwright_fallback(DG, public_only=True) == dict(
        url=DG, platform='2gis', error='access_check')


def test_ranges_and_counts_do_not_turn_summary_into_an_offer():
    assert public_map_browser._number('Отзывы\n1 265') == 1265
    assert public_map_browser._number('10 отзывов') == 10
    assert public_map_browser._product(dict(name="Стрижка", price="400–2 000 ₽"))["price"] == "400–2 000 ₽"
    assert public_map_browser._product(dict(name="Стрижка", price="платили 1000 ₽")) is None
    overview = dict(reviews_count=65)
    public_map_browser._coverage(overview, [{}]*66, [], 66, None, "1 000–2 000 ₽", "https://example.org/prices")
    assert overview['reviews_status'] == 'partial' and overview['reviews_list_count'] == 66
    assert overview['catalog_status'] == 'unconfirmed' and overview['reported_price_range']


def test_two_gis_follows_both_tabs_and_load_more(monkeypatch):
    class Tabs(Fixture):
        n = 0
        def evaluate(self, script):
            data = dict(self.dom)
            if self.url.endswith('/prices'):
                data['offers'] = [dict(name='Стрижка', price='1 200 ₽')]
            if self.url.endswith('/reviews'):
                data.update(listCount='502 отзыва', reviews=[dict(text=f'Отзыв {i}',date='5 мая 2026',reply='Спасибо…')
                                                            for i in range(self.n, self.n+251)])
            return data
    def extend(page, tab):
        page.n = 251
    monkeypatch.setattr(public_map_browser, '_extend', extend)
    page = Tabs(dict(title='Салон',address='Улица, 1',rating='4.1',count='Отзывы 502',
                     tabs=['prices','reviews'],priceCount='Цены 1',category='',reviews=[],schema=[],limited=False))
    card = public_map_browser._collect(page,public_map_browser.identity(DG))
    assert len(card['products']) == 1 and len(card['reviews']) == 502
    assert card['reviews'][0]['response_truncated']
    assert card['overview']['reviews_status'] == 'complete'


def test_google_expansion_and_partial_catalog(monkeypatch):
    class Tabs(Fixture):
        tab = ''
        def get_by_role(self, role, name):
            self.next_tab = 'Отзывы' if name.search('Отзывы о месте') else 'Услуги'
            return SimpleNamespace(count=lambda:1, click=self.activate, get_attribute=lambda key:'true')
        def activate(self, **kwargs):
            self.tab = self.next_tab
        def evaluate(self, script):
            if self.tab == 'Услуги':
                return dict(self.dom, offers=[dict(name='Стрижка', price='от 900 ₽')])
            return dict(self.dom, reviews=[dict(id='1',text='Полностью',reply='Ответ')])
    monkeypatch.setattr(public_map_browser, '_extend', lambda *args: None)
    page = Tabs(dict(title='Салон',address='Улица, 1',count='1 отзыв',category='',reviews=[dict(id='1',text='Пол…')],schema=[],limited=False))
    card = public_map_browser._collect(page,public_map_browser.identity(GO))
    assert len(card['reviews']) == len(card['products']) == 1
    assert card['reviews'][0]['text'] == 'Полностью'
    assert card['reviews'][0]['response_text'] == 'Ответ'


def test_google_star_only_pages_do_not_stop_pagination(monkeypatch):
    class Ratings(Fixture):
        step = 0
        def get_by_role(self, role, name):
            return SimpleNamespace(count=lambda:1 if name.search('Отзывы о месте') else 0,
                                   click=lambda **kwargs:None, get_attribute=lambda key:'true')
        def evaluate(self, script):
            n = min(6, self.step)
            rows = [dict(id='g6', text='В самом конце')] if n == 6 else []
            return dict(self.dom, ratings=[dict(id=f'g{n}',hasText=bool(rows))], reviews=rows)
    def advance(page, tab):
        page.step += 1
    monkeypatch.setattr(public_map_browser,'_extend',advance)
    page = Ratings(dict(title='Салон',address='Улица, 1',count='7 отзывов',category='',schema=[],limited=False))
    card = public_map_browser._collect(page,public_map_browser.identity(GO))
    assert [r['text'] for r in card['reviews']] == ['В самом конце']
    assert card['overview']['ratings_observed'] == 7
    assert card['overview']['ratings_without_text'] == 6
    assert card['overview']['reviews_status'] == 'complete'


def test_blocked_second_tab_preserves_verified_prices_but_not_foreign_branch(monkeypatch):
    class Blocked(Fixture):
        reason = 'access_check'
        def goto(self, url, **kwargs):
            if url.endswith('/reviews'):
                raise ValueError(self.reason)
            return super().goto(url,**kwargs)
        def evaluate(self, script):
            prices = [dict(name='Стрижка',price='1 200 ₽')] if self.url.endswith('/prices') else []
            return dict(self.dom, offers=prices)
    page = Blocked(dict(title='Салон',address='Улица, 1',count='Отзывы 19',tabs=['prices','reviews'],
                        priceCount='Цены 1',category='',schema=[],reviews=[],limited=False))
    card = public_map_browser._collect(page,public_map_browser.identity(DG))
    assert len(card['products']) == 1 and card['reviews_count'] == 19
    assert card['overview']['collection_issues'] == {'reviews':'access_check'}
    assert card['overview']['reviews_status'] == 'unconfirmed'
    page.reason = "branch_mismatch"
    with pytest.raises(ValueError,match='branch_mismatch'):
        public_map_browser._collect(page,public_map_browser.identity(DG))


def test_short_repaint_preserves_both_expanded_fields():
    ref = public_map_browser.identity(GO)
    store = {}
    for text,reply in [('Полный отзыв','Ответ…'),('Пол…','Ответ целиком'),('Пол…','')]:
        public_map_browser._review(store,ref,dict(id='a',text=text,reply=reply),GO)
    assert store['a']['text'] == 'Полный отзыв'
    assert store['a']['response_text'] == 'Ответ целиком'
    assert 'response_truncated' not in store['a']


def test_visible_export_is_scoped_to_one_branch_and_omits_authors():
    at = '2026-12-15T12:00:00+00:00'
    data = dict(url=DG, key=DG.split('/')[-1], title='Салон', address='Дом 2', branchOnly=True,
                tabs=[['Отзывы 3',DG+'/tab/reviews'],['Цены 1',DG+'/tab/prices']], listCount='2 отзыва',
                offers=[dict(name='Стрижка',price='900–1 500 ₽')],
                reviews=[dict(text='Отлично',date='12 мая',author='excluded',reply='Спасибо')]*2)
    card = public_map_browser.normalize_visible_card(data,DG,at)
    assert len(card['reviews']) == len(card['products']) == 1
    assert 'excluded' not in json.dumps(card)
    assert card['overview']['reviews_status'] == 'partial'
    assert card['overview']['reviews_list_count'] == 2
    for changes in [dict(branchOnly=False),dict(url=DG+'2'),dict(key='1'),dict(tabs=[['Отзывы',DG+'2/tab/reviews']])]:
        with pytest.raises(ValueError):
            public_map_browser.normalize_visible_card(dict(data,**changes),DG,at)


def test_visible_google_text_count_and_unexpanded_results():
    at = '2026-12-15T12:00:00+00:00'
    data = dict(url=GO, key=GO.split('=')[-1], visibleUrl=GO, title='Салон',address='Дом 2',
                count='60 отзывов',rating='4,8-звездочные',ratings=60,remaining=0,reviews=[dict(text='Отлично')])
    overview = public_map_browser.normalize_visible_card(data,GO,at)['overview']
    assert overview['ratings_without_text']==59 and overview['reviews_status']=='complete'
    assert public_map_browser.normalize_visible_card(dict(data,remaining=1),GO,at)['overview']['reviews_status']=='partial'
    with pytest.raises(ValueError):
        public_map_browser.normalize_visible_card(dict(data,visibleUrl=GO+'2'),GO,at)
