#!/usr/bin/env python3
"""Loopback-only studio using production components/API with isolated synthetic tenants.

This is not the full LocalOS application server. No production env or workers.
"""
import argparse
import importlib.util
import json
import logging
import os
from pathlib import Path
import secrets
import sys

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import pollo_oauth_local_pilot
ORIGIN=pollo_oauth_local_pilot.ORIGIN
DATABASE=pollo_oauth_local_pilot.DATABASE
ACTORS={'admin':('pollo-pilot-owner','studio-raschyoska','Администратор LocalOS'),
        'salon':('studio-salon-owner','studio-raschyoska','Клиент · Весёлая расчёска'),
        'shop':('studio-shop-owner','studio-shop','Клиент · Тестовый магазин')}


def configure():
    config=pollo_oauth_local_pilot.private_config()
    pollo_oauth_local_pilot.configure_environment(config)
    os.environ['POLLO_STUDIO_ENABLED']='true'
    os.environ['POLLO_PAID_REQUESTS_ENABLED']='false'
    os.environ['POLLO_EXECUTION_ENABLED']='false'
    os.environ['MEDIA_STORAGE_BACKEND']='local'
    os.environ['MEDIA_UPLOAD_DIR']=str(Path.home()/'.local/share/localos-pollo-pilot/media')
    os.environ.pop('MEDIA_DELIVERY_BASE_URL',None)
    os.environ['POLLO_MCP_ENABLED']='true'
    if 'studio_sessions' not in config:
        config['studio_sessions']={key:secrets.token_hex(32) for key in ACTORS}
        pollo_oauth_local_pilot.PRIVATE.write_text(json.dumps(config))
        pollo_oauth_local_pilot.PRIVATE.chmod(0o600)
    return config


def initialize(config):
    import psycopg2
    from psycopg2.extras import RealDictCursor
    pollo_oauth_local_pilot.initialize_database(config)
    conn=psycopg2.connect(DATABASE,cursor_factory=RealDictCursor); c=conn.cursor()
    c.execute('''ALTER TABLE users ADD COLUMN IF NOT EXISTS credits_balance INTEGER NOT NULL DEFAULT 0;
        CREATE TABLE IF NOT EXISTS contentplanitems(id TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS operatorcreditreservations(id TEXT PRIMARY KEY,user_id TEXT,
        business_id TEXT,status TEXT,reserved_credits INTEGER DEFAULT 0,charged_credits INTEGER DEFAULT 0,released_credits INTEGER DEFAULT 0);
        CREATE TABLE IF NOT EXISTS photo_assets(id TEXT PRIMARY KEY,business_id TEXT REFERENCES businesses(id),
        source TEXT,original_url TEXT,storage_key TEXT,versions_json JSONB,metadata_json JSONB,
        content_hash TEXT,analysis_status TEXT,created_by TEXT REFERENCES users(id),created_at TIMESTAMPTZ,updated_at TIMESTAMPTZ);''')
    for filename in ['20261211_video_generation.py','20261211_pollo_studio.py']:
        spec=importlib.util.spec_from_file_location('studio_local_migration',ROOT/'alembic_migrations/versions'/filename)
        module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
        from types import SimpleNamespace
        module.op=SimpleNamespace(execute=c.execute); module.upgrade()
    for key,(uid,business,label) in ACTORS.items():
        c.execute('''INSERT INTO users(id,email,name,is_active,is_superadmin,credits_balance)
            VALUES (%s,%s,%s,TRUE,%s,%s) ON CONFLICT(id) DO UPDATE SET is_superadmin=EXCLUDED.is_superadmin''',
            (uid,uid+'@example.invalid',label,key=='admin',1000 if key!='shop' else 300))
        owner='studio-salon-owner' if business=='studio-raschyoska' else 'studio-shop-owner'
        if key!='admin':
            c.execute('''INSERT INTO businesses(id,owner_id,network_id,is_active) VALUES (%s,%s,NULL,TRUE) ON CONFLICT(id) DO NOTHING''',(business,owner))
        c.execute('''INSERT INTO usersessions VALUES (%s,%s,%s,NOW()+INTERVAL '12 hours','standard',NULL,'local-studio-fixture')
            ON CONFLICT(id) DO UPDATE SET token=EXCLUDED.token,expires_at=EXCLUDED.expires_at''',('studio-'+key,uid,config['studio_sessions'][key]))
    # Transfer the user's existing LOCAL grant, never a chat or production token.
    # Clear the original so two refresh paths cannot rotate the same grant.
    c.execute("SELECT status FROM pollo_platform_connection WHERE id='shared'")
    if c.fetchone()['status']=='disconnected':
        c.execute("SELECT credentials_encrypted FROM business_pollo_connections WHERE business_id=%s AND status='connected' FOR UPDATE",(pollo_oauth_local_pilot.BUSINESS,))
        old=c.fetchone()
        if old and old['credentials_encrypted']:
            c.execute("UPDATE pollo_platform_connection SET status='connected',connected_by='pollo-pilot-owner',credentials_encrypted=%s,version=version+1 WHERE id='shared'",(old['credentials_encrypted'],))
            c.execute("UPDATE business_pollo_connections SET status='disconnected',credentials_encrypted=NULL,version=version+1 WHERE business_id=%s",(pollo_oauth_local_pilot.BUSINESS,))
    for business,monthly in [('studio-raschyoska',1000),('studio-shop',200)]:
        c.execute('''INSERT INTO video_client_limits(business_id,enabled,monthly_credits,parallel_limit,draft_limit,updated_by)
            VALUES (%s,TRUE,%s,1,100,'pollo-pilot-owner') ON CONFLICT DO NOTHING''',(business,monthly))
    # Explicit synthetic coefficients for checking ×10, not a commercial quote.
    c.execute("""UPDATE pollo_platform_connection SET pricing_json=%s::jsonb,pricing_version=1
        WHERE id='shared' AND pricing_version=0""",(json.dumps({'provider_credit_rub':'1','local_credit_rub':'5','extra_rub':'0',
        'source':'ЛОКАЛЬНЫЙ ТЕСТ: учебные коэффициенты 1 ₽ / 5 ₽; не коммерческий тариф',
        'valid_until':'2026-12-31T23:59:59+03:00'}),))
    conn.commit()
    frames=ROOT/'outputs/raschyoska-young-stylist-video-20261210/individual-frames-v1'
    from services.media_intelligence import create_uploaded_photo_asset
    ids={}
    for path in sorted(frames.glob('*.png')):
        c.execute("SELECT id FROM photo_assets WHERE business_id='studio-raschyoska' AND metadata_json->'upload'->>'original_name'=%s",(path.name,))
        exists=c.fetchone()
        if exists: ids[path.stem]=exists['id']; continue
        photo=create_uploaded_photo_asset(c,business_id='studio-raschyoska',user_id='studio-salon-owner',content=path.read_bytes(),original_name=path.name,mime_type='image/png',metadata={'consent':'owner_supplied_local_storyboard'})
        ids[path.stem]=photo['id']
    conn.commit()
    c.execute("SELECT id FROM video_generations WHERE business_id='studio-raschyoska' AND payload_json->>'pipeline'='pollo-studio-v1' LIMIT 1")
    if not c.fetchone() and ids:
        from services import pollo_studio
        board=json.loads((ROOT/'outputs/raschyoska-young-stylist-video-20261210/cartoon-v2/deliverables/storyboard.json').read_text())
        scenes=[{'text':'\n'.join(v['speaker']+': '+v['text'] for v in f['speech']), 'prompt':f['action'],
                 'photo_asset_id':ids[f['id']],'duration':min(60,max(1,round(f['seconds'])))} for f in board['frames'] if f['id'] in ids]
        draft={'title':'Весёлая расчёска · Юный стилист','preset':'story',
               'brief':'Мультфильм по утверждённой раскадровке. Сохранены 50 исходных кадров и реплики; генерация не запускалась.',
               'format':'16:9','duration':round(board['total_estimated_seconds']),'model':{},'scenes':scenes,'subtitles':True}
        pollo_studio.save(c,'studio-raschyoska','studio-salon-owner',{'draft':draft})
        conn.commit()
    conn.close()


def create_app(config):
    from flask import Flask, jsonify, request, session, send_from_directory
    from api.pollo_studio_api import pollo_studio_bp
    from api.pollo_connection_api import pollo_connection_bp
    app=Flask('localos_pollo_studio_local')
    app.secret_key=config['encryption_key']
    app.config.update(SESSION_COOKIE_NAME='localos_studio_pilot',SESSION_COOKIE_HTTPONLY=True,SESSION_COOKIE_SAMESITE='Lax',MAX_CONTENT_LENGTH=11*1024*1024)
    logging.getLogger('werkzeug').disabled=True
    app.register_blueprint(pollo_studio_bp); app.register_blueprint(pollo_connection_bp)

    @app.before_request
    def isolated():
        if request.host!='127.0.0.1:8766' or request.remote_addr!='127.0.0.1':
            return jsonify({'error':'loopback_only'}),403
        if request.method not in {'GET','HEAD','OPTIONS'} and request.headers.get('Origin')!=ORIGIN:
            return jsonify({'error':'invalid_local_origin'}),403
        key=session.get('actor','salon')
        if key not in ACTORS:
            return jsonify({'error':'invalid_local_actor'}),403
        request.environ['HTTP_AUTHORIZATION']='Bearer '+config['studio_sessions'][key]

    @app.after_request
    def private(response):
        response.headers['Cache-Control']='private, no-store'; response.headers['Referrer-Policy']='no-referrer'
        return response

    @app.get('/local/context')
    def context():
        key=session.get('actor','salon')
        return jsonify({'actor':key,'business_id':ACTORS[key][1],'label':ACTORS[key][2],
            'local':True,'production':False,'paid_operations_enabled':False})

    @app.post('/local/actor')
    def change_actor():
        key=(request.get_json(silent=True) or {}).get('actor')
        if key not in ACTORS:
            return jsonify({'error':'invalid_actor'}),400
        session['actor']=key
        return jsonify({'ok':True})

    @app.get('/assets/<path:path>')
    def assets(path):
        return send_from_directory(ROOT/'work/pollo-studio/dist/assets',path)

    @app.get('/')
    @app.get('/dashboard/content')
    def home():
        return send_from_directory(ROOT/'work/pollo-studio/dist','studio-local.html')
    return app


def main():
    parser=argparse.ArgumentParser(); parser.add_argument('operation',choices=['init','serve','catalog','serve-executor']); args=parser.parse_args()
    config=configure()
    if args.operation=='init':
        initialize(config); print('Isolated studio initialized; no paid requests')
    elif args.operation=='catalog':
        from database_manager import DatabaseManager
        from services import pollo_platform
        db=DatabaseManager()
        try: print(json.dumps(pollo_platform.refresh_catalog(db.conn.cursor(),'pollo-pilot-owner',db.conn.commit),ensure_ascii=False))
        finally: db.close()
    else:
        if args.operation=='serve-executor':
            initialize(config)
            from pollo_executor_local_setup import setup
            setup(config)
            import threading
            import time
            def worker():
                from database_manager import DatabaseManager
                from services.operator_async_jobs import claim_next_operator_async_job, recover_stale_operator_async_jobs
                from services import pollo_execution
                while True:
                    db=DatabaseManager()
                    try:
                        recover_stale_operator_async_jobs(db.conn.cursor())
                        job=claim_next_operator_async_job(db.conn.cursor(),background=True,background_only=True)
                        db.conn.commit()
                    finally:db.close()
                    if job:pollo_execution.process_job(job)
                    else:time.sleep(0.25)
            threading.Thread(target=worker,daemon=True).start()
        create_app(config).run(host='127.0.0.1',port=8766,debug=False,use_reloader=False,threaded=True)


if __name__=='__main__': main()
