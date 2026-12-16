import copy
from types import SimpleNamespace

from services import initial_setup_completion as complete


def test_full_catalog_keeps_250_services_and_duplicate_names():
    services = [dict(id=str(i), business_id='b', name='Диагностика', description=str(i), category='c') for i in range(250)]
    class Cursor:
        calls = 0
        def execute(self, *args): self.calls += 1
        def fetchall(self): return [{'id': 'b'}] if self.calls == 1 else services
    actual, scope = complete.catalog(Cursor(), {'business_id': 'b', 'data': {}})
    assert len(actual) == 250
    assert len({s['identity'] for s in actual}) == 250


def test_source_variants_are_not_collapsed_by_name():
    class Cursor:
        calls = 0
        def execute(self, *args): self.calls += 1
        def fetchall(self): return [{'id': 'b'}] if self.calls == 1 else []
    source = {'status':'ready', 'catalog':[{'name':'Маникюр','description':'Без покрытия'}, {'name':'Маникюр','description':'С покрытием'}]}
    actual, _ = complete.catalog(Cursor(), {'business_id':'b','data':{'sources':{'x':source}}})
    assert len(actual) == 2


def test_budget_failure_is_not_a_ready_source():
    data = {'sources':{'x':{'kind':'website','status':'ready','extraction':{'status':'unavailable','reason':'budget_exceeded'}}}}
    state = complete.completion_state(data, 1, {'a':{'state':'ready'}}, {'status':'ready'}, {'status':'ready'})
    assert state['status'] == 'needs_attention'
    assert state['stages']['sources']['gaps'][0]['reason'] == 'budget_exceeded'


def test_no_services_or_no_partner_offer_is_never_complete():
    for total, results, partners in [(0,{}, {'status':'ready'}), (1,{'a':{'state':'ready'}}, {'status':'needs_attention','count':0})]:
        assert complete.completion_state({},total,results,{'status':'ready'},partners)['status'] == 'needs_attention'


def test_partial_seo_and_tariff_block_are_visible():
    state = complete.completion_state({},2, {'a':{'state':'ready'}, 'b':{'state':'needs_attention'}},
                                      {'status':'blocked','reason':'content_access_required'}, {'status':'ready'})
    assert state['status'] == 'needs_attention'
    assert state['stages']['seo']['ready'] == 1
    assert state['stages']['seo']['gaps'] == ['b']
    assert state['stages']['content']['status'] == 'blocked'


def test_complete_requires_all_four_stages():
    assert complete.completion_state({},1, {'a':{'state':'ready'}}, {'status':'ready'}, {'status':'ready'})['status'] == 'ready'


def test_catalog_changed_when_service_241_changes():
    a = [dict(identity=str(i), name='Услуга', description=str(i)) for i in range(250)]
    b = copy.deepcopy(a); b[241]['description'] = 'Изменение'
    assert complete.catalog_stamp(a,{}) != complete.catalog_stamp(b,{})


def test_retry_retains_successes_but_retries_gaps(monkeypatch):
    from services import operator_async_jobs
    monkeypatch.setattr(operator_async_jobs,'create_operator_async_job',lambda *a,**kw: {'id':'next'})
    row = {'business_id':'b','data':{'completion_checkpoint':{'results':{'a':{'state':'ready'},'b':{'state':'needs_attention'}}}}}
    complete.queue(None,row,'u',restart=True)
    assert row['data']['completion_checkpoint']['results'] == {'a':{'state':'ready'}}


def test_existing_plan_requires_at_least_one_item():
    class Cursor:
        def execute(self,*args): pass
        def fetchone(self): return {'id':'empty','items':0}
    assert complete.content_plan(Cursor(),{'business_id':'b'},{},'u')['status'] == 'pending'


def test_accepted_edits_are_preserved():
    source = dict(identity='service:s',id='s',business_id='b',name='Маникюр',description='Описание')
    old = dict(key='old',accepted=True,proposed='Название владельца',proposed_description='Текст владельца')
    result = complete.proposal(source, old, [{'source':'Wordstat','text':'маникюр','views':10}], 'ready')
    assert result['key'] == 'old'
    assert result['proposed'] == 'Название владельца'
    assert result['proposed_description'] == 'Текст владельца'


def test_zero_or_boolean_frequency_does_not_fake_seo():
    assert not complete.measured([{'source':'Wordstat','text':'услуга','views':0}, {'source':'Wordstat','text':'услуга','views':True}])


def test_next_batch_is_not_limited_to_first_120(monkeypatch):
    from core import service_keyword_enrichment
    from api import wordstat_api
    monkeypatch.setattr(service_keyword_enrichment, 'find_service_wordstat_evidence', lambda *a,**k: [])
    monkeypatch.setattr(wordstat_api,'_save_business_wordstat_items', lambda *a: None)
    monkeypatch.setattr(complete,'proposal', lambda s,o,k,t: dict(key=s['identity'],keywords=k))
    from services import initial_business_setup
    monkeypatch.setattr(initial_business_setup,'_wordstat',lambda *a: [{'text':'поиск','source':'Wordstat','views':10}])
    services = [dict(identity=str(i),name=str(i),business_id='b') for i in range(250)]
    results = {str(i):{'state':'ready'} for i in range(120)}
    row = {'business_id':'b','data':{}}
    complete.seo_batch(None,row,{},services,results,search=object())
    assert all(str(i) in results for i in range(120 + complete.BATCH_SIZE))
    assert len(row['data']['services']) == complete.BATCH_SIZE


def test_progress_does_not_infer_ready_from_saved_or_one_keyword():
    from services.initial_setup_progress import preparation_progress
    values=preparation_progress({'saved':True,'seo_prepared':True,'services':[{'keywords':[{'views':10}]}]}, {}, [], None)
    state={v['key']:v['status'] for v in values}
    assert state['seo']=='needs_attention' and state['content']=='needs_attention' and state['opportunities']=='needs_attention'


def test_progress_names_tariff_block_and_empty_search():
    from services.initial_setup_progress import preparation_progress
    data={'completion':{'status':'needs_attention','stages':{'content':{'status':'blocked','reason':'content_access_required'},'partnerships':{'status':'needs_attention','reason':'no_qualified_partner_proposals'}}}}
    values={v['key']:v for v in preparation_progress(data,{},[],None)}
    assert values['content']['status']=='needs_attention'
    assert 'тарифу' in values['content']['detail']
    assert 'подобрать' in values['opportunities']['detail']


def test_time_slice_does_not_mark_unqueried_services_processed(monkeypatch):
    from core import service_keyword_enrichment
    from services import initial_business_setup
    monkeypatch.setattr(service_keyword_enrichment,'find_service_wordstat_evidence',lambda *a,**k: [])
    monkeypatch.setattr(initial_business_setup,'_wordstat',lambda *a: [])
    row={'business_id':'b','data':{}};results={}
    complete.seo_batch(None,row,{},[{'identity':'a','name':'Услуга','business_id':'b'}],results,
                       search=SimpleNamespace(deferred=True))
    assert results=={} and row['data']['services']==[]


def test_failed_ai_plan_is_not_a_completed_content_plan():
    class Cursor:
        def execute(self,*args): pass
        def fetchone(self):
            return {'id':'fallback','items':12,'unique_topics':12,'generated_plan_json':{'meta':{'ai_generation':{'status':'failed'}}}}
    assert complete.content_plan(Cursor(),{'business_id':'b'},{},'u')['status']=='needs_attention'


def test_single_publication_is_not_a_monthly_content_plan():
    class Cursor:
        def execute(self,*args): pass
        def fetchone(self): return {'id':'one','items':1,'unique_topics':1}
    assert complete.content_plan(Cursor(),{'business_id':'b'},{},'u')['status']=='pending'


def test_nonsearchable_source_does_not_create_an_infinite_continuation(monkeypatch):
    from services import initial_business_setup
    fake=SimpleNamespace(results={},client=object(),deadline=None,lookup=lambda name: [])
    monkeypatch.setattr(initial_business_setup,'_SetupWordstatSearch',lambda live:fake)
    search=complete.ResearchSearch({})
    assert search.lookup('https://example.com')==[] and not search.deferred
    assert search.lookup('79214224843')==[] and not search.deferred


def test_reloading_a_price_proposal_does_not_grow_the_catalog():
    class Cursor:
        calls=0
        def execute(self,*args): self.calls+=1
        def fetchall(self): return [{'id':'b'}] if self.calls%2==1 else []
    row={'business_id':'b','data':{'sources':{'s':{'status':'ready','catalog':[{'name':'Рисование','description':'8 занятий','price_text':'4800 ₽'}]}}}}
    first,_=complete.catalog(Cursor(),row)
    row['data']['services']=[{'original':first[0]['name'],'description':first[0]['description'], 'completion_identity':first[0]['identity']}]
    second,_=complete.catalog(Cursor(),row)
    assert len(first)==len(second)==1
    assert first[0]['identity']==second[0]['identity']


def test_deleted_content_output_invalidates_a_previously_ready_run(monkeypatch):
    items=[{'identity':'s','name':'Услуга'}]
    row={'business_id':'b','data':{'completion':{'status':'ready','stages':{'seo':{'status':'ready'},'sources':{'status':'ready'},'content':{'status':'ready'},'partnerships':{'status':'ready','proposals':[{'workstream_id':'w'}]}}},'completion_checkpoint':{'catalog_stamp':complete.catalog_stamp(items,{})}}}
    class Cursor:
        def execute(self,*args): pass
        def fetchone(self): return {'n':1}
    monkeypatch.setattr(complete,'catalog',lambda *a:(items,['b']))
    monkeypatch.setattr(complete,'content_plan',lambda *a:{'status':'pending'})
    assert complete.verified_completion(Cursor(),row,{})['status']=='needs_attention'


def test_manual_continue_retries_failed_sources_without_retrying_competitors(monkeypatch):
    from services import initial_business_setup
    queued=[]
    monkeypatch.setattr(initial_business_setup,'queue_source',lambda cursor,row,actor,key,**kw: queued.append(key))
    monkeypatch.setattr(initial_business_setup,'queue_added',lambda *a: None)
    monkeypatch.setattr(initial_business_setup,'queue_draft',lambda *a,**kw: None)
    row={'data':{'sources':{'timeout':{'status':'unavailable'},'budget':{'status':'ready','extraction':{'status':'unavailable'}},'competitor':{'status':'unavailable','competitor':True}}}}
    initial_business_setup.operate(None,row,{'user_id':'u'},{},{'action':'draft_retry'})
    assert queued==['timeout','budget']


def test_coordinates_are_reused_only_for_the_same_address():
    from services.initial_setup_partnerships import _same_address
    point={'address':'Орёл, Советская улица, 20','city':'Орёл'}
    assert _same_address(point,dict(point))
    assert not _same_address(point,dict(point,address='Советская улица, 22'))
    assert not _same_address(point,dict(point,city='Тула'))


def test_welcome_drafts_are_limited_to_confirmed_registration_import():
    from services.initial_setup_materials import registration_reviews
    class Cursor:
        def execute(self, sql, params):
            assert params == ('b','q','u') and 'is_verified IS TRUE' in sql
        def fetchone(self):
            return dict(company_location_id='loc', url='https://yandex.ru/maps/org/203293742306/')
    actor = {'user_id':'u'}
    card = dict(kind='map', provider='yandex', url='https://yandex.ru/maps/org/oliver/203293742306/',
                reviews_job={'review_ids':['first']})
    data = dict(sources={'y':card}, registration_check_id='q', registration_details_enabled=True)
    row = dict(business_id='b',data=data)
    good = dict(source='yandex_maps',company_location_id='loc',external_review_id='first')
    records = [good, dict(good,source='google'), dict(good,company_location_id='other'),
               dict(good,external_review_id='later')]
    assert registration_reviews(Cursor(),row,actor,records) == [good]
    for flag in ['saved','network_import']:
        assert not registration_reviews(Cursor(),dict(row,data=dict(data, **{flag:True})),actor,records)
    card['url'] = 'https://yandex.ru/maps/org/22222222222/'
    assert not registration_reviews(Cursor(),row,actor,records)
