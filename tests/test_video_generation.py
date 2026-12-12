"""Real isolated PostgreSQL, fake external provider, no production/model calls.

Set VIDEO_TEST_DATABASE_URL to a disposable local database. Tests never read .env.
The database name must start with localos_video_test_.
"""
import hashlib
import hmac
import importlib
import json
import os
import shutil
import subprocess
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

import psycopg2
import psycopg2.extras
import pytest
from flask import Flask

from services import video_generation, video_jobs, video_settings, video_speech_jobs
from services.video_provider import VaideoAdapter, VideoProviderError, verify_webhook
from services.operator_async_jobs import claim_next_operator_async_job
from services.operator_credit_reservation import release_stale_reserved_credits


@pytest.fixture(scope='module')
def dsn():
    value = os.getenv('VIDEO_TEST_DATABASE_URL','')
    if not value:
        pytest.skip('VIDEO_TEST_DATABASE_URL not configured')
    parsed = urlparse(value)
    assert parsed.hostname in {'127.0.0.1','localhost'}
    assert parsed.path.startswith('/localos_video_test_')
    return value


def connect(dsn):
    return psycopg2.connect(dsn,cursor_factory=psycopg2.extras.RealDictCursor)


@pytest.fixture
def db(dsn, monkeypatch, tmp_path):
    conn = connect(dsn)
    c = conn.cursor()
    c.execute('DROP SCHEMA public CASCADE')
    c.execute('CREATE SCHEMA public')
    c.execute('''CREATE TABLE users(id TEXT PRIMARY KEY,is_active BOOLEAN DEFAULT TRUE,is_superadmin BOOLEAN DEFAULT FALSE,
        credits_balance INTEGER DEFAULT 1000,updated_at TIMESTAMPTZ DEFAULT NOW());
        CREATE TABLE networks(id TEXT PRIMARY KEY,owner_id TEXT);
        CREATE TABLE businesses(id TEXT PRIMARY KEY,owner_id TEXT REFERENCES users(id),network_id TEXT,
        is_active BOOLEAN DEFAULT TRUE,name TEXT,address TEXT,subscription_tier TEXT DEFAULT 'starter',
        subscription_status TEXT DEFAULT 'active',subscription_ends_at TIMESTAMPTZ);
        CREATE TABLE business_members(business_id TEXT,user_id TEXT,role TEXT,status TEXT);
        CREATE TABLE network_members(network_id TEXT,user_id TEXT,role TEXT,status TEXT);
        CREATE TABLE contentplans(id TEXT PRIMARY KEY,business_id TEXT);
        CREATE TABLE contentplanitems(id TEXT PRIMARY KEY,plan_id TEXT,draft_text TEXT,status TEXT DEFAULT 'draft',updated_at TIMESTAMPTZ DEFAULT NOW());
        CREATE TABLE userservices(id TEXT PRIMARY KEY,business_id TEXT,name TEXT,description TEXT,price TEXT,is_active BOOLEAN DEFAULT TRUE);
        CREATE TABLE social_posts(id TEXT PRIMARY KEY,business_id TEXT,content_plan_item_id TEXT,status TEXT,
        automation_task_id TEXT,approved_at TIMESTAMPTZ,approval_id TEXT,metadata_json JSONB,updated_at TIMESTAMPTZ DEFAULT NOW());
        CREATE TABLE operatoractions(id TEXT PRIMARY KEY);
        CREATE TABLE credit_ledger(id TEXT PRIMARY KEY,user_id TEXT,subscription_id TEXT,delta INTEGER,reason TEXT,
        period_start TIMESTAMP,period_end TIMESTAMP,external_id TEXT,created_at TIMESTAMP);
        CREATE TABLE aiprompts(id TEXT,prompt_type TEXT,prompt_text TEXT,updated_at TIMESTAMPTZ);
        CREATE TABLE content_voice_profiles(business_id TEXT,summary TEXT,preferences_json JSONB,
        forbidden_phrases_json JSONB,typical_ctas_json JSONB,status TEXT,version INTEGER);
        CREATE TABLE photo_assets(id TEXT PRIMARY KEY,business_id TEXT,source TEXT,content_hash TEXT,versions_json JSONB,metadata_json JSONB);
        CREATE TABLE external_video_assets(id TEXT,business_id TEXT);
        CREATE TABLE content_external_video_usage(video_id TEXT,business_id TEXT,item_id TEXT,active BOOLEAN,created_at TIMESTAMPTZ)
    ''')
    monkeypatch.setattr('alembic.op.execute',c.execute)
    monkeypatch.setattr('alembic.op.get_bind',lambda: None)
    reservation = importlib.import_module('alembic_migrations.versions.20260521_add_operator_credit_reservations')
    monkeypatch.setattr(reservation,'_has_table',lambda _: True)
    reservation.upgrade()
    importlib.import_module('alembic_migrations.versions.20260727_add_operator_async_jobs').upgrade()
    c.execute('ALTER TABLE operator_async_jobs ADD COLUMN lease_token TEXT')
    migration = importlib.import_module('alembic_migrations.versions.20261211_video_generation')
    migration.upgrade()
    migration.upgrade()  # idempotent local migration
    speech_migration = importlib.import_module('alembic_migrations.versions.20261211_video_speechkit')
    speech_migration.upgrade(); speech_migration.upgrade()
    c.execute("INSERT INTO users(id,is_superadmin) VALUES ('owner',TRUE),('staff',FALSE),('viewer',FALSE),('other',FALSE)")
    c.execute("INSERT INTO businesses(id,owner_id,name,address) VALUES ('biz','owner','Салон','Адрес'),('otherbiz','other','Другой','Другой адрес')")
    c.execute("INSERT INTO business_members VALUES ('biz','staff','member','active'),('biz','viewer','viewer','active')")
    c.execute("INSERT INTO contentplans VALUES ('plan','biz')")
    c.execute("INSERT INTO contentplanitems(id,plan_id,draft_text) VALUES ('post','plan','Полезный совет об уходе за волосами')")
    c.execute("INSERT INTO userservices(id,business_id,name,description,price) VALUES ('service','biz','Стрижка','Описание','1000')")
    c.execute("INSERT INTO social_posts(id,business_id,content_plan_item_id,status,approved_at,approval_id) VALUES ('social','biz','post','approved',NOW(),'old')")
    monkeypatch.setenv('EXTERNAL_AUTH_SECRET_KEY','local-video-test-secret-never-production')
    monkeypatch.setenv('MEDIA_STORAGE_BACKEND','local')
    monkeypatch.setenv('MEDIA_UPLOAD_DIR',str(tmp_path))
    monkeypatch.delenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED',raising=False)
    monkeypatch.setenv('OPERATOR_SPEECHKIT_API_KEY','test-speech-key')
    from PIL import Image
    photo_path = tmp_path / 'photo.jpg'
    image = Image.new('RGB',(360,640),(180,115,60)); image.save(photo_path); image.close()
    c.execute('INSERT INTO photo_assets VALUES (%s,%s,%s,%s,%s::jsonb,%s::jsonb)',('photo','biz','upload',hashlib.sha256(photo_path.read_bytes()).hexdigest(),json.dumps({'original':{'storage_path':str(photo_path)}}),json.dumps({'upload':{'original_name':'Фото бизнеса'}})))
    config = {**video_settings.DEFAULTS,'enabled':True,'business_ids':['biz'],'rights_verified':True,'idempotency_hours':24,
              'eur_rub':'100','fx_source':'test fixture','fx_valid_until':(datetime.now(timezone.utc)+timedelta(days=1)).isoformat(),
              'budget_eur':'100','test_budget_eur':'10','budget_rub':'100','test_budget_rub':'10',
              'speechkit_price_valid_until':(datetime.now(timezone.utc)+timedelta(days=1)).isoformat()}
    video_settings.save_settings(c,'owner',{**config,'version':0,'api_key':'test-key','webhook_secret':'test-hook'})
    conn.commit()
    class Database:
        def __init__(self):
            self.conn = connect(dsn)
        def close(self):
            self.conn.close()
    monkeypatch.setattr(video_speech_jobs,'DatabaseManager',Database)
    import api.video_generation_api
    monkeypatch.setattr(api.video_generation_api,'DatabaseManager',Database)
    # Any accidental real provider access fails the test.
    def forbidden(*args,**kwargs):
        raise AssertionError('External network access forbidden in video tests')
    monkeypatch.setattr('requests.request',forbidden)
    monkeypatch.setattr('requests.get',forbidden)
    monkeypatch.setattr('requests.post',forbidden)
    yield conn
    conn.close()


def make_quote(db,uid='owner',**kwargs):
    return video_generation.quote(db.cursor(),'biz',uid,{'scenario':'custom','topic':'Уход за волосами','duration_sec':15,
        'scenes':[{'text':'Уход за волосами.','photo_asset_id':'photo'}],**kwargs})


def confirmed(db,monkeypatch,uid='owner',**kwargs):
    q = make_quote(db,uid,**kwargs)
    monkeypatch.setenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED','true')
    video_generation.confirm(db.cursor(),'biz',uid,q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})
    db.commit()
    return q


def claim(db):
    c = db.cursor()
    c.execute("UPDATE operator_async_jobs SET next_attempt_at=NOW() WHERE status='queued'")
    job = claim_next_operator_async_job(c,background=True,background_only=True)
    db.commit()
    assert job
    return job


def get(db,identifier):
    db.rollback()
    return video_generation.load(db.cursor(),'biz',identifier)


def wav_tone(duration=0.75):
    import io,math,struct,wave
    output = io.BytesIO()
    wav = wave.open(output,'wb')
    try:
        wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(16000)
        wav.writeframes(b''.join(struct.pack('<h',round(3500*math.sin(i*2*math.pi*440/16000))) for i in range(round(duration*16000))))
    finally:
        wav.close()
    return output.getvalue()


class FakeSpeech:
    calls = []
    timeout = False
    def __init__(self):
        pass
    def synthesize_video_chunk(self,text,*,voice):
        self.calls.append((text,voice))
        if self.timeout:
            raise ValueError('speech_result_unknown')
        return wav_tone()


@pytest.fixture
def fake(monkeypatch):
    FakeSpeech.calls = []; FakeSpeech.timeout = False
    monkeypatch.setattr(video_speech_jobs,'SpeechKit',FakeSpeech)
    return FakeSpeech


def finish(db,limit=40):
    for _ in range(limit):
        result = video_jobs.process_job(claim(db))
        if result['status'] in {'ready','failed','reconciling'}:
            return result
    raise AssertionError('Video did not finish')


def api_client(monkeypatch,user):
    import api.video_generation_api
    monkeypatch.setattr(api.video_generation_api,'require_auth_from_request',lambda:{'user_id':user} if user else None)
    app = Flask(__name__);app.register_blueprint(api.video_generation_api.video_generation_bp)
    return app.test_client()


def test_price_quote_and_disabled_paid_gate(db):
    from services.video_settings import speech_price
    config = video_settings.settings(db.cursor())
    assert speech_price(config,100)['speech_rub']=='0.1342'
    assert speech_price(config,100)['credits']==1
    q = make_quote(db)
    assert q['credits']==1
    assert 'Уход за волосами.' in q['task']
    with pytest.raises(ValueError,match='выключены'):
        video_generation.confirm(db.cursor(),'biz','owner',q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})
    c=db.cursor();c.execute('SELECT COUNT(*) n FROM operatorcreditreservations');assert c.fetchone()['n']==0
    with pytest.raises(VideoProviderError,match='paid_requests_disabled'):
        VaideoAdapter('unused').create_video({},'key')


def test_permissions_source_changes_and_stale_quotes(db,monkeypatch):
    for uid in ('viewer','other'):
        with pytest.raises(PermissionError):make_quote(db,uid)
    q=make_quote(db,scenario='post',item_id='post');c=db.cursor()
    monkeypatch.setenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED','true')
    c.execute("UPDATE contentplanitems SET draft_text='Другой текст',updated_at=NOW()+INTERVAL '1 second'")
    with pytest.raises(ValueError,match='Источник изменился'):
        video_generation.confirm(c,'biz','owner',q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})
    q=make_quote(db);c.execute("UPDATE video_generations SET expires_at=NOW()-INTERVAL '1 minute' WHERE id=%s",(q['id'],))
    with pytest.raises(ValueError,match='устарел'):
        video_generation.confirm(c,'biz','owner',q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})


def test_confirmation_replay_and_owner_balance(db,monkeypatch):
    q=confirmed(db,monkeypatch,uid='staff');monkeypatch.delenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED')
    c=db.cursor();video_generation.confirm(c,'biz','staff',q['id'],{})
    c.execute('SELECT user_id,reserved_credits FROM operatorcreditreservations')
    assert dict(c.fetchone())=={'user_id':'owner','reserved_credits':1}
    c.execute('SELECT COUNT(*) n FROM operator_async_jobs');assert c.fetchone()['n']==1
    c.execute('SELECT COUNT(*) n FROM video_speech_chunks');assert c.fetchone()['n']==1


def test_stale_reservation_recovery_preserves_video(db,monkeypatch):
    confirmed(db,monkeypatch);c=db.cursor();c.execute("UPDATE operatorcreditreservations SET created_at=NOW()-INTERVAL '2 days'")
    assert release_stale_reserved_credits(c)['released_count']==0
    c.execute('SELECT status FROM operatorcreditreservations');assert c.fetchone()['status']=='reserved'


def test_end_to_end_save_review_attach_and_private_file(db,monkeypatch,fake):
    q=confirmed(db,monkeypatch)
    assert finish(db)['status']=='ready'
    row=get(db,q['id']);assert row['billing_status']=='charged'
    assert Path(row['storage_json']['original']['storage_path']).exists()
    assert len(fake.calls)==1
    client=api_client(monkeypatch,'owner')
    response=client.post('/api/videos/'+q['id']+'/review',json={'business_id':'biz','file_version':row['storage_json']['content_hash'],'decision':'approved'})
    assert response.status_code==200,response.json
    c=db.cursor();c.execute("SELECT updated_at FROM contentplanitems WHERE id='post'");version=str(c.fetchone()['updated_at'])
    response=client.post('/api/videos/'+q['id']+'/attach',json={'business_id':'biz','item_id':'post','item_version':version})
    assert response.status_code==200,response.json
    db.rollback();c.execute("SELECT status,approval_id FROM social_posts WHERE id='social'")
    assert dict(c.fetchone())=={'status':'needs_review','approval_id':None}
    from services.social_posts.publish_guard import assert_supervised_publish_supported
    monkeypatch.setattr('services.content_plan_sources.assert_event_current',lambda *args:None)
    with pytest.raises(ValueError,match='вручную'):assert_supervised_publish_supported(c,{'business_id':'biz','content_plan_item_id':'post'})
    response=client.get('/api/videos/'+q['id']+'/file-access?business_id=biz');assert response.status_code==200
    url=response.json['url'];srt=response.json['subtitles_url']
    viewer=api_client(monkeypatch,'viewer')
    assert viewer.get('/api/videos?business_id=biz').json['can_generate'] is False
    assert viewer.get('/api/videos/'+q['id']+'/file-access?business_id=biz').status_code==200
    client=api_client(monkeypatch,None)
    response=client.get(url,headers={'Range':'bytes=0-99'});assert response.status_code==206
    assert len(response.data)==100
    assert 'Уход за волосами.' in client.get(srt).data.decode()
    assert client.get(url.replace('business_id=biz','business_id=otherbiz')).status_code==403
    c.execute("UPDATE users SET is_active=FALSE WHERE id='owner'");db.commit();assert client.get(url).status_code==403


def test_unknown_speech_is_not_automatically_repeated(db,monkeypatch,fake):
    fake.timeout=True;q=confirmed(db,monkeypatch)
    assert video_jobs.process_job(claim(db))['status']=='reconciling'
    assert video_jobs.process_job(claim(db))['status']=='reconciling'
    assert len(fake.calls)==1
    assert get(db,q['id'])['billing_status']=='reserved'


def test_stored_audio_recovers_after_receipt_commit_failure(db,monkeypatch,fake):
    q=confirmed(db,monkeypatch)
    original=video_speech_jobs.receipt;attempts=[]
    def interrupted(content,path):
        attempts.append(path)
        if len(attempts)==1:raise RuntimeError('crash after durable WAV')
        return original(content,path)
    monkeypatch.setattr(video_speech_jobs,'receipt',interrupted)
    assert video_jobs.process_job(claim(db))['status']=='reconciling'
    assert finish(db)['status']=='ready'
    assert len(fake.calls)==1
    assert get(db,q['id'])['billing_status']=='charged'


def test_render_retry_never_resynthesizes(db,monkeypatch,fake):
    q=confirmed(db,monkeypatch);assert video_jobs.process_job(claim(db))['status']=='processing'
    render=video_speech_jobs.render_video
    monkeypatch.setattr(video_speech_jobs,'render_video',lambda *args: (_ for _ in ()).throw(RuntimeError('render unavailable')))
    assert video_jobs.process_job(claim(db))['status']=='reconciling'
    monkeypatch.setattr(video_speech_jobs,'render_video',render)
    monkeypatch.delenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED')
    assert finish(db)['status']=='ready'
    assert len(fake.calls)==1
    assert get(db,q['id'])['billing_status']=='charged'


def test_api_scope_settings_secrets_and_untrusted_webhook(db,monkeypatch):
    client=api_client(monkeypatch,'owner');response=client.get('/api/videos/settings')
    assert response.status_code==200
    assert response.json['speechkit_configured'] is True
    assert 'test-speech-key' not in response.text and 'test-key' not in response.text
    q=make_quote(db);db.commit();client=api_client(monkeypatch,'other')
    assert client.get('/api/videos/'+q['id']+'?business_id=biz').status_code==403
    assert client.get('/api/videos/'+q['id']+'?business_id=otherbiz').status_code==403
    assert client.get('/api/videos/settings').status_code==403
    client=api_client(monkeypatch,None);assert client.get('/api/videos?business_id=biz').status_code==401
    assert client.post('/api/videos/webhook',json={'type':'video.completed','data':{'id':'fake123'}}).status_code==401


def test_signature_and_download_boundaries(tmp_path):
    raw=b'{"type":"video.completed"}';signature=hmac.new(b'secret',b'1000.'+raw,hashlib.sha256).hexdigest()
    assert verify_webhook(raw,'t=1000,v1='+signature,'secret',now=1000)
    assert not verify_webhook(raw,'t=1000,v1='+signature,'secret',now=1301)
    for url in ('http://127.0.0.1/x','https://example.org/x','https://app2.vaideo.org@127.0.0.1/api/v1/files/x'):
        with pytest.raises(VideoProviderError,match='unsafe_download_url'):VaideoAdapter('unused').download_video(url,str(tmp_path/'video'))


def test_concurrent_confirmation_never_overreserves_owner(db,dsn,monkeypatch):
    q1,q2=make_quote(db),make_quote(db);c=db.cursor();c.execute("UPDATE users SET credits_balance=1 WHERE id='owner'");db.commit()
    monkeypatch.setenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED','true')
    def attempt(q):
        connection=connect(dsn)
        try:
            video_generation.confirm(connection.cursor(),'biz','owner',q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})
            connection.commit();return True
        except ValueError:connection.rollback();return False
        finally:connection.close()
    pool=ThreadPoolExecutor(max_workers=2)
    try:assert sorted(pool.map(attempt,[q1,q2]))==[False,True]
    finally:pool.shutdown()
    c.execute("SELECT SUM(reserved_credits) total FROM operatorcreditreservations WHERE status='reserved'");assert c.fetchone()['total']==1


def test_stale_worker_lease_recovered_before_tts(db,monkeypatch,fake):
    confirmed(db,monkeypatch);job=claim(db);c=db.cursor()
    c.execute("UPDATE operator_async_jobs SET heartbeat_at=NOW()-INTERVAL '1 hour',attempt_count=max_attempts WHERE id=%s",(job['id'],))
    from services.operator_async_jobs import recover_stale_operator_async_jobs
    assert recover_stale_operator_async_jobs(c)==1;db.commit()
    assert video_jobs.process_job(job)['status']=='lease_lost';assert not fake.calls
    assert finish(db)['status']=='ready';assert len(fake.calls)==1


def test_two_workers_do_not_pay_for_the_same_phrase(db,monkeypatch,fake):
    confirmed(db,monkeypatch);job=claim(db)
    pool=ThreadPoolExecutor(max_workers=2)
    try:results=list(pool.map(video_jobs.process_job,[job,job]))
    finally:pool.shutdown()
    assert sorted(r['status'] for r in results)==['lease_lost','processing']
    assert len(fake.calls)==1


def test_price_and_photo_change_require_new_quote(db,monkeypatch):
    q=make_quote(db);c=db.cursor();monkeypatch.setenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED','true')
    c.execute('UPDATE video_generation_settings SET version=version+1')
    with pytest.raises(ValueError,match='Условия изменились'):video_generation.confirm(c,'biz','owner',q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})
    q=make_quote(db);c.execute("UPDATE photo_assets SET content_hash='changed'")
    with pytest.raises(ValueError,match='Фото изменились'):video_generation.confirm(c,'biz','owner',q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})


def test_test_mode_and_budget_limits(db,monkeypatch,fake):
    with pytest.raises(PermissionError):make_quote(db,'staff',test_mode=True)
    q=confirmed(db,monkeypatch,test_mode=True);assert q['credits']==0
    assert finish(db)['status']=='ready'
    c=db.cursor();c.execute('SELECT COUNT(*) n FROM credit_ledger');assert c.fetchone()['n']==0
    config=video_settings.settings(c);video_settings.save_settings(c,'owner',{'version':config['version'],'budget_rub':'0'})
    q=make_quote(db)
    with pytest.raises(ValueError,match='бюджет'):video_generation.confirm(c,'biz','owner',q['id'],{'credits':q['credits'],'payload_hash':q['payload_hash']})


def test_manual_resolution_never_charges_late_result(db,monkeypatch,fake):
    fake.timeout=True;q=confirmed(db,monkeypatch);video_jobs.process_job(claim(db))
    client=api_client(monkeypatch,'owner')
    response=client.post('/api/videos/'+q['id']+'/resolve-failure',json={'business_id':'biz','confirm_no_deliverable':True,'reason':'Нет доставляемого результата'})
    assert response.status_code==200
    assert get(db,q['id'])['billing_status']=='released'
    c=db.cursor();c.execute('SELECT COUNT(*) n FROM credit_ledger');assert c.fetchone()['n']==0


def test_unverified_price_vaideo_and_foreign_photos_are_blocked(db):
    for arguments,match in [({'scenes':[{'text':'Стрижка за 10 рублей','photo_asset_id':'photo'}]},'Цена'),
        ({'ai_images':True},'V1'),({'scenes':[{'text':'Привет','photo_asset_id':'other-photo'}]},'фото'),
        ({'duration_sec':15.0},'15, 30 или 60'),({'voice':'unknown'},'голос')]:
        with pytest.raises(ValueError,match=match):make_quote(db,**arguments)
    from services.video_provider import CAPABILITIES
    assert CAPABILITIES['controlled_visuals_for_external_narration'] is False


def test_source_change_after_review_requires_review_again(db,monkeypatch,fake):
    q=confirmed(db,monkeypatch,scenario='post',item_id='post');assert finish(db)['status']=='ready'
    row=get(db,q['id']);client=api_client(monkeypatch,'owner')
    review={'business_id':'biz','file_version':row['storage_json']['content_hash'],'decision':'approved'}
    assert client.post('/api/videos/'+q['id']+'/review',json=review).status_code==200
    c=db.cursor();c.execute("UPDATE contentplanitems SET draft_text='Другой текст',updated_at=NOW() WHERE id='post' RETURNING updated_at")
    version=str(c.fetchone()['updated_at']);db.commit()
    response=client.post('/api/videos/'+q['id']+'/attach',json={'business_id':'biz','item_id':'post','item_version':version})
    assert response.status_code==400 and 'заново' in response.json['error']
    assert client.post('/api/videos/'+q['id']+'/review',json=review).status_code==200
    assert client.post('/api/videos/'+q['id']+'/attach',json={'business_id':'biz','item_id':'post','item_version':version}).status_code==200
