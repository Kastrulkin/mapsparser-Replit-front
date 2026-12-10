import ast
import json
import multiprocessing
import re
import sqlite3
import sys
import tempfile
import time
import traceback
import types
from datetime import datetime, timezone
from pathlib import Path

from core import card_automation


def native_parser_namespace(monkeypatch, implementation):
    source = (Path(__file__).parents[1] / 'src/worker.py').read_text()
    names = {'_parse_yandex_card_subprocess_entry', '_parse_yandex_card_with_playwright_fallback', '_normalize_yandex_org_url'}
    nodes = [node for node in ast.parse(source).body if isinstance(node, ast.FunctionDef) and node.name in names]
    module = types.ModuleType('parser_config')
    module.parse_yandex_card = implementation
    monkeypatch.setitem(sys.modules, 'parser_config', module)
    namespace = {
        'multiprocessing': multiprocessing, 'tempfile': tempfile, 'json': json, 're': re,
        'traceback': traceback, 'parse_yandex_card': implementation,
        '_env_bool': lambda *_: False,
        '_is_playwright_sync_in_async_error': lambda *_: True,
        'redact_sensitive_text': lambda value, limit: str(value)[:limit],
    }
    exec(compile('from __future__ import annotations\n' + '\n'.join(ast.unparse(n) for n in nodes), 'native-ipc', 'exec'), namespace)
    return namespace


def test_large_native_review_result_does_not_deadlock_before_queue_drain(monkeypatch):
    payload = {'reviews': [{'text': str(index) + ' synthetic review ' * 1000} for index in range(400)]}
    namespace = native_parser_namespace(monkeypatch, lambda *_args, **_kwargs: payload)
    result = namespace['_parse_yandex_card_with_playwright_fallback'](
        'https://example.invalid', keep_open_on_captcha=False, force_subprocess=True, timeout_sec=1)
    assert result.get('reviews') == payload['reviews']


def test_hung_native_parser_still_respects_timeout(monkeypatch):
    def hung(*_args, **_kwargs):
        time.sleep(5)
    namespace = native_parser_namespace(monkeypatch, hung)
    started = time.monotonic()
    result = namespace['_parse_yandex_card_with_playwright_fallback'](
        'https://example.invalid', keep_open_on_captcha=False, force_subprocess=True, timeout_sec=0.1)
    assert result['error'] == 'parser_subprocess_timeout'
    assert time.monotonic() - started < 2


def test_future_rows_do_not_starve_a_due_client_beyond_batch_limit(monkeypatch):
    db = sqlite3.connect(':memory:')
    db.row_factory = sqlite3.Row
    db.execute('''CREATE TABLE businesscardautomationsettings (
        business_id TEXT, updated_at TEXT, news_enabled BOOLEAN,
        news_next_run_at TEXT, review_sync_enabled BOOLEAN, review_sync_next_run_at TEXT,
        review_reply_enabled BOOLEAN, review_reply_next_run_at TEXT, review_reply_trigger TEXT)''')
    for index in range(25):
        db.execute('INSERT INTO businesscardautomationsettings VALUES (?,?,?,?,?,?,?,?,?)',
                   (str(index), str(index), False, None, True, '2026-12-14 05:30:00+00:00', False, None, 'schedule'))
    db.execute('INSERT INTO businesscardautomationsettings VALUES (?,?,?,?,?,?,?,?,?)',
               ('due-client', 'z', False, None, True, '2026-12-09 05:30:00+00:00', False, None, 'schedule'))
    class Cursor:
        def execute(self, sql, params):
            self.value = db.execute(sql.replace('%s', '?'), params)
        def fetchall(self):
            return [dict(row) for row in self.value.fetchall()]
    class Connection:
        def cursor(self):
            return Cursor()
    monkeypatch.setattr(card_automation, 'ensure_card_automation_tables', lambda *_: None)
    monkeypatch.setattr(card_automation, '_now', lambda: datetime(2026, 12, 10))
    called = []
    def action(_conn, **kwargs):
        called.append(kwargs['business_id'])
        return {'status': 'queued'}
    monkeypatch.setattr(card_automation, 'run_card_automation_action', action)
    result = card_automation.run_due_card_automation(Connection(), batch_size=1)
    assert called == ['due-client']
    assert result['errors'] == 0
    db.close()


def test_enqueued_sync_is_not_reported_as_successful_collection(monkeypatch):
    class Connection:
        def commit(self):
            pass
    monkeypatch.setattr(card_automation, 'ensure_card_automation_tables', lambda *_: None)
    monkeypatch.setattr(card_automation, '_ensure_settings_row', lambda *_: None)
    monkeypatch.setattr(card_automation, '_load_settings_row', lambda *_: {'review_sync_interval_hours': 24})
    monkeypatch.setattr(card_automation, '_enqueue_review_sync', lambda *_: {'task_id': 'queue-1', 'existing': False})
    events = []
    monkeypatch.setattr(card_automation, '_record_event', lambda _conn, **kwargs: events.append(kwargs))
    monkeypatch.setattr(card_automation, '_update_action_runtime', lambda *_args, **_kwargs: None)
    result = card_automation.run_card_automation_action(Connection(), business_id='client', action_type=card_automation.ACTION_REVIEW_SYNC)
    assert result['status'] == events[0]['status'] == 'queued'


def test_yandex_profile_link_is_normalized_for_riderra(monkeypatch):
    namespace = native_parser_namespace(monkeypatch, lambda *_: {})
    assert namespace['_normalize_yandex_org_url']('https://yandex.ru/profile/243875812972') == 'https://yandex.ru/maps/org/243875812972/'
    assert namespace['_normalize_yandex_org_url']('https://example.invalid/profile/123') == 'https://example.invalid/profile/123'


def test_completion_and_failure_record_actual_collection_outcomes(monkeypatch):
    class Connection:
        def __init__(self):
            self.updates = []
            self.commits = 0
        def cursor(self):
            return self
        def execute(self, query, params):
            self.updates.append((query, params))
        def commit(self):
            self.commits += 1
    settings = {'review_sync_enabled': True, 'review_reply_enabled': False}
    monkeypatch.setattr(card_automation, 'ensure_card_automation_tables', lambda *_: None)
    monkeypatch.setattr(card_automation, '_load_settings_row', lambda *_: settings)
    events = []
    monkeypatch.setattr(card_automation, '_record_event', lambda _conn, **kwargs: events.append(kwargs))
    conn = Connection()
    card_automation.handle_review_sync_completion(conn, 'client')
    card_automation.handle_review_sync_failure(conn, 'client', 'safe_timeout_reason')
    assert [event['status'] for event in events] == ['success', 'error']
    assert conn.commits == 2
    assert "'success'" in conn.updates[0][0] and "'error'" in conn.updates[1][0]
    assert all(update[1] == ('client',) for update in conn.updates)
    settings['review_sync_enabled'] = False
    card_automation.handle_review_sync_failure(conn, 'disabled', 'timeout')
    assert len(events) == 2


def test_connected_google_account_uses_existing_google_sync_queue(monkeypatch):
    captured = {}
    module = types.ModuleType('api.admin_prospecting')
    def enqueue(*args, **kwargs):
        captured.update(kwargs)
        captured['url'] = args[2]
        return {'id': 'google-job', 'task_type': kwargs['task_type'], 'source': 'google_business'}
    module._enqueue_parse_task_for_business = enqueue
    monkeypatch.setitem(sys.modules, 'api.admin_prospecting', module)
    monkeypatch.setattr(card_automation, '_business_context', lambda *_: {'owner_id': 'owner'})
    monkeypatch.setattr(card_automation, '_connected_google_review_account', lambda *_: {'id': 'bound-account', 'external_id': 'accounts/123/locations/456'})
    monkeypatch.setattr(card_automation, '_map_link_for_business', lambda *_: 'https://yandex.ru/profile/123')
    monkeypatch.setattr(card_automation, '_review_sync_google_fallback_needed', lambda *_: True)
    result = card_automation._enqueue_review_sync(object(), 'client')
    assert captured == {'task_type': 'sync_google_business', 'url': 'https://business.google.com/locations/456'}
    assert result['source'] == 'google_business'


def test_google_queue_scopes_account_and_reports_actual_success_or_failure(monkeypatch):
    source = (Path(__file__).parents[1] / 'src/worker.py').read_text()
    node = next(n for n in ast.parse(source).body if isinstance(n, ast.FunctionDef) and n.name == '_process_sync_google_business_task')
    calls = []
    class Connection:
        def cursor(self):
            return self
        def execute(self, query, params):
            calls.append(('queue_update', params))
        def commit(self):
            calls.append(('commit',))
        def close(self):
            pass
    outcome = [True]
    class ReadSync:
        def sync_account(self, account_id):
            calls.append(('read_sync', account_id))
            return outcome[0]
    module = types.ModuleType('google_business_sync_worker')
    module.GoogleBusinessSyncWorker = ReadSync
    monkeypatch.setitem(sys.modules, 'google_business_sync_worker', module)
    def account(_conn, business_id):
        assert business_id == 'client'
        return {'id': 'bound-account'}
    monkeypatch.setattr(card_automation, '_connected_google_review_account', account)
    namespace = {'get_db_connection': Connection, 'STATUS_COMPLETED': 'completed',
        'handle_review_sync_completion': lambda _conn, business_id, **kw: calls.append(('success', business_id)),
        '_handle_worker_error': lambda *args: calls.append(('error', *args))}
    exec(compile('from __future__ import annotations\n' + ast.unparse(node), 'google-review-queue', 'exec'), namespace)
    run = namespace['_process_sync_google_business_task']
    run({'id': 'job', 'business_id': 'client', 'account_id': 'untrusted-other-client'})
    assert ('read_sync', 'bound-account') in calls
    assert ('success', 'client') in calls
    calls.clear(); outcome[0] = False
    run({'id': 'job', 'business_id': 'client'})
    assert ('error', 'job', 'google_review_sync_failed') in calls
    assert not any(call[0] in {'success', 'queue_update'} for call in calls)


def test_review_tab_ready_without_header_does_not_reload_card(monkeypatch):
    import pytest
    import parser_interception
    class ReachedReviewCollection(Exception):
        pass
    class Locator:
        def __init__(self, selector):
            self.selector = selector
        def is_visible(self):
            return False
        def count(self):
            return 0
        def inner_text(self, **kwargs):
            return 'Малей, отзывы'
    class Mouse:
        def move(self, *args, **kwargs):
            pass
        def wheel(self, *args):
            raise ReachedReviewCollection()
    class Page:
        url = 'https://yandex.ru/maps/org/168251198255/'
        viewport_size = {'width': 1280, 'height': 900}
        mouse = Mouse()
        def __init__(self):
            self.navigations = []
            self.header_waits = []
        def on(self, *args):
            pass
        def goto(self, url, **kwargs):
            self.navigations.append(url)
            return types.SimpleNamespace(status=200)
        def title(self):
            return 'Малей — отзывы'
        def get_by_text(self, *args, **kwargs):
            return Locator('text')
        def locator(self, selector):
            return Locator(selector)
        def query_selector(self, selector):
            return object() if selector == 'div.tabs-select-view__title._name_reviews' else None
        def wait_for_timeout(self, *args):
            pass
        def wait_for_selector(self, selector, **kwargs):
            if '._name_reviews' not in selector:
                self.header_waits.append(selector)
                raise parser_interception.PlaywrightTimeoutError('header absent')
    page = Page()
    parser = parser_interception.YandexMapsInterceptionParser(parse_mode='reviews_delta')
    monkeypatch.setenv('PARSER_DEBUG_BUNDLES_ENABLED', 'false')
    with pytest.raises(ReachedReviewCollection):
        parser.parse_yandex_card(page.url, types.SimpleNamespace(page=page, context=object()))
    assert page.navigations == [page.url]
    assert page.header_waits == []


def test_existing_google_sync_reports_committed_result_and_failure():
    source = (Path(__file__).parents[1] / 'src/google_business_sync_worker.py').read_text()
    parent = next(n for n in ast.parse(source).body if isinstance(n, ast.ClassDef) and n.name == 'GoogleBusinessSyncWorker')
    node = next(n for n in parent.body if isinstance(n, ast.FunctionDef) and n.name == 'sync_account')
    writes = []
    db = types.SimpleNamespace(close=lambda: None)
    repository = types.SimpleNamespace(upsert_reviews=lambda rows: writes.append(rows), upsert_stats=lambda rows: None)
    namespace = {'DatabaseManager': lambda: db, 'ExternalDataRepository': lambda _: repository,
        'GoogleReadBudget': lambda: object(), '_google_sync_error_message': lambda _: 'sync failed'}
    exec(compile('from __future__ import annotations\n' + ast.unparse(node), 'google-result', 'exec'), namespace)
    worker = types.SimpleNamespace(_get_account_by_id=lambda *_: {'id': 'account'},
        _fetch_reviews=lambda *_a, **_kw: ['read-review'], _fetch_stats=lambda *_a, **_kw: [],
        _update_account_sync_status=lambda *_a, **_kw: None)
    assert namespace['sync_account'](worker, 'account') is True
    assert writes == [['read-review']]
    def failed(*_a, **_kw):
        raise RuntimeError('synthetic failure')
    worker._fetch_reviews = failed; writes.clear()
    assert namespace['sync_account'](worker, 'account') is False
    assert writes == []


def test_healthy_yandex_remains_primary_when_google_is_connected():
    class Connection:
        def __init__(self, status):
            self.status = status
        def cursor(self):
            return self
        def execute(self, *_args):
            pass
        def fetchone(self):
            return {'status': self.status}
    check = card_automation._review_sync_google_fallback_needed
    assert check(Connection('completed'), 'client', 'https://yandex.ru/maps/org/1') is False
    assert check(Connection('error'), 'client', 'https://yandex.ru/maps/org/1') is True
    assert check(Connection('completed'), 'client', 'https://maps.google.com/?cid=1') is True


def test_newest_sort_uses_visible_duplicate_controls_and_confirms_both_clicks():
    from parser_interception import _select_newest_reviews
    class Locator:
        def __init__(self, page, selector):
            self.page = page
            self.selector = selector
        @property
        def last(self):
            return self
        def filter(self, **kwargs):
            assert kwargs == {'has_text': 'По новизне'}
            return self
        def count(self):
            return int(self.page.open) if 'popup' in self.selector else int(self.page.available)
        def evaluate(self, expression, **kwargs):
            assert ':visible' in self.selector
            if not self.page.available:
                raise RuntimeError('not attached')
            if 'popup' in self.selector:
                self.page.calls.append('newest')
                if self.page.detached_once:
                    self.page.detached_once = False
                    self.page.open = False
                    raise RuntimeError('panel remounted')
            else:
                self.page.calls.append('ranking')
                self.page.open = True
    class Page:
        available = True
        open = False
        detached_once = False
        def __init__(self):
            self.calls = []
        def locator(self, selector):
            return Locator(self, selector)
    page = Page()
    assert _select_newest_reviews(page, lambda *_: None) is True
    assert page.calls == ['ranking', 'newest']
    page = Page(); page.detached_once = True
    assert _select_newest_reviews(page, lambda *_: None) is True
    assert page.calls == ['ranking', 'newest', 'ranking', 'newest']
    page = Page(); page.available = False
    assert _select_newest_reviews(page, lambda *_: None) is False


def test_default_ranking_ids_and_payload_cannot_supply_newest_delta_boundary():
    from parser_interception import YandexMapsInterceptionParser
    parser = YandexMapsInterceptionParser(parse_mode='reviews_delta', known_review_ids=['old-popular'])
    parser.review_ids_seen = {'old-popular'}
    parser.review_api_response_count = 1
    parser.api_responses = {'https://yandex.ru/maps/api/business/fetchReviews?ranking=by_relevance': {'data': {'reviews': [{'id': 'old-popular'}]}},
        'https://yandex.ru/maps/api/search': {'data': {'id': 'org'}}}
    parser._reset_review_capture()
    assert parser.review_ids_seen == set()
    assert parser.review_api_response_count == 0
    assert list(parser.api_responses) == ['https://yandex.ru/maps/api/search']


def test_delta_interception_reads_only_requested_business_newest_responses(monkeypatch):
    import pytest
    from parser_interception import YandexMapsInterceptionParser
    class ReachedCollection(Exception):
        pass
    ignored_reads = []
    class IgnoredResponse:
        def __init__(self, url):
            self.url = url
        @property
        def headers(self):
            ignored_reads.append(self.url)
            raise AssertionError('unrelated response body/headers must not be read')
    good_url = 'https://yandex.ru/maps/api/business/fetchReviews?businessId=168251198255&ranking=by_time'
    good = types.SimpleNamespace(url=good_url, headers={'content-type': 'application/json'}, status=200,
        request=types.SimpleNamespace(headers={}, method='GET'),
        json=lambda: {'reviews': [{'reviewId': 'newest-id', 'text': 'Synthetic review'}]})
    responses = [IgnoredResponse('https://mc.yandex.ru/watch/1'),
        IgnoredResponse(good_url.replace('by_time', 'by_relevance')),
        IgnoredResponse(good_url.replace('168251198255', '999')), good]
    class Page:
        url = 'https://yandex.ru/maps/org/168251198255/'
        viewport_size = {'width': 1440, 'height': 900}
        def __init__(self):
            self.mouse = types.SimpleNamespace(move=lambda *_a, **_k: None, wheel=self.stop)
        def stop(self, *_):
            raise ReachedCollection()
        def on(self, _, callback):
            self.callback = callback
        def goto(self, *_a, **_kw):
            for response in responses:
                self.callback(response)
            return types.SimpleNamespace(status=200)
        def title(self):
            return 'Synthetic business'
        def wait_for_timeout(self, *_):
            pass
        def wait_for_selector(self, *_a, **_k):
            pass
        def locator(self, *_):
            return types.SimpleNamespace(count=lambda: 0, inner_text=lambda **_: 'Synthetic business')
        def get_by_text(self, *_a, **_kw):
            return types.SimpleNamespace(is_visible=lambda: False)
        def query_selector(self, *_):
            return object()
    monkeypatch.setenv('PARSER_DEBUG_BUNDLES_ENABLED', 'false')
    parser = YandexMapsInterceptionParser(parse_mode='reviews_delta')
    with pytest.raises(ReachedCollection):
        parser.parse_yandex_card(Page.url, types.SimpleNamespace(page=Page(), context=object()))
    assert ignored_reads == []
    assert list(parser.api_responses) == [good_url]
    assert parser.review_ids_seen == {'newest-id'}
    assert parser.review_api_response_count == 1


def test_review_transient_failures_reuse_bounded_queue_retries(monkeypatch):
    from datetime import timedelta
    import os
    source = (Path(__file__).parents[1] / 'src/worker.py').read_text()
    names = {'_queue_transient_parse_retry', '_parse_transient_retry_attempt'}
    nodes = [n for n in ast.parse(source).body if isinstance(n, ast.FunctionDef) and n.name in names]
    writes = []
    class Connection:
        def cursor(self):
            return self
        def execute(self, sql, params):
            writes.append(params)
        def commit(self):
            pass
        def close(self):
            pass
    from parsing_failure_taxonomy import safe_parser_error_code, classify_failure_reason
    monkeypatch.setenv('TRANSIENT_PARSE_MAX_ATTEMPTS', '8')
    namespace = {'re': re, 'os': os, 'datetime': datetime, 'STATUS_PENDING': 'pending', 'STATUS_ERROR': 'error',
        'safe_parser_error_code': safe_parser_error_code, 'classify_failure_reason': classify_failure_reason,
        'redact_sensitive_text': lambda text, limit: text[:limit], 'get_db_connection': Connection,
        '_transient_retry_delay_for_task': lambda _job, attempt: timedelta(minutes=10 * attempt)}
    exec(compile('from __future__ import annotations\n' + '\n'.join(ast.unparse(n) for n in nodes), 'review-retries', 'exec'), namespace)
    run = namespace['_queue_transient_parse_retry']
    job = {'id': 'review-job', 'task_type': 'reviews_delta', 'source': 'yandex_maps'}
    assert run(job, 'sort not ready', {'error': 'newest_sort_not_confirmed'}) is True
    assert writes[-1][0] == 'pending'
    assert 'transient_retry_attempt=1' in writes[-1][2]
    writes.clear()
    assert run(dict(job, error_message='transient_retry_attempt=3'), 'timeout', {'error': 'parser_subprocess_timeout'}) is False
    assert run(dict(job, task_type='parse_card'), 'timeout', {'error': 'parser_subprocess_timeout'}) is False
    assert run(job, 'bad input', {'error': 'reviews_delta_missing_queue_business_or_url'}) is False
    assert writes == []
