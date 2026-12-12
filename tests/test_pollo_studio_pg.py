"""Real isolated PostgreSQL; provider calls replaced, never a paid request."""
import importlib.util
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from types import SimpleNamespace
from concurrent.futures import ThreadPoolExecutor

import pytest
import psycopg2
from psycopg2.extras import RealDictCursor
from flask import Flask
from tests.test_pollo_connection_pg import database
from services import pollo_studio, pollo_platform
from services.pollo_mcp import PolloError


@pytest.fixture
def studio(database):
    c=database.cursor
    c.execute('''ALTER TABLE users ADD COLUMN credits_balance INTEGER DEFAULT 1000;
        CREATE TABLE contentplanitems(id TEXT PRIMARY KEY);
        CREATE TABLE photo_assets(id TEXT PRIMARY KEY,business_id TEXT,source TEXT,metadata_json JSONB);
        CREATE TABLE operatorcreditreservations(id TEXT PRIMARY KEY,user_id TEXT,status TEXT,
        reserved_credits INTEGER,charged_credits INTEGER,released_credits INTEGER);
        INSERT INTO users(id,is_active,is_superadmin) VALUES ('root',TRUE,TRUE);
        INSERT INTO photo_assets VALUES ('mine','biz','upload','{}'),('theirs','foreign','upload','{}');''')
    for file in ['20261211_video_generation.py','20261211_pollo_studio.py','20261212_pollo_executor.py']:
        spec=importlib.util.spec_from_file_location('studio_migration',Path(__file__).resolve().parents[1]/'alembic_migrations/versions'/file)
        mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);mod.op=SimpleNamespace(execute=c.execute);mod.upgrade();mod.upgrade()
    for business in ['biz','foreign']:
        pollo_studio.set_limits(c,'root',business,{'version':0,'enabled':True,'monthly_credits':100,'parallel_limit':1,'draft_limit':50})
    database.conn.commit()
    return database


def draft(**patch):
    return {'title':'Мой ролик','preset':'prompt','brief':'Солнечный свет в салоне','format':'9:16','duration':5,
            'scenes':[{'text':'Привет','prompt':'Камера плавно приближается','photo_asset_id':'mine','duration':5}],**patch}


def pricing():
    return {'provider_credit_rub':'2','local_credit_rub':'5','extra_rub':'0',
            'source':'test fixture','valid_until':(datetime.now(timezone.utc)+timedelta(days=1)).isoformat()}


def fake_connection(studio,monkeypatch,reader=None):
    tokens={'access_token':'local-test-access','refresh_token':'local-test-refresh','expires_at':99999999999,'client_id':'test-client'}
    state={'models':[{'brand':'test','model':'model','type':'text2video'}],'commands':[],'tools':['account_status']}
    studio.cursor.execute("UPDATE pollo_platform_connection SET status='connected',connected_by='root',credentials_encrypted=%s,catalog_json=%s::jsonb,pricing_json=%s::jsonb,pricing_version=1 WHERE id='shared'",
        (pollo_platform.auth_encryption.encrypt_auth_data(json.dumps(tokens)),json.dumps(state),json.dumps(pricing())))
    studio.conn.commit()
    class Read:
        def __init__(self,*args):pass
        def catalog(self):return ['account_status']
        def read(self,name,args):return reader(name,args) if reader else {'costCredits':12}
    monkeypatch.setattr(pollo_platform,'PolloReadClient',Read)


def test_isolated_durable_projects_and_revision_conflict(studio):
    saved=pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft()});studio.conn.commit()
    assert len(pollo_studio.listing(studio.cursor,'biz','owner')['projects'])==1
    assert pollo_studio.listing(studio.cursor,'foreign','other')['projects']==[]
    with pytest.raises(PermissionError):pollo_studio.load(studio.cursor,'foreign',saved['id'])
    with pytest.raises(PermissionError):pollo_studio.listing(studio.cursor,'biz','other')
    changed=pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft(title='Новая версия'),'version':1},saved['id'])
    assert changed['version']==2
    with pytest.raises(ValueError):pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft(),'version':1},saved['id'])


def test_cross_tenant_photo_and_arbitrary_external_ids_blocked(studio):
    with pytest.raises(PermissionError):pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft(scenes=[{'text':'','prompt':'x','duration':5,'photo_asset_id':'theirs'}])})
    with pytest.raises(ValueError):pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft(spaceId='foreign-space')})


def test_monthly_limits_and_reserved_balance(studio):
    studio.cursor.execute("INSERT INTO operatorcreditreservations VALUES ('r','owner','reserved',100,20,10)")
    limits=pollo_studio.quota(studio.cursor,'biz','owner')
    assert limits['available_credits']==930 and limits['remaining']==100
    with pytest.raises(PermissionError):pollo_studio.set_limits(studio.cursor,'owner','biz',{})
    with pytest.raises(ValueError):pollo_studio.set_limits(studio.cursor,'root','biz',{'version':0,'enabled':True,'monthly_credits':50,'parallel_limit':1,'draft_limit':1})
    pollo_studio.set_limits(studio.cursor,'root','biz',{'version':1,'enabled':True,'monthly_credits':50,'parallel_limit':1,'draft_limit':1})
    pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft()})
    with pytest.raises(ValueError):pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft()})
    assert pollo_studio.quota(studio.cursor,'foreign','other')['remaining']==100


@pytest.mark.parametrize('amount,expected',[(12,20),(0.25,1),(0,0),(1.01,2)])
def test_markup_four_with_rounding_and_money_conversion(amount,expected):
    assert pollo_studio.cost(pricing(),amount)==expected


@pytest.mark.parametrize('patch',[{'provider_credit_rub':'NaN'},{'local_credit_rub':'0'},{'source':''},{'valid_until':'2020-01-01T00:00:00+00:00'},{'extra_rub':'-1'}])
def test_invalid_pricing_blocks(patch):
    with pytest.raises(ValueError):pollo_studio.cost({**pricing(),**patch},10)


@pytest.mark.parametrize('contract',[{'costCredits':12},{'credits':12,'availableCredits':20,'hasEnoughCredits':True}])
def test_partial_live_estimate_does_not_charge_or_claim_full_price(studio,monkeypatch,contract):
    fake_connection(studio,monkeypatch,lambda name,args:contract)
    saved=pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft(model={'brand':'test','model':'model','type':'text2video'})});studio.conn.commit()
    quote=pollo_studio.quote(studio.cursor,'biz','owner',saved['id'],{'version':1},studio.conn.commit)
    studio.conn.commit()
    assert quote['credits']==20 and quote['complete'] is False and quote['scope']=='first_visual_scene'
    state=pollo_studio.load(studio.cursor,'biz',saved['id'])
    assert state['billing_status']=='none' and state['confirmed_at'] is None and state['reservation_id'] is None
    assert 'provider_credits' not in json.dumps(pollo_studio.listing(studio.cursor,'foreign','other'))
    pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft(),'version':1},saved['id'])
    assert pollo_studio.load(studio.cursor,'biz',saved['id'])['provider_json']=={}


def test_refresh_persisted_even_when_read_fails(studio,monkeypatch):
    fake_connection(studio,monkeypatch)
    tokens={'access_token':'old','refresh_token':'old-refresh','expires_at':0,'client_id':'test-client'}
    studio.cursor.execute("UPDATE pollo_platform_connection SET credentials_encrypted=%s WHERE id='shared'",(pollo_platform.auth_encryption.encrypt_auth_data(json.dumps(tokens)),));studio.conn.commit()
    monkeypatch.setattr(pollo_platform,'token_request',lambda data:{'access_token':'new','refresh_token':'rotated','expires_at':99999999999})
    class Broken:
        def __init__(self,*args):pass
        def catalog(self):raise PolloError('mcp_http_error')
    monkeypatch.setattr(pollo_platform,'PolloReadClient',Broken)
    with pytest.raises(PolloError):pollo_platform.client(studio.cursor,studio.conn.commit)
    studio.conn.rollback()
    saved=json.loads(pollo_platform.auth_encryption.decrypt_auth_data(pollo_platform.row(studio.cursor)['credentials_encrypted']))
    assert saved['refresh_token']=='rotated'


def test_shared_oauth_admin_only_cookie_binding_and_replay(studio,monkeypatch):
    with pytest.raises(PermissionError):pollo_platform.begin(studio.cursor,'owner')
    started=pollo_platform.begin(studio.cursor,'root');studio.conn.commit()
    from urllib.parse import urlsplit, parse_qs
    state=parse_qs(urlsplit(started['authorization_url']).query)['state'][0]
    monkeypatch.setattr(pollo_platform,'token_request',lambda data:{'access_token':'access','refresh_token':'refresh','expires_at':99999999999})
    with pytest.raises(PolloError):pollo_platform.finish(studio.cursor,state,'code','x'*32,studio.conn.commit)
    result=pollo_platform.finish(studio.cursor,state,'code',started['binding_cookie'],studio.conn.commit)
    assert result['scope']=='platform'
    with pytest.raises(PolloError):pollo_platform.finish(studio.cursor,state,'code',started['binding_cookie'],studio.conn.commit)
    listing=pollo_studio.listing(studio.cursor,'biz','owner')
    assert listing['service_connected'] is True and listing['is_admin'] is False
    serialized=json.dumps(listing)
    assert 'access_token' not in serialized and 'available_credits' not in serialized.split('service_connected')[1]


def test_server_paid_block_and_admin_guard(studio,monkeypatch):
    from api import pollo_studio_api
    app=Flask(__name__);app.register_blueprint(pollo_studio_api.pollo_studio_bp)
    monkeypatch.setenv('POLLO_STUDIO_ENABLED','true')
    monkeypatch.setenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED','true')
    actor={'user_id':'owner'}
    monkeypatch.setattr(pollo_studio_api,'require_auth_from_request',lambda:actor)
    monkeypatch.setattr(pollo_studio_api,'DatabaseManager',lambda:SimpleNamespace(conn=studio.conn,close=lambda:None))
    saved=pollo_studio.save(studio.cursor,'biz','owner',{'draft':draft()});studio.conn.commit()
    browser=app.test_client()
    for path in ['/admin/catalog','/admin/oauth/start','/admin/disconnect']:
        assert browser.post('/api/videos/studio'+path,json={}).status_code==403
    response=browser.post('/api/videos/studio/projects/'+saved['id']+'/confirm',json={'business_id':'biz'})
    assert response.status_code==400 and 'заблокированы' in response.get_json()['error']
    assert browser.post('/api/videos/studio/tools/call',json={'name':'generate_video'}).status_code==404
    actor['user_id']='other'
    assert browser.get('/api/videos/studio/projects/'+saved['id']+'?business_id=foreign').status_code==403
    actor.clear()
    assert browser.get('/api/videos/studio?business_id=biz').status_code==401


def test_concurrent_drafts_cannot_overrun_one_client_limit(studio):
    from psycopg2 import sql
    pollo_studio.set_limits(studio.cursor,'root','biz',{'version':1,'enabled':True,'monthly_credits':100,'parallel_limit':1,'draft_limit':1})
    studio.conn.commit()
    def attempt():
        conn=psycopg2.connect(studio.dsn,cursor_factory=RealDictCursor)
        try:
            c=conn.cursor();c.execute(sql.SQL('SET search_path TO {}').format(sql.Identifier(studio.schema)))
            try:
                pollo_studio.save(c,'biz','owner',{'draft':draft()});conn.commit();return 'saved'
            except ValueError:
                conn.rollback();return 'limited'
        finally:conn.close()
    pool=ThreadPoolExecutor(max_workers=2)
    try:assert sorted(pool.map(lambda _:attempt(),range(2)))==['limited','saved']
    finally:pool.shutdown()


def test_local_photo_upload_and_cross_tenant_preview(studio,monkeypatch,tmp_path):
    import io
    from PIL import Image
    from api import pollo_studio_api
    studio.cursor.execute('''ALTER TABLE photo_assets ADD COLUMN original_url TEXT,ADD COLUMN storage_key TEXT,
        ADD COLUMN versions_json JSONB,ADD COLUMN content_hash TEXT,ADD COLUMN analysis_status TEXT,
        ADD COLUMN created_by TEXT,ADD COLUMN created_at TIMESTAMPTZ,ADD COLUMN updated_at TIMESTAMPTZ;''')
    studio.conn.commit()
    app=Flask(__name__);app.register_blueprint(pollo_studio_api.pollo_studio_bp)
    monkeypatch.setenv('POLLO_STUDIO_ENABLED','true');monkeypatch.setenv('MEDIA_STORAGE_BACKEND','local');monkeypatch.setenv('MEDIA_UPLOAD_DIR',str(tmp_path))
    actor={'user_id':'owner'}
    monkeypatch.setattr(pollo_studio_api,'require_auth_from_request',lambda:actor)
    monkeypatch.setattr(pollo_studio_api,'DatabaseManager',lambda:SimpleNamespace(conn=studio.conn,close=lambda:None))
    browser=app.test_client()
    image=Image.new('RGB',(8,8));output=io.BytesIO();image.save(output,format='PNG')
    result=browser.post('/api/videos/studio/photos',data={'business_id':'biz','rights_confirmed':'true','file':(io.BytesIO(output.getvalue()),'scene.png')})
    assert result.status_code==200
    photo=result.get_json()['id']
    preview=browser.get('/api/videos/studio/photos/'+photo+'?business_id=biz')
    assert preview.status_code==200 and preview.mimetype=='image/jpeg'
    actor['user_id']='other'
    assert browser.get('/api/videos/studio/photos/'+photo+'?business_id=foreign').status_code==403
    actor['user_id']='owner'
    assert browser.post('/api/videos/studio/photos',data={'business_id':'biz','rights_confirmed':'true','file':(io.BytesIO(b'not image'),'scene.png')}).status_code==400
