import hashlib
import hmac
from pathlib import Path
from unittest.mock import Mock

from flask import Blueprint, Flask, jsonify
import pytest

from api import yandex_browser_admin as gateway
from services.browser_engine import admin_server as server


def test_browser_allows_only_yandex_https():
    for url in ['https://business.yandex.ru/organizations/', 'https://passport.yandex.ru/auth', 'https://avatars.mds.yandex.net/x']:
        assert server.allowed_url(url)
    for url in ['http://business.yandex.ru', 'https://yandex.ru.evil.test', 'file:///etc/passwd', 'http://127.0.0.1', 'https://user:pass@yandex.ru', 'https://yandex.ru:8096']:
        assert not server.allowed_url(url)


def test_room_owner_expiry_and_input_validation(tmp_path):
    room = server.BrowserRoom()
    room.directory = tmp_path / 'profile'
    room.record = tmp_path / 'connection.json'
    context = Mock()
    room.context = context
    room.owner = 'admin-a'; room.session = 'lease'; room.expires = server.time.time() + 60
    with pytest.raises(PermissionError): room.require('admin-b', 'lease')
    with pytest.raises(PermissionError): room.require('admin-a', 'different')
    assert room.status('admin-b')['session_id'] is None
    room.require('admin-a', 'lease')
    room.page = Mock()
    for data in [{'kind':'click','x':float('nan'),'y':0}, {'kind':'key','key':'Control+L'}, {'kind':'text','text':'x'*2049}]:
        with pytest.raises(ValueError): room.action(data)
    room.expires = 0
    room.expire()
    context.close.assert_called_once()
    assert room.owner is None and room.status('admin-a')['busy'] is False


def test_finish_does_not_claim_organization_access(tmp_path):
    room = server.BrowserRoom(); room.record = tmp_path / 'connection.json'
    room.context = Mock(); room.page = Mock(); room.page.url = server.HOME
    room.context.cookies.return_value = []
    with pytest.raises(ValueError): room.finish()
    assert not room.record.exists()
    room.context.cookies.return_value = [{'name':'Session_id','value':'synthetic'}]
    room.page.locator.return_value.inner_text.return_value = 'Мои организации'
    result = room.finish()
    assert result['status'] == 'session_saved'
    assert room.record.stat().st_mode & 0o777 == 0o600
    assert 'organization' not in result


def gateway_app(monkeypatch, permitted=True):
    monkeypatch.setattr(gateway, 'DatabaseManager', Mock())
    monkeypatch.setenv('EXTERNAL_AUTH_SECRET_KEY', 'test-key')
    app = Flask(__name__); bp = Blueprint('test', __name__)
    def require_admin(db):
        return ({'user_id':'real-admin'}, None) if permitted else (None,(jsonify(error='forbidden'),403))
    gateway.register_yandex_browser_routes(bp, require_admin); app.register_blueprint(bp)
    return app.test_client()


def test_gateway_denies_nonadmin_without_upstream(monkeypatch):
    upstream = Mock(); monkeypatch.setattr(gateway.requests, 'post', upstream)
    response = gateway_app(monkeypatch, False).post('/api/superadmin/yandex-browser/start', json={})
    assert response.status_code == 403
    upstream.assert_not_called()


def test_gateway_pins_owner_and_never_exposes_control_key(monkeypatch):
    upstream = Mock(return_value=Mock(headers={'Content-Type':'application/json'},status_code=200,json=lambda:{'status':'not_connected'}))
    monkeypatch.setattr(gateway.requests,'post',upstream)
    client = gateway_app(monkeypatch)
    response = client.post('/api/superadmin/yandex-browser/status',json={'user_id':'spoofed','url':'http://127.0.0.1'})
    assert response.status_code == 200 and response.headers['Cache-Control'] == 'no-store'
    assert upstream.call_args.kwargs['json'] == {'user_id':'real-admin'}
    token = hmac.new(b'test-key',b'localos-yandex-browser-control-v1',hashlib.sha256).hexdigest()
    assert token.encode() not in response.data
    upstream.reset_mock()
    assert client.post('/api/superadmin/yandex-browser/unknown',json={}).status_code == 404
    upstream.assert_not_called()


def test_private_service_rejects_unauthenticated_frames(monkeypatch):
    monkeypatch.setenv('LOCALOS_BROWSER_CONTROL_TOKEN','private-token')
    response=server.app.test_client().post('/control/frame',json={'user_id':'someone'})
    assert response.status_code == 401


def test_existing_client_coordinates_match_narrow_login_view():
    room = server.BrowserRoom(); room.page = Mock()
    room.action({'kind': 'click', 'x': 550, 'y': 200})
    room.page.mouse.click.assert_called_once_with(300, 200)


def test_remote_login_declines_passkeys_without_creating_credentials():
    import os
    from playwright.sync_api import sync_playwright
    binary = os.getenv('LOCALOS_TEST_CHROMIUM_BINARY')
    if not binary:
        pytest.skip('requires sandboxed Chromium')
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=binary, chromium_sandbox=True)
        context = browser.new_context()
        context.add_init_script(server.REMOTE_LOGIN_COMPATIBILITY)
        context.route('**/*', lambda route: route.fulfill(content_type='text/html', body='<h1>Synthetic sign-in fixture</h1>'))
        page = context.new_page(); page.goto('https://passport.yandex.ru/auth')
        assert page.evaluate('PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()') is False
        for method in ['get', 'create']:
            result = page.evaluate('''async method => {
                try { await navigator.credentials[method]({publicKey: {}}); return 'unexpected-success'; }
                catch (error) { return error.name; }
            }''', method)
            assert result == 'NotAllowedError'
        page.goto('https://business.yandex.ru/')
        assert page.evaluate("navigator.credentials.get.toString().includes('[native code]')")
        browser.close()
