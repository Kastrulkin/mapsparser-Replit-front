"""Full executor with real local PostgreSQL, ledger and FFmpeg; zero external writes."""
import importlib.util
import io
import json
from pathlib import Path
from types import SimpleNamespace
import uuid

import pytest
from psycopg2 import sql
from tests.test_pollo_studio_pg import studio,draft,pricing
from tests.test_pollo_connection_pg import database
from services import pollo_execution,pollo_studio,pollo_platform,pollo_gateway,pollo_composition
from services import operator_credit_reservation


@pytest.fixture
def executor(studio,monkeypatch,tmp_path):
    c=studio.cursor
    c.execute('''ALTER TABLE users ADD COLUMN updated_at TIMESTAMP DEFAULT NOW();
        ALTER TABLE businesses ADD COLUMN subscription_tier TEXT DEFAULT 'elite';
        ALTER TABLE businesses ADD COLUMN subscription_status TEXT DEFAULT 'active';
        ALTER TABLE businesses ADD COLUMN subscription_ends_at TIMESTAMP;
        ALTER TABLE photo_assets ADD COLUMN content_hash TEXT,ADD COLUMN storage_key TEXT;
        CREATE TABLE operatoractions(id TEXT PRIMARY KEY);
        CREATE TABLE credit_ledger(id TEXT PRIMARY KEY,user_id TEXT,subscription_id TEXT,delta INTEGER,reason TEXT,
            period_start TIMESTAMP,period_end TIMESTAMP,external_id TEXT,created_at TIMESTAMP);
        ALTER TABLE operatorcreditreservations ADD COLUMN business_id TEXT,ADD COLUMN action_key TEXT,
            ADD COLUMN idempotency_key TEXT,ADD COLUMN estimated_credits INTEGER DEFAULT 0,
            ADD COLUMN credit_ledger_id TEXT,ADD COLUMN metadata JSONB,
            ADD COLUMN created_at TIMESTAMP DEFAULT NOW(),ADD COLUMN updated_at TIMESTAMP DEFAULT NOW(),ADD COLUMN finalized_at TIMESTAMP;
        ALTER TABLE operatorcreditreservations ALTER COLUMN charged_credits SET DEFAULT 0;
        ALTER TABLE operatorcreditreservations ALTER COLUMN released_credits SET DEFAULT 0;
        CREATE UNIQUE INDEX unique_reservation ON operatorcreditreservations(business_id,action_key,idempotency_key);''')
    spec=importlib.util.spec_from_file_location('queue_migration',Path(__file__).resolve().parents[1]/'alembic_migrations/versions/20260727_add_operator_async_jobs.py')
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);module.op=SimpleNamespace(execute=c.execute);module.upgrade()
    c.execute('ALTER TABLE operator_async_jobs ADD COLUMN lease_token TEXT')
    from PIL import Image
    image=Image.new('RGB',(640,360),'orange');buf=io.BytesIO();image.save(buf,format='PNG')
    photo=tmp_path/'photo.png';photo.write_bytes(buf.getvalue())
    import hashlib
    c.execute("UPDATE photo_assets SET storage_key=%s,content_hash=%s WHERE id='mine'",(str(photo),hashlib.sha256(photo.read_bytes()).hexdigest()))
    models=[{'brand':'local-fixture','model':'fixture-video','type':'text2video'},
            {'brand':'local-fixture','model':'fixture-photo','type':'image2video'},
            {'brand':'local-fixture','model':'fixture-voice','type':'text2speech'}]
    catalog={'models':models,'commands':[]}
    c.execute("UPDATE pollo_platform_connection SET status='connected',connected_by='root',grant_revision=1,catalog_json=%s::jsonb,pricing_json=%s::jsonb,pricing_version=1,execution_limits_json=%s::jsonb WHERE id='shared'",(json.dumps(catalog),json.dumps(pricing()),json.dumps({'enabled':True,'parallel_limit':3,'monthly_provider_credits':1000})))
    # Existing ledger helpers assume public for metadata; point only these metadata
    # queries at the dedicated randomized test schema. Reservation/charge SQL is real.
    def table_exists(cursor,name):cursor.execute('SELECT to_regclass(%s) present',(name,));return bool(cursor.fetchone()['present'])
    def column_exists(cursor,name,column):
        cursor.execute('SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema() AND table_name=%s AND column_name=%s',(name,column));return bool(cursor.fetchone())
    monkeypatch.setattr(operator_credit_reservation,'_table_exists',table_exists)
    monkeypatch.setattr(operator_credit_reservation,'_table_has_column',column_exists)
    monkeypatch.setenv('MEDIA_STORAGE_BACKEND','local');monkeypatch.setenv('MEDIA_UPLOAD_DIR',str(tmp_path))
    monkeypatch.setenv('POLLO_EXECUTION_ENABLED','true');monkeypatch.setenv('POLLO_PAID_REQUESTS_ENABLED','false')
    monkeypatch.setattr(pollo_execution,'fixture_mode',lambda:True)
    import sys
    monkeypatch.syspath_prepend(str(Path(__file__).resolve().parents[1]/'scripts'))
    import pollo_execution_fixture
    monkeypatch.setattr(pollo_execution_fixture,'ROOT',tmp_path/'provider')
    monkeypatch.setattr(pollo_execution,'read_client',lambda cursor,commit:pollo_execution_fixture.Reader(catalog))
    monkeypatch.setattr(pollo_execution,'provider_factory',pollo_execution_fixture.Gateway)
    def manager():
        import psycopg2
        from psycopg2.extras import RealDictCursor
        conn=psycopg2.connect(studio.dsn,cursor_factory=RealDictCursor)
        cursor=conn.cursor();cursor.execute(sql.SQL('SET search_path TO {}').format(sql.Identifier(studio.schema)))
        conn.commit();return SimpleNamespace(conn=conn,close=conn.close)
    monkeypatch.setattr(pollo_execution,'DatabaseManager',manager)
    studio.conn.commit()
    return SimpleNamespace(db=studio,manager=manager,models=models,tmp=tmp_path)


def prepare(executor,photo=False,speech=True,ratio='9:16',resolution='720p'):
    c=executor.db.cursor
    model=executor.models[1 if photo else 0]
    scene={'prompt':'Медленное движение камеры','text':'Привет!' if speech else '', 'photo_asset_id':'mine' if photo else '', 'duration':2}
    payload=draft(format=ratio,resolution=resolution,preset='photo' if photo else 'prompt',model=model,scenes=[scene,{**scene,'text':'До встречи!' if speech else ''}],
                  audio_model=executor.models[2],voice_id='fixture-ru')
    project=pollo_studio.save(c,'biz','owner',{'draft':payload});executor.db.conn.commit()
    quote=pollo_execution.build_plan(c,'biz','owner',project['id'],{'version':1},executor.db.conn.commit);executor.db.conn.commit()
    return project,quote


def confirm(executor,project,quote):
    result=pollo_execution.confirm(executor.db.cursor,'biz','owner',project['id'],{'version':1,'quote_hash':quote['quote_hash'],'credits':quote['credits']})
    executor.db.conn.commit();return result


def step(executor,project):
    c=executor.db.cursor
    row=pollo_studio.load(c,'biz',project['id']);job=row['job_id'];token=str(uuid.uuid4())
    c.execute("UPDATE operator_async_jobs SET status='running',lease_token=%s WHERE id=%s RETURNING *",(token,job));claimed=dict(c.fetchone());executor.db.conn.commit()
    return pollo_execution.process_job(claimed)


@pytest.mark.parametrize('photo,speech,ratio,resolution',[(False,True,'9:16','720p'),(True,True,'16:9','720p'),(False,False,'9:16','720p'),(True,False,'9:16','1080p')])
def test_complete_file_real_render_and_single_charge(executor,photo,speech,ratio,resolution):
    project,quote=prepare(executor,photo,speech,ratio,resolution)
    assert quote['complete'] and quote['credits']>0 and len(quote['parts'])==(4 if speech else 2)
    queued=confirm(executor,project,quote)
    assert queued['status']=='queued'
    assert confirm(executor,project,quote)['id']==queued['id']
    for _ in range(35):
        result=step(executor,project)
        if result['status'] in {'ready','failed','reconciling'}:break
    assert result['status']=='ready'
    c=executor.db.cursor;row=pollo_studio.load(c,'biz',project['id']);executor.db.conn.commit()
    assert row['billing_status']=='charged' and row['storage_json']['duration_sec']>=4
    facts=pollo_composition.probe(row['storage_json']['original']['storage_path'])
    assert any(v['codec_name']=='h264' for v in facts['streams'])
    assert any(v['codec_name']=='aac' for v in facts['streams'])
    assert ('subtitles' in row['storage_json'])==speech
    c.execute('SELECT COUNT(*) count,SUM(delta) delta FROM credit_ledger');ledger=c.fetchone()
    assert ledger['count']==1 and ledger['delta']==-quote['credits']
    step(executor,project)
    c.execute('SELECT COUNT(*) count FROM credit_ledger');assert c.fetchone()['count']==1
    with pytest.raises(PermissionError):pollo_studio.load(c,'foreign',project['id'])


def test_old_markup_plan_requires_new_estimate(executor):
    project,quote=prepare(executor,False,False,'9:16','720p')
    c=executor.db.cursor
    row=pollo_studio.load(c,'biz',project['id'])
    stored=row['provider_json'];stored['execution_plan']['markup']=10
    quote['quote_hash']=pollo_execution.digest(stored['execution_plan'])
    c.execute('UPDATE video_generations SET provider_json=%s::jsonb WHERE id=%s',(json.dumps(stored),project['id']))
    executor.db.conn.commit()
    with pytest.raises(ValueError):confirm(executor,project,quote)
    executor.db.conn.rollback()
    c.execute('SELECT COUNT(*) count FROM operatorcreditreservations')
    assert c.fetchone()['count']==0


def test_timeout_after_submission_never_submits_twice(executor,monkeypatch):
    project,quote=prepare(executor,speech=False);confirm(executor,project,quote)
    calls=[]
    class Lost:
        def __init__(self,*args):pass
        def submit(self,*args):calls.append('submitted');raise TimeoutError()
    monkeypatch.setattr(pollo_execution,'provider_factory',Lost)
    assert step(executor,project)['status']=='reconciling'
    assert step(executor,project)['status']=='reconciling'
    assert calls==['submitted']
    c=executor.db.cursor;c.execute("SELECT status FROM video_pollo_steps WHERE video_id=%s ORDER BY ordinal LIMIT 1",(project['id'],));assert c.fetchone()['status']=='uncertain'
    c.execute('SELECT COUNT(*) count FROM credit_ledger');assert c.fetchone()['count']==0
    c.execute('SELECT status FROM operatorcreditreservations');assert c.fetchone()['status']=='reserved'


def test_definitive_failure_releases_reservation(executor,monkeypatch):
    project,quote=prepare(executor,speech=False);confirm(executor,project,quote)
    step(executor,project)
    class Failure:
        def __init__(self,*args):pass
        def poll(self,*args):return {'status':'failed'}
    monkeypatch.setattr(pollo_execution,'provider_factory',Failure)
    assert step(executor,project)['status']=='failed'
    row=pollo_studio.load(executor.db.cursor,'biz',project['id'])
    assert row['billing_status']=='released'
    executor.db.cursor.execute('SELECT credits_balance FROM users WHERE id=%s',('owner',));assert executor.db.cursor.fetchone()['credits_balance']==1000


def test_changed_quote_and_quota_block_before_reservation(executor):
    project,quote=prepare(executor,speech=False)
    c=executor.db.cursor;c.execute("UPDATE video_client_limits SET monthly_credits=0 WHERE business_id='biz'");executor.db.conn.commit()
    with pytest.raises(ValueError):confirm(executor,project,quote)
    c.execute('SELECT COUNT(*) count FROM operatorcreditreservations');assert c.fetchone()['count']==0


def test_real_adapter_blocked_even_with_fixture_admission(monkeypatch):
    monkeypatch.setenv('POLLO_PAID_REQUESTS_ENABLED','false')
    class NoNetwork:
        def post(self,*args,**kwargs):pytest.fail('Network must not be reached')
    real=pollo_gateway.ExecutionClient('synthetic-token',session=NoNetwork())
    for name in pollo_gateway.WRITE_TOOLS:
        with pytest.raises(Exception):real.operation(name,{})


def test_media_host_private_redirect_and_schema_guard(monkeypatch):
    for url in ['http://videocdn.pollo.ai/x','https://127.0.0.1/x','https://evil.example/x','https://videocdn.pollo.ai.evil.example/x']:
        with pytest.raises(ValueError):pollo_gateway.validate_media_url(url)
    monkeypatch.setattr(pollo_gateway.socket,'getaddrinfo',lambda *args,**kw:[(None,None,None,None,('127.0.0.1',443))])
    with pytest.raises(ValueError):pollo_gateway.validate_media_url('https://videocdn.pollo.ai/x')
    with pytest.raises(ValueError):pollo_execution.arguments({}, {'fields':[{'name':'duration','type':'enum','values':[5,10]}]}, {'duration':60})


def test_two_simultaneous_confirms_share_atomic_client_limit(executor):
    from concurrent.futures import ThreadPoolExecutor
    one,q1=prepare(executor,speech=False);two,q2=prepare(executor,speech=False)
    executor.db.cursor.execute("UPDATE video_client_limits SET parallel_limit=1 WHERE business_id='biz'");executor.db.conn.commit()
    def attempt(item):
        p,q=item;db=executor.manager()
        try:
            try:
                pollo_execution.confirm(db.conn.cursor(),'biz','owner',p['id'],{'version':1,'quote_hash':q['quote_hash'],'credits':q['credits']});db.conn.commit();return 'queued'
            except ValueError:db.conn.rollback();return 'limited'
        finally:db.close()
    pool=ThreadPoolExecutor(max_workers=2)
    try:assert sorted(pool.map(attempt,[(one,q1),(two,q2)]))==['limited','queued']
    finally:pool.shutdown()
    executor.db.cursor.execute('SELECT COUNT(*) count FROM operatorcreditreservations');assert executor.db.cursor.fetchone()['count']==1


def test_changed_grant_photo_and_expired_quote_never_charge(executor):
    p,q=prepare(executor,photo=True)
    c=executor.db.cursor;c.execute("UPDATE pollo_platform_connection SET grant_revision=2 WHERE id='shared'");executor.db.conn.commit()
    with pytest.raises(ValueError):confirm(executor,p,q)
    c.execute("UPDATE pollo_platform_connection SET grant_revision=1 WHERE id='shared'");c.execute("UPDATE video_generations SET expires_at=NOW()-INTERVAL '1 second' WHERE id=%s",(p['id'],));executor.db.conn.commit()
    with pytest.raises(ValueError):confirm(executor,p,q)
    c.execute("UPDATE video_generations SET expires_at=NOW()+INTERVAL '1 minute' WHERE id=%s",(p['id'],));executor.db.conn.commit()
    (executor.tmp/'photo.png').write_bytes(b'changed')
    with pytest.raises(ValueError):confirm(executor,p,q)
    c.execute('SELECT COUNT(*) count FROM operatorcreditreservations');assert c.fetchone()['count']==0


def test_private_file_api_tickets_range_and_cross_tenant(executor,monkeypatch):
    from flask import Flask
    from api import pollo_studio_api
    p,q=prepare(executor,speech=False);confirm(executor,p,q)
    for _ in range(30):
        if step(executor,p)['status']=='ready':break
    app=Flask(__name__);app.register_blueprint(pollo_studio_api.pollo_studio_bp)
    actor={'user_id':'owner'}
    monkeypatch.setenv('POLLO_STUDIO_ENABLED','true')
    monkeypatch.setattr(pollo_studio_api,'require_auth_from_request',lambda:actor)
    monkeypatch.setattr(pollo_studio_api,'DatabaseManager',executor.manager)
    browser=app.test_client();prefix='/api/videos/studio/projects/'+p['id']
    access=browser.get(prefix+'/file-access?business_id=biz');assert access.status_code==200
    url=access.get_json()['url']
    result=browser.get(url,headers={'Range':'bytes=0-255'})
    assert result.status_code==206 and len(result.data)==256
    actor['user_id']='other'
    assert browser.get(prefix+'/file-access?business_id=foreign').status_code==403
    assert browser.get(url).status_code==403
    actor.clear()
    assert browser.get(url).status_code==200
    assert browser.get(url.replace('business_id=biz','business_id=foreign')).status_code==401


def test_manual_resolution_requires_admin_and_evidence(executor,monkeypatch):
    from flask import Flask
    from api import pollo_studio_api
    p,q=prepare(executor,speech=False);confirm(executor,p,q)
    class Lost:
        def __init__(self,*args):pass
        def submit(self,*args):raise TimeoutError()
    monkeypatch.setattr(pollo_execution,'provider_factory',Lost);step(executor,p)
    app=Flask(__name__);app.register_blueprint(pollo_studio_api.pollo_studio_bp)
    actor={'user_id':'owner'}
    monkeypatch.setenv('POLLO_STUDIO_ENABLED','true');monkeypatch.setattr(pollo_studio_api,'require_auth_from_request',lambda:actor)
    monkeypatch.setattr(pollo_studio_api,'DatabaseManager',executor.manager)
    browser=app.test_client();path='/api/videos/studio/projects/'+p['id']+'/resolve-failure'
    body={'business_id':'biz','reason':'Проверен тестовый поставщик','confirm_no_deliverable':True}
    assert browser.post(path,json=body).status_code==403
    actor['user_id']='root'
    assert browser.post(path,json={**body,'confirm_no_deliverable':False}).status_code==400
    assert browser.post(path,json=body).status_code==200
    row=pollo_studio.load(executor.db.cursor,'biz',p['id']);assert row['status']=='failed' and row['billing_status']=='released'


def test_paused_budget_stops_new_submissions_but_keeps_receipts(executor):
    p,q=prepare(executor,speech=False);confirm(executor,p,q)
    executor.db.cursor.execute("UPDATE pollo_platform_connection SET execution_limits_json='{}' WHERE id='shared'");executor.db.conn.commit()
    assert step(executor,p)['status']=='queued'
    executor.db.cursor.execute("SELECT COUNT(*) count FROM video_pollo_steps WHERE status<>'pending'");assert executor.db.cursor.fetchone()['count']==0


def test_changed_payer_stops_before_external_submission(executor):
    p,q=prepare(executor,speech=False);confirm(executor,p,q)
    executor.db.cursor.execute("UPDATE businesses SET owner_id='other' WHERE id='biz'");executor.db.conn.commit()
    assert step(executor,p)['status']=='reconciling'
    executor.db.cursor.execute("SELECT COUNT(*) count FROM video_pollo_steps WHERE status<>'pending'");assert executor.db.cursor.fetchone()['count']==0


def test_upload_normalizes_phone_orientation():
    from PIL import Image
    image=Image.new('RGB',(10,20));exif=image.getexif();exif[274]=6
    buffer=io.BytesIO();image.save(buffer,format='JPEG',exif=exif)
    result=Image.open(io.BytesIO(pollo_gateway.image_bytes(buffer.getvalue())))
    assert result.size==(20,10)


def test_provider_price_change_stops_before_new_paid_call(executor,monkeypatch):
    p,q=prepare(executor,speech=False);confirm(executor,p,q)
    class Changed:
        def read(self,name,args):return {'credits':999}
        def account(self):return {'available_credits':10000}
    monkeypatch.setattr(pollo_execution,'read_client',lambda *args:Changed())
    assert step(executor,p)['status']=='reconciling'
    executor.db.cursor.execute("SELECT COUNT(*) count FROM video_pollo_steps WHERE status<>'pending'");assert executor.db.cursor.fetchone()['count']==0
