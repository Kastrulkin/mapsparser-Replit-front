#!/usr/bin/env python3
"""Loopback-only Pollo OAuth stand using real LocalOS API/auth and isolated PG.

No production configuration is read. Registration is performed separately; private
client/key/session data must live outside the repository, mode 0600.
"""
import argparse
import hmac
import importlib.util
import json
import logging
import os
from pathlib import Path
import sys
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = Path.home() / '.local/share/localos-pollo-pilot/client.json'
ORIGIN = 'http://127.0.0.1:8766'
DATABASE = 'postgresql://127.0.0.1:55440/localos_pollo_pilot'
BUSINESS = 'pollo-local-pilot'
OWNER = 'pollo-pilot-owner'


def private_config():
    if PRIVATE.stat().st_mode & 0o077:
        raise RuntimeError('Private OAuth configuration must have mode 0600')
    config = json.loads(PRIVATE.read_text())
    if (config['redirect_uri'] != ORIGIN + '/api/videos/pollo/oauth/callback'
            or config['registration'].get('token_endpoint_auth_method') != 'none'):
        raise RuntimeError('Unexpected OAuth registration; inspect before running')
    return config


def initialize_database(config):
    import psycopg2
    conn = psycopg2.connect('postgresql://127.0.0.1:55440/postgres')
    conn.autocommit = True
    c = conn.cursor()
    c.execute("SELECT 1 FROM pg_database WHERE datname='localos_pollo_pilot'")
    if not c.fetchone():
        c.execute('CREATE DATABASE localos_pollo_pilot')
    conn.close()
    conn = psycopg2.connect(DATABASE)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,email TEXT,name TEXT,phone TEXT,is_active BOOLEAN,is_superadmin BOOLEAN);
        CREATE TABLE IF NOT EXISTS usersessions (id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),
        token TEXT UNIQUE,expires_at TIMESTAMPTZ,session_kind TEXT,scope_business_id TEXT,user_agent TEXT);
        CREATE TABLE IF NOT EXISTS businesses (
        id TEXT PRIMARY KEY,owner_id TEXT,network_id TEXT,is_active BOOLEAN);
        CREATE TABLE IF NOT EXISTS business_members(business_id TEXT,user_id TEXT,status TEXT,role TEXT);
        CREATE TABLE IF NOT EXISTS networks(id TEXT PRIMARY KEY,owner_id TEXT);
        CREATE TABLE IF NOT EXISTS network_members(network_id TEXT,user_id TEXT,status TEXT,role TEXT);''')
    c.execute('''INSERT INTO users(id,email,name,phone,is_active,is_superadmin) VALUES (%s,'local-pilot@example.invalid','Local pilot',NULL,TRUE,FALSE)
        ON CONFLICT(id) DO NOTHING''', (OWNER,))
    c.execute('INSERT INTO businesses(id,owner_id,network_id,is_active) VALUES (%s,%s,NULL,TRUE) ON CONFLICT(id) DO NOTHING', (BUSINESS, OWNER))
    c.execute('''INSERT INTO usersessions VALUES ('pollo-local-session',%s,%s,NOW()+INTERVAL '4 hours',
        'standard',NULL,'localos-pollo-local-pilot') ON CONFLICT(id) DO UPDATE
        SET token=EXCLUDED.token,expires_at=EXCLUDED.expires_at''', (OWNER, config['local_session_token']))
    spec = importlib.util.spec_from_file_location('pollo_local_migration', ROOT / 'alembic_migrations/versions/20261211_pollo_mcp.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.op = SimpleNamespace(execute=c.execute)
    module.upgrade()
    conn.commit(); conn.close()


def configure_environment(config):
    os.environ['DATABASE_URL'] = DATABASE
    os.environ['POLLO_MCP_ENABLED'] = 'true'
    os.environ['POLLO_OAUTH_CLIENT_ID'] = config['client_id']
    os.environ['POLLO_OAUTH_REDIRECT_URI'] = config['redirect_uri']
    os.environ['POLLO_MCP_ENDPOINT'] = config['endpoint']
    os.environ['EXTERNAL_AUTH_SECRET_KEY'] = config['encryption_key']
    os.environ['VIDEO_GENERATION_PAID_REQUESTS_ENABLED'] = 'false'
    sys.path.insert(0, str(ROOT / 'src'))


HTML = '''<!doctype html><html lang="ru"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>LocalOS — локальная проверка Pollo</title>
<style>body{font:18px system-ui;max-width:760px;margin:48px auto;padding:0 20px;line-height:1.5}
button{font:inherit;padding:12px 18px;cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style>
<h1>Подключение Pollo к локальному LocalOS</h1>
<p>Тестовый бизнес на этом Mac. Production не используется.</p>
<p>Проверяем OAuth, обновление доступа, список инструментов и баланс.
Генерация, монтаж, загрузки и экспорт запрещены адаптером.</p>
<button id="connect">Подключить Pollo</button>
<button id="check">Проверить подключение</button>
<p role="status" id="message">Подключение ещё не проверено.</p><pre id="result"></pre>
<script>
const csrf={{ csrf|tojson }};
async function call(operation){
 document.querySelectorAll('button').forEach(b=>b.disabled=true);
 document.getElementById('message').textContent='Проверяю…';
 try {
  const r=await fetch('/pilot/'+operation,{method:'POST',headers:{'Content-Type':'application/json','X-Pilot-CSRF':csrf},body:'{}'});
  const data=await r.json();
  if(operation==='start'&&r.ok){location.assign(data.authorization_url);return}
  document.getElementById('result').textContent=JSON.stringify(data,null,2);
  document.getElementById('message').textContent=r.ok?'Проверка завершена.':'Требуется внимание.';
 }catch(e){document.getElementById('message').textContent='Не удалось связаться с локальным стендом.'}
 finally{document.querySelectorAll('button').forEach(b=>b.disabled=false)}
}
document.getElementById('connect').onclick=()=>call('start');
document.getElementById('check').onclick=()=>call('preflight');
</script></html>'''


def create_app(config):
    from flask import Flask, jsonify, render_template_string, request, redirect
    import requests
    from api.pollo_connection_api import pollo_connection_bp
    app = Flask('localos_pollo_local_pilot')
    app.register_blueprint(pollo_connection_bp)
    # Callback query contains a one-use code: never log request URLs.
    logging.getLogger('werkzeug').disabled = True

    @app.before_request
    def loopback_guard():
        if request.host != '127.0.0.1:8766' or request.remote_addr != '127.0.0.1':
            return jsonify({'error':'loopback_only'}), 403

    @app.after_request
    def private_response(response):
        if request.path == '/api/videos/pollo/oauth/callback' and response.status_code == 200:
            destination = redirect('/pilot?connected=1')
            for cookie in response.headers.getlist('Set-Cookie'):
                destination.headers.add('Set-Cookie', cookie)
            response = destination
        response.headers['Cache-Control'] = 'private, no-store'
        response.headers['Referrer-Policy'] = 'no-referrer'
        return response

    @app.get('/pilot')
    def home():
        return render_template_string(HTML, csrf=config['ui_csrf'])

    @app.get('/pilot/health')
    def health():
        return jsonify({'local':True,'paid_operations_enabled':False,'production':False})

    @app.post('/pilot/<operation>')
    def bridge(operation):
        if (request.headers.get('Origin') != ORIGIN
                or not hmac.compare_digest(request.headers.get('X-Pilot-CSRF',''), config['ui_csrf'])):
            return jsonify({'error':'invalid_local_origin'}), 403
        path = {'start':'/oauth/start','preflight':'/preflight'}.get(operation)
        if path is None:
            return jsonify({'error':'operation_not_allowed'}), 404
        result = requests.post(ORIGIN + '/api/videos/pollo' + path,
            headers={'Authorization':'Bearer ' + config['local_session_token']},
            json={'business_id':BUSINESS}, timeout=(3,120), allow_redirects=False)
        response = jsonify(result.json()); response.status_code = result.status_code
        for cookie in result.raw.headers.getlist('Set-Cookie'):
            response.headers.add('Set-Cookie', cookie)
        return response
    return app


def inspect_connection(config, force_refresh=False):
    import requests
    if force_refresh:
        import psycopg2
        from auth_encryption import decrypt_auth_data, encrypt_auth_data
        conn = psycopg2.connect(DATABASE); c = conn.cursor()
        c.execute('SELECT credentials_encrypted FROM business_pollo_connections WHERE business_id=%s', (BUSINESS,))
        row = c.fetchone()
        if not row or not row[0]:
            raise RuntimeError('Complete browser authorization first')
        tokens = json.loads(decrypt_auth_data(row[0]))
        tokens['expires_at'] = 0
        c.execute('UPDATE business_pollo_connections SET credentials_encrypted=%s WHERE business_id=%s',
                  (encrypt_auth_data(json.dumps(tokens)), BUSINESS))
        conn.commit(); conn.close()
    result = requests.post(ORIGIN + '/api/videos/pollo/preflight',
        headers={'Authorization':'Bearer ' + config['local_session_token']},
        json={'business_id':BUSINESS}, timeout=(3,120), allow_redirects=False)
    output = {'http_status':result.status_code,'response':result.json(),'forced_local_expiry':force_refresh}
    print(json.dumps(output,ensure_ascii=False,indent=2))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('operation', choices=['serve','check','refresh-check'])
    args = parser.parse_args()
    config = private_config()
    configure_environment(config)
    if args.operation == 'serve':
        initialize_database(config)
        print('Local-only OAuth stand: ' + ORIGIN + '/pilot', flush=True)
        create_app(config).run(host='127.0.0.1',port=8766,debug=False,use_reloader=False,threaded=True)
    else:
        inspect_connection(config, force_refresh=args.operation == 'refresh-check')


if __name__ == '__main__':
    main()
