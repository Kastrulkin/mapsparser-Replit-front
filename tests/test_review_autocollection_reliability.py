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
