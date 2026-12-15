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
