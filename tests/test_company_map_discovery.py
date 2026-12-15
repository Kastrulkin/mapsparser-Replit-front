from pathlib import Path
import sys
import uuid

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import apply_company_map_discovery
import run_company_map_discovery
import public_map_html


def row():
    return dict(name='Мой Петербург', city='Санкт-Петербург', address='ул. Гончарная, д. 14',
                query='Мой Петербург, Санкт-Петербург, ул. Гончарная, д. 14',
                providers=['yandex','2gis','google'], company_id=str(uuid.uuid4()),
                location_id=str(uuid.uuid4()))


def test_batch():
    jobs=run_company_map_discovery.plan([row() for _ in range(4)])
    assert [len(j['ids']) for j in jobs]==[1,1,1,1]
    with pytest.raises(ValueError):
        run_company_map_discovery.plan([row()]*2)


@pytest.mark.parametrize('link,expected', [
    ('https://2gis.ru/spb/firm/123456789/tab/info','2gis'),
    ('https://yandex.ru/maps/org/name/123456789/gallery','yandex'),
    ('https://www.google.com/maps?cid=123456789','google'),
    ('https://www.google.com/maps/search/?api=1&query=Москва',None),
    ('https://2gis.ru.fake.org/spb/firm/123456789',None),
    ('https://2gis.ru/spb/branches/123456789',None),
    ('https://yandex.ru/maps/?text=кафе',None),
])
def test_direct_link(link,expected):
    result=run_company_map_discovery.direct(link)
    assert (result[0] if result else None)==expected


def card():
    return dict(provider='yandex',name='Мой Петербург',address='Гончарная ул., 14, Санкт-Петербург',
                url='https://yandex.ru/maps/org/123456789/',source='https://yandex.ru/maps/org/123456789/',
                external_id='123456789',status='open',closed=False,title='Мой Петербург, Гончарная ул., 14, Санкт-Петербург')


def test_strict():
    assert apply_company_map_discovery.matches(row(),card())
    for value in ('14А','14/1','14, корп. 1','14, стр. 1','141','14, лит. А'):
        assert not apply_company_map_discovery.matches(row(),dict(card(),address='Гончарная ул., '+value+', Санкт-Петербург'))
    for change in (dict(closed=True),dict(status='permanent-closed'),dict(name='Наш Петербург'),
                   dict(address='ул. Гончарная, 14, Москва'),dict(source='https://evil.test/')):
        assert not apply_company_map_discovery.matches(row(),dict(card(),**change))


def test_direct_html():
    import json
    x=dict(type='business',id='123456789',uri='ymapsbm1://org?oid=123456789',title='Мой Петербург',
           address='Гончарная ул., 14, Санкт-Петербург',status='permanent-closed')
    parent=dict(type='house',businesses={'items':[x]},serviceOrgs={'items':[dict(x,id='789123456',uri='ymapsbm1://org?oid=789123456')]})
    blob=dict(stack=[dict(response=dict(items=[parent,x,dict(x,id='123456788')]))])
    result=public_map_html.yandex_page('<script type="application/json" class="state-view">'+json.dumps(blob)+'</script>')
    assert len(result)==1 and result[0]['closed'] and result[0]['external_id']=='123456789'
    assert public_map_html.yandex_page('<html>captcha</html>') is None


def test_embeds_and_conflicts():
    cards=public_map_html.website_cards('<iframe src="https://yandex.ru/map-widget/v1/?ol=biz&amp;oid=123456789"></iframe>'
             '<a href="https://yandex.ru/profile/123456789">отзывы</a>'
             '<a href="//2gis.ru/spb/firm/70000001077216075">карта</a>'
             '<a href="https://www.google.com/maps/embed?pb=!1s0x1234567:0xabcdef01234!2sName"></a>')
    assert sorted(x['provider'] for x in cards)==['2gis','google','yandex']
    assert not public_map_html.direct('https://yandex.ru/maps/org/123456789/?oid=987654321')
    assert not public_map_html.direct('https://yandex.ru/map-widget/v1/?ol=geo&oid=123456789')
    assert not public_map_html.direct('https://google.com/maps?cid=123456789&cid=987654321')


def test_resume_and_challenge(monkeypatch,tmp_path):
    jobs=run_company_map_discovery.plan([row(),row(),row()])
    valid={j['ids'][0] for j in jobs}
    states=iter([('done',[]),('blocked',[])])
    monkeypatch.setattr(run_company_map_discovery,'search',lambda query:next(states))
    monkeypatch.setattr(run_company_map_discovery.time,'sleep',lambda _:None)
    for limit in (0,1,3):
        run_company_map_discovery.run(tmp_path,jobs,valid,limit)
    assert (tmp_path/'0000.json').exists() and not (tmp_path/'0001.json').exists()
    assert run_company_map_discovery.read(tmp_path/'challenge.json')['index']==1


def test_multiple_locations_are_not_auto_linked(tmp_path):
    rows=[row(),row()]
    jobs=run_company_map_discovery.plan(rows)
    run_company_map_discovery.save(tmp_path/'sources.json',{r['location_id']:{'links':[]} for r in rows})
    for i,job in enumerate(jobs):
        run_company_map_discovery.save(tmp_path/f'{i:04}.json',dict(job,state='done',cards=[card()],finished='2026-12-15'))
    assert not apply_company_map_discovery.decisions(tmp_path,rows,jobs)[0]


def test_address_is_not_an_existing_organization():
    house='https://yandex.com/maps/213/moscow/house/varshavskoye_shosse_16k2/xyz/'
    assert not apply_company_map_discovery.platform('observation',house)
    assert apply_company_map_discovery.platform('observation',house+'?ol=biz&oid=123456789')=='yandex'
    assert apply_company_map_discovery.platform('yandex',house)=='yandex'


def test_mall_with_close_coordinates_and_exact_house():
    mall=dict(row(),name='Samsung',address='Комендантская пл., 1, ТРК Атмосфера')
    item=dict(card(),name='Samsung',address='Комендантская площадь, 1, Санкт-Петербург')
    assert apply_company_map_discovery.matches(mall,item)
    for other in ('1А','1, корп. 1','10','12, стр. 1'):
        assert not apply_company_map_discovery.matches(mall,dict(item,address='Комендантская площадь, '+other+', Санкт-Петербург'))
    assert not apply_company_map_discovery.matches(dict(mall,name='Ателье'),dict(item,name='Ателье'))
    assert not apply_company_map_discovery.close_enough((None,None),[30,60],True)
    assert not apply_company_map_discovery.close_enough((60,30),None,True)
    assert not apply_company_map_discovery.close_enough((60,30),[30,60.001],True)
    assert apply_company_map_discovery.close_enough((60,30),[30.0002,60.0004],True)


def test_same_company_distinct_branches():
    a, b = row(), row()
    b['company_id'] = a['company_id']
    assert len(run_company_map_discovery.plan([a, b])) == 2


@pytest.mark.parametrize('street,other,kind', [
    ('пр-т Мира, 12', 'просп. Мира, 12', 'exact'),
    ('ул. 3 Интернационала, 8', 'ул. 3-го Интернационала, 8', 'exact'),
    ('пр. Молодёжный, 2А', 'Молодёжный просп., 2А', 'ambiguous_address'),
    ('ул. 70 лет Октября, 12/1', 'ул. 70 лет Октября, 12, корп. 1', 'ambiguous_address'),
    ('ул. Терешковой, 35б', 'ул. Валентины Терешковой, 35Б', 'check_street'),
    ('ул. Петра Смородина, 13а', 'ул. П.И. Смородина, 13А', 'check_street'),
    ('Коломяжский просп., 17/2', 'Коломяжский просп., 17, корп. 1', None),
    ('ул. Ефимова, 3', 'ул. Ефимова, 3С', None),
    ('пр-д Мира, 12', 'просп. Мира, 12', None),
    ('ул. Мира, 12/1', 'ул. Мира, 12', None),
])
def test_addresses(street, other, kind):
    point = dict(row(), address=street)
    result = dict(card(), address=other + ', Санкт-Петербург')
    assert apply_company_map_discovery.address_candidate(point, result) == kind
    assert apply_company_map_discovery.matches(point, result) == (kind == 'exact')
    for bad in (dict(closed=True), dict(name='Расчёска Kids'), dict(address=other + ', Пермь')):
        assert not apply_company_map_discovery.address_candidate(point, dict(result, **bad))


def test_refine_is_review_only_and_resumable(monkeypatch, tmp_path):
    rows = [row(), row(), row()]
    jobs = run_company_map_discovery.plan(rows)
    valid = {v['location_id'] for v in rows}
    run_company_map_discovery.save(tmp_path/'sources.json', {k: {'links': []} for k in valid})
    for i, job in enumerate(jobs):
        run_company_map_discovery.save(tmp_path/f'{i:04}.json', dict(job, state='done', cards=[]))
    calls = []
    def search(query):
        calls.append(query)
        return ('done', [card(), dict(card(), name='Other')]) if len(calls) == 1 else ('blocked', [])
    monkeypatch.setattr(run_company_map_discovery, 'search', search)
    monkeypatch.setattr(run_company_map_discovery.time, 'sleep', lambda _: None)
    for _ in range(2):
        run_company_map_discovery.refine(tmp_path, rows, jobs, valid, 3)
    assert calls == ['Санкт-Петербург, ул. Гончарная, д. 14'] * 2
    found = run_company_map_discovery.read(tmp_path/'address/0000.json')['cards']
    assert found == [dict(card(), match='exact')]
    assert not apply_company_map_discovery.decisions(tmp_path, rows, jobs)[0]
    assert not (tmp_path/'address/0001.json').exists()
