import importlib.util
from pathlib import Path

import pytest


@pytest.fixture
def browser():
    path = Path(__file__).resolve().parents[1] / 'scripts/pollo_oauth_local_pilot.py'
    spec = importlib.util.spec_from_file_location('local_pollo_stand_test', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    app = module.create_app({'ui_csrf':'test-csrf', 'local_session_token':'private-local-session'})
    return app.test_client()


def test_pilot_page_does_not_disclose_local_bearer(browser):
    result = browser.get('/pilot', base_url='http://127.0.0.1:8766')
    assert result.status_code == 200
    assert 'private-local-session' not in result.text
    assert 'Подключить Pollo' in result.text
    assert result.headers['Cache-Control'] == 'private, no-store'


@pytest.mark.parametrize('host,remote', [('localhost:8766','127.0.0.1'),
    ('foreign.invalid','127.0.0.1'),('127.0.0.1:8766','192.0.2.1')])
def test_pilot_loopback_and_host_guard(browser, host, remote):
    assert browser.get('/pilot', base_url='http://' + host,
                       environ_overrides={'REMOTE_ADDR':remote}).status_code == 403


@pytest.mark.parametrize('headers', [{}, {'Origin':'https://foreign.invalid','X-Pilot-CSRF':'test-csrf'},
    {'Origin':'http://127.0.0.1:8766','X-Pilot-CSRF':'wrong'}])
def test_local_start_rejects_cross_origin_requests(browser, headers):
    assert browser.post('/pilot/start',base_url='http://127.0.0.1:8766',headers=headers).status_code == 403


def test_local_ui_has_no_generation_or_export_dispatch(browser):
    result = browser.post('/pilot/generate_video',base_url='http://127.0.0.1:8766',
        headers={'Origin':'http://127.0.0.1:8766','X-Pilot-CSRF':'test-csrf'})
    assert result.status_code == 404
