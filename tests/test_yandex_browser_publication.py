import base64
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright
from services.browser_engine import publisher

ORG='243875812972'
TEXT='An explicitly approved transfer post.\n\nhttps://riderra.com/'
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=')


def payload():
    return {'attempt_id':'10000000-0000-0000-0000-000000000001','post_id':'20000000-0000-0000-0000-000000000001',
            'approval_id':'30000000-0000-0000-0000-000000000001','snapshot_hash':'a'*64,
            'branch':{'org_id':ORG,'name':'Райдерра','address':'','online':True},'text':TEXT,
            'files':[{'name':'approved.png','mimeType':'image/png','content_hash':hashlib.sha256(PNG).hexdigest(),'data_base64':base64.b64encode(PNG).decode()}]}


def test_changed_photo_and_snapshot_are_rejected_before_browser(monkeypatch):
    data=payload();data['files'][0]['content_hash']='0'*64
    with pytest.raises(ValueError,match='hash_mismatch'):publisher.validate_payload(data)
    data=payload();data['snapshot_hash']='not-a-snapshot'
    with pytest.raises(ValueError,match='snapshot'):publisher.validate_payload(data)


def test_cross_branch_or_invalid_post_record_is_not_a_receipt():
    with pytest.raises(ValueError):publisher.checked_record({'id':123,'permanent_id':'999','content':TEXT},ORG)
    result=publisher.result_from_record({'id':123,'moderation_status':{'status':'unknown'},'text_moderation_status':{'status':'suitable'}},{'org_id':ORG})
    assert result['status']=='pending_moderation'


@pytest.fixture
def browser_fixture(monkeypatch,tmp_path):
    binary=os.getenv('LOCALOS_TEST_CHROMIUM_BINARY')
    if not binary:pytest.skip('requires sandboxed Chromium')
    monkeypatch.setenv('LOCALOS_YANDEX_PROFILE',str(tmp_path/'profile'/'yandex'))
    monkeypatch.setenv('LOCALOS_CHROMIUM_BINARY',binary)
    state={'posts':[],'submit_calls':0,'crash_after_send':False,'moderation':'suitable','fixture_contexts':[],'upload_status':200,'drop_media':False,'upload_completed':False,'stale_preview':False}
    def record(post_id,text):
        return {'id':post_id,'permanent_id':int(ORG),'content':text,'publication_time':1796900000000,
                'moderation_status':{'status':state['moderation']},'text_moderation_status':{'status':state['moderation']},
                'photos':[] if state['drop_media'] and post_id==101 else [{'url_template':'https://avatars.mds.yandex.net/get-sprav-posts/1/approved/%s','moderation_status':{'status':state['moderation']}}]}
    state['posts']=[record(100,'An older, different post.')]
    def html():
        stale='<div class="PostPhotosCollection-Photo"></div>' if state['stale_preview'] else ''
        preload={'initialState':{'edit':{'posts':{'items':state['posts']}}}}
        cards=''.join('<div class="Post"><div class="PostText">'+p['content']+'</div></div>' for p in state['posts'])
        return '''<html><body><h1>Райдерра</h1><span>Онлайн</span><h2>Новая публикация</h2>
        <div class="PostAddForm"><textarea placeholder="'''+publisher.EDITOR+'''" oninput="document.getElementById('create').disabled=!this.value"></textarea>
        <span id="counter">0/4</span><div id="photos">'''+stale+'''</div><input type="file" multiple onchange="upload(this)">
        <button id="create" disabled onclick="fetch('/sprav/fixture-create',{method:'POST'}).then(()=>location.reload())">Создать</button>
        </div><script>function upload(input){document.getElementById('counter').textContent=input.files.length+'/4';fetch('/api/v1/avatars',{method:'POST'}).then(()=>setTimeout(()=>{const n=document.createElement('div');n.className='PostPhotosCollection-Photo';n.style.backgroundImage='url(https://avatars.mds.yandex.net/get-sprav-posts/1/approved/L)';document.getElementById('photos').appendChild(n)},100))};window.__PRELOAD_DATA = '''+json.dumps(preload)+''';</script>'''+cards+f'<p>1-{len(state["posts"])} из {len(state["posts"])}</p></body></html>'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=binary,chromium_sandbox=True)
        @contextmanager
        def open_fixture(*args,**kwargs):
            context=browser.new_context();state['fixture_contexts'].append(context)
            def route(request):
                if '/get-sprav-posts/' in request.request.url:
                    request.fulfill(content_type='image/png',body=PNG)
                elif request.request.url.endswith('/api/v1/avatars'):
                    state['upload_completed']=state['upload_status']==200
                    request.fulfill(status=state['upload_status'],json={'ok':True})
                elif request.request.method=='POST':
                    assert state['upload_completed']
                    state['submit_calls']+=1
                    state['posts'].insert(0,record(101,TEXT))
                    if state['crash_after_send']:
                        request.abort()
                        context.close()
                        return
                    request.fulfill(json={'id':101})
                else:request.fulfill(content_type='text/html; charset=utf-8',body=html())
            context.route('**/*',route)
            try:yield context
            finally:context.close()
        monkeypatch.setattr(publisher,'open_profile',open_fixture)
        # Every request in the synthetic context is fulfilled above; no external network.
        monkeypatch.setattr(publisher,'restrict_network',lambda context:None)
        monkeypatch.setattr(publisher,'collect_authenticated_history',lambda context,org_id:[publisher.checked_record(item,org_id) for item in state['posts']])
        yield state
        browser.close()


def test_exact_approved_post_is_submitted_once_and_receipt_is_reused(browser_fixture):
    result=publisher.run_publication(payload())
    assert result['publish_outcome']=='accepted' and result['status']=='published'
    assert result['provider_post_id']=='101'
    assert publisher.run_publication(payload())==result
    assert browser_fixture['submit_calls']==1


def test_lost_response_reconciles_without_second_click(browser_fixture):
    browser_fixture['crash_after_send']=True
    result=publisher.run_publication(payload())
    assert result['publish_outcome']=='uncertain'
    assert publisher.run_publication(payload())['publish_outcome']=='uncertain'
    browser_fixture['crash_after_send']=False
    reconciled=publisher.run_publication(payload(),reconcile=True)
    assert reconciled['status']=='published'
    assert browser_fixture['submit_calls']==1


def test_matching_existing_post_and_wrong_branch_do_not_submit(browser_fixture):
    browser_fixture['posts'][0]['content']=TEXT
    assert publisher.run_publication(payload())['provider_status']=='existing_matching_post'
    assert browser_fixture['submit_calls']==0
    browser_fixture['posts'][0]['content']='old'
    data=payload();data['branch']['name']='Another business'
    assert publisher.run_publication(data)['publish_outcome']=='not_attempted'
    assert browser_fixture['submit_calls']==0


def test_pending_provider_status_is_not_published(browser_fixture):
    browser_fixture['moderation']='pending'
    result=publisher.run_publication(payload())
    assert result['publish_outcome']=='accepted' and result['status']=='pending_moderation'
    assert browser_fixture['submit_calls']==1



def test_failed_upload_response_cannot_be_treated_as_ready(browser_fixture):
    browser_fixture['upload_status']=500
    result=publisher.run_publication(payload())
    assert result['publish_outcome']=='not_attempted'
    assert browser_fixture['submit_calls']==0


def test_provider_text_receipt_without_approved_photo_is_uncertain(browser_fixture):
    browser_fixture['drop_media']=True
    result=publisher.run_publication(payload())
    assert result['publish_outcome']=='uncertain'
    assert result['provider_status']=='provider_media_unverified'
    assert result['provider_post_id']=='101'
    assert publisher.run_publication(payload())['publish_outcome']=='uncertain'
    assert browser_fixture['submit_calls']==1


def test_zero_counter_with_stale_photo_does_not_submit(browser_fixture):
    browser_fixture['stale_preview']=True
    result=publisher.run_publication(payload())
    assert result['publish_outcome']=='not_attempted'
    assert browser_fixture['submit_calls']==0


def test_temporary_read_failure_keeps_known_provider_acceptance(browser_fixture,monkeypatch):
    browser_fixture['moderation']='pending'
    first=publisher.run_publication(payload())
    assert first['status']=='pending_moderation'
    def unavailable(*args):
        raise publisher.PlaywrightTimeoutError('temporary read timeout')
    monkeypatch.setattr(publisher,'collect_authenticated_history',unavailable)
    result=publisher.run_publication(payload(),reconcile=True)
    assert result['publish_outcome']=='accepted'
    assert result['status']=='pending_moderation'
    assert result['provider_receipt']==first['provider_receipt']
    assert result['reconciliation_status']=='temporarily_unavailable'
    assert browser_fixture['submit_calls']==1
