"""Durable, fail-closed reservations before GigaChat/DeepSeek generation; no provider calls."""
import json
import os
import uuid
from contextlib import contextmanager
from contextvars import ContextVar
from functools import wraps
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

_SCOPE = ContextVar('ai_spend_scope', default={})
DEFAULT_LIMITS = {'daily_tokens': 100000, 'monthly_tokens': 300000,
                  'daily_calls': 60, 'monthly_calls': 300,
                  'operation_tokens': 80000, 'operation_calls': 4,
                  'request_tokens': 60000}
DEEPSEEK_LIMITS = {'daily_tokens': 1000000, 'monthly_tokens': 3000000,
                   'daily_calls': 60, 'monthly_calls': 300,
                   'operation_tokens': 400000, 'operation_calls': 8,
                   'request_tokens': 150000}
CLOUD_RU_EMBEDDING_LIMITS = {
    'daily_tokens': 2000000,
    'monthly_tokens': 10000000,
    'daily_calls': 10000,
    'monthly_calls': 50000,
    'operation_tokens': 2000000,
    'operation_calls': 10000,
    'request_tokens': 1000000,
}
EMBEDDING_PROVIDER_BALANCE_LIMITS = {
    'daily_tokens': 1000000000,
    'monthly_tokens': 1000000000,
    'daily_calls': 1000000,
    'monthly_calls': 1000000,
    'operation_tokens': 1000000000,
    'operation_calls': 1000000,
    'request_tokens': 1000000,
}


PHOTO_PROVIDER = 'gigachat_vision'
DEEPSEEK_PHOTO_PROVIDER = 'deepseek_vision'
DEEPSEEK_PHOTO_MODEL = 'deepseek-flash'
DEEPSEEK_PHOTO_MAX_OUTPUT = 650
CLOUD_RU_LIMITS = {'daily_tokens': 100000, 'monthly_tokens': 300000,
                   'daily_calls': 20, 'monthly_calls': 100,
                   'operation_tokens': 80000, 'operation_calls': 4,
                   'request_tokens': 60000}
PHOTO_LIMITS = {'daily_tokens': 48000, 'monthly_tokens': 240000,
                'daily_calls': 6, 'monthly_calls': 30, 'operation_tokens': 8000,
                'operation_calls': 1, 'request_tokens': 8000}


class BudgetDenied(RuntimeError):
    code = 'gigachat_budget_exceeded'
    retryable = False


@contextmanager
def request_scope(**scope):
    token = _SCOPE.set({**_SCOPE.get(), **scope})
    try:
        yield
    finally:
        _SCOPE.reset(token)


def spend_operation(function):
    @wraps(function)
    def run(*args, **kwargs):
        operation = _SCOPE.get().get('operation_id') or str(uuid.uuid4())
        with request_scope(operation_id=operation):
            return function(*args, **kwargs)
    return run


def limits(provider='gigachat'):
    # One shared code policy for app, worker, operator and Telegram processes.
    # Raising a limit requires an explicit reviewed change; provider-profile switches cannot change it.
    if provider in {PHOTO_PROVIDER, DEEPSEEK_PHOTO_PROVIDER}:
        return dict(PHOTO_LIMITS)
    if provider == 'cloudru':
        return dict(CLOUD_RU_LIMITS)
    if provider == 'cloudru_embeddings':
        return dict(CLOUD_RU_EMBEDDING_LIMITS)
    if provider not in {'gigachat', 'deepseek', 'gigachat_embeddings'}:
        raise BudgetDenied('Неизвестный бюджет провайдера. Генерация остановлена.')
    policy = dict(DEEPSEEK_LIMITS if provider == 'deepseek' else DEFAULT_LIMITS)
    if provider == 'gigachat_embeddings':
        try:
            minimum_balance = int(os.getenv('KNOWLEDGE_EMBEDDINGS_MIN_BALANCE') or '10000000')
        except ValueError:
            minimum_balance = 10000000
        if minimum_balance <= 1:
            policy = dict(EMBEDDING_PROVIDER_BALANCE_LIMITS)
    scope = _SCOPE.get()
    if (
        provider == 'gigachat'
        and scope.get('business_id') == '37dad308-0f37-4397-abe8-25aa472329cc'
        and scope.get('user_id') == 'a453a8b3-3b26-4c4e-81e3-1b973d4b8755'
        and scope.get('task_key') == 'outreach_personalization'
        and scope.get('allowance_id') == 'meliora-200-review-20261111'
        and scope.get('operation_id') == 'meliora-200-review-20261111'
        and datetime.now(timezone.utc) < datetime(2026, 11, 12, tzinfo=ZoneInfo('Europe/Moscow'))
    ):
        # User-authorized preparation of exactly the existing MELIORA 200 pool.
        # One durable operation counter covers generation, review and repairs.
        # No global quota reset, cross-provider fallback, sending or service restart.
        policy.update(daily_tokens=900000, monthly_tokens=1100000,
                      daily_calls=500, monthly_calls=700,
                      operation_tokens=800000, operation_calls=400)
    if (
        provider == 'gigachat'
        and scope.get('business_id') == '37dad308-0f37-4397-abe8-25aa472329cc'
        and scope.get('user_id') == 'a453a8b3-3b26-4c4e-81e3-1b973d4b8755'
        and scope.get('task_key') == 'outreach_personalization'
        and scope.get('allowance_id') == 'meliora-137-independent-20261113'
        and scope.get('operation_id') == 'meliora-137-independent-20261113'
        and datetime.now(timezone.utc) < datetime(2026, 11, 15, tzinfo=ZoneInfo('Europe/Moscow'))
    ):
        # Explicit user request 13 Nov: independent review of frozen 137 MELIORA drafts.
        # Finite review/repair allowance; does not authorize sending or reset counters.
        policy.update(daily_tokens=1200000, monthly_tokens=2000000,
                      daily_calls=400, monthly_calls=800,
                      operation_tokens=900000, operation_calls=300)
    return policy


def windows(now=None):
    current = (now or datetime.now(timezone.utc)).astimezone(ZoneInfo('Europe/Moscow'))
    day = current.replace(hour=0, minute=0, second=0, microsecond=0)
    return day, day.replace(day=1)


def reservation_tokens(body):
    # UTF-8 bytes conservatively bound text tokenization, including JSON/function framing.
    payload = {'messages': body.get('messages', []), 'functions': body.get('functions', [])}
    if 'input' in body:
        payload['input'] = body['input']
    text = json.dumps(payload, ensure_ascii=False)
    if '"attachments"' in text or '"image_url"' in text:
        raise BudgetDenied('Для файлов и изображений нужен отдельный подтверждённый бюджет. Генерация остановлена.')
    output = body.get('max_tokens', (body.get('parameters') or {}).get('max_tokens', 4000))
    if not isinstance(output, int) or isinstance(output, bool) or output <= 0:
        raise BudgetDenied('Не задан предел ответа AI. Генерация остановлена.')
    return len(text.encode('utf-8')) + 1024 + output


def _usage(cursor, day, month, operation_id, provider='gigachat'):
    cursor.execute('''SELECT row_to_json(totals) usage FROM (SELECT
        COALESCE(SUM(CASE WHEN created_at >= %s THEN CASE WHEN state='completed' THEN actual_tokens
          WHEN state IN ('reserved','uncertain') THEN reserved_tokens ELSE 0 END ELSE 0 END),0) daily_tokens,
        COALESCE(SUM(CASE WHEN state='completed' THEN actual_tokens
          WHEN state IN ('reserved','uncertain') THEN reserved_tokens ELSE 0 END),0) monthly_tokens,
        COUNT(*) FILTER (WHERE created_at >= %s) daily_calls, COUNT(*) monthly_calls,
        COALESCE(SUM(CASE WHEN operation_id=%s THEN CASE WHEN state='completed' THEN actual_tokens
          WHEN state IN ('reserved','uncertain') THEN reserved_tokens ELSE 0 END ELSE 0 END),0) operation_tokens,
        COUNT(*) FILTER (WHERE operation_id=%s) operation_calls
        FROM ai_spend_reservations WHERE provider=%s AND created_at >= %s) totals''',
        (day, day, operation_id, operation_id, provider, month))
    return dict(cursor.fetchone()['usage'])


def _check(used, policy, reserved):
    for key in ('daily_tokens', 'monthly_tokens', 'operation_tokens'):
        if used[key] + reserved > policy[key]:
            raise BudgetDenied('Достигнут лимит AI: ' + key + '. Генерация остановлена; повтор без изменения лимита не поможет.')
    for key in ('daily_calls', 'monthly_calls', 'operation_calls'):
        if used[key] + 1 > policy[key]:
            raise BudgetDenied('Достигнут лимит AI: ' + key + '. Генерация остановлена.')
    if reserved > policy['request_tokens']:
        raise BudgetDenied('Контекст AI превышает лимит одного запроса. Сократите данные перед повтором.')


def _deepseek_photo_tokens(body, scope):
    messages = body.get('messages')
    if (scope.get('task_key') != 'photo_analysis' or not scope.get('business_id') or not scope.get('user_id')
            or set(body) != {'model', 'messages', 'max_tokens', 'thinking', 'response_format'}
            or body.get('model') != DEEPSEEK_PHOTO_MODEL
            or body.get('thinking') != {'type': 'disabled'}
            or body.get('response_format') != {'type': 'json_object'}
            or body.get('max_tokens') != DEEPSEEK_PHOTO_MAX_OUTPUT
            or not isinstance(messages, list) or len(messages) != 1):
        raise BudgetDenied('Недопустимый запрос анализа фото.')
    message = messages[0]
    parts = message.get('content') if isinstance(message, dict) else None
    if (not isinstance(parts, list) or len(parts) != 2
            or not all(isinstance(part, dict) for part in parts)
            or set(message) != {'role', 'content'} or message.get('role') != 'user'):
        raise BudgetDenied('Разрешено одно фото на запрос.')
    text, image = parts
    source = image.get('image_url')
    prompt = text.get('text')
    url = source.get('url') if isinstance(source, dict) else None
    if (set(text) != {'type', 'text'} or text.get('type') != 'text' or not isinstance(prompt, str)
            or set(image) != {'type', 'image_url'} or image.get('type') != 'image_url'
            or not isinstance(url, str) or not url.startswith('data:image/jpeg;base64,') or len(url) > 250000
            or source != {'url': url, 'detail': 'low'}):
        raise BudgetDenied('Требуется миниатюра JPEG из медиатеки.')
    return reservation_tokens({'messages': [{'role': 'user', 'content': prompt}],
                               'max_tokens': body['max_tokens']}) + 1024


def reserve(body, context=None, *, database_factory=None):
    from database_manager import DatabaseManager
    scope = {**(context or {}), **_SCOPE.get()}
    provider = scope.get('provider', 'gigachat')
    policy = limits() if provider == 'gigachat' else limits(provider)
    reserved = _deepseek_photo_tokens(body, scope) if provider == DEEPSEEK_PHOTO_PROVIDER else reservation_tokens(body)
    if provider == PHOTO_PROVIDER:
        if scope.get('task_key') != 'photo_analysis' or not scope.get('business_id') or not scope.get('user_id'):
            raise BudgetDenied('Требуется запрос на анализ фото из медиатеки.')
        reserved += 4096  # One JPEG preview, at most 480 px on either side.
    operation = str(scope.get('operation_id') or uuid.uuid4())
    try:
        db = (database_factory or DatabaseManager)()
    except Exception:
        raise BudgetDenied('Журнал бюджета AI недоступен. Генерация остановлена.') from None
    try:
        cursor = db.conn.cursor()
        cursor.execute("SELECT pg_advisory_xact_lock(hashtext('gigachat-spend-budget:v1'))")
        # The trusted workflow supplies the intent before its run transaction
        # commits; a separate budget connection cannot see that run row yet.
        map_intent = str(_SCOPE.get().get('map_card_run_id') or '')
        intent = str((context or {}).get('operation_id') or '')
        if not map_intent and scope.get('task_key') == 'agent_bounded_workflow_step' and intent:
            cursor.execute("""SELECT r.id FROM agent_runs r
                JOIN agent_blueprints b ON b.id=r.blueprint_id
                WHERE r.id=%s AND r.business_id=%s
                  AND b.metadata_json->>'template_key' IN ('maps_initial_setup','maps_card_check')""",
                (intent, str(scope.get('business_id') or '')))
            if cursor.fetchone():
                map_intent = intent
        if map_intent:
            operation = 'map-card-run:' + map_intent
            body['max_tokens'] = min(body['max_tokens'], 3000)
            if isinstance(body.get('parameters'), dict):
                body['parameters'] = {**body['parameters'], 'max_tokens': body['max_tokens']}
            policy = {**policy, 'operation_calls': min(policy['operation_calls'], 1),
                      'request_tokens': min(policy['request_tokens'], 15000),
                      'operation_tokens': min(policy['operation_tokens'], 15000)}
            cursor.execute("""SELECT id FROM ai_spend_reservations WHERE operation_id=%s
                UNION ALL SELECT id FROM tokenusage WHERE endpoint=%s
                  AND task_type='agent_bounded_workflow_step' AND total_tokens>0 LIMIT 1""", (operation, map_intent))
            if cursor.fetchone():
                raise BudgetDenied('AI-подготовка этого запуска уже выполнялась. Автоматический повтор остановлен; проверьте сохранённый результат.')
        day, month = windows()
        used = _usage(cursor, day, month, operation) if provider == 'gigachat' else _usage(cursor, day, month, operation, provider)
        _check(used, policy, reserved)
        identifier = str(uuid.uuid4())
        cursor.execute('''INSERT INTO ai_spend_reservations
            (id,provider,model,task_key,business_id,actor_user_id,operation_id,state,reserved_tokens)
            VALUES (%s,%s,%s,%s,%s,%s,%s,'reserved',%s)''',
            (identifier, provider, str(body.get('model') or ''), str(scope.get('task_key') or 'generation'),
             str(scope.get('business_id') or ''), str(scope.get('user_id') or ''), operation, reserved))
        db.conn.commit()
        return identifier
    except BudgetDenied:
        db.conn.rollback()
        raise
    except Exception:
        db.conn.rollback()
        raise BudgetDenied('Журнал бюджета AI недоступен. Генерация остановлена.') from None
    finally:
        db.close()


def settle(identifier, state, actual_tokens=0, error_code='', *, database_factory=None):
    from database_manager import DatabaseManager
    db = (database_factory or DatabaseManager)()
    try:
        cursor = db.conn.cursor()
        cursor.execute('''UPDATE ai_spend_reservations SET state=%s,actual_tokens=%s,error_code=%s,
            settled_at=NOW() WHERE id=%s AND state='reserved' ''',
            (state, actual_tokens, error_code, identifier))
        db.conn.commit()
    finally:
        db.close()


def guarded_post(post, body, context=None):
    from services.pii_protection.gateway import assert_protected_transport
    assert_protected_transport(body)
    if 'max_tokens' not in body:
        body['max_tokens'] = (body.get('parameters') or {}).get('max_tokens', 4000)
    identifier = reserve(body, context)
    try:
        response = post()
    except Exception:
        # A timeout does not prove that the provider did not consume tokens.
        try:
            settle(identifier, 'uncertain', error_code='transport_unknown')
        except Exception:
            pass  # durable reservation remains held
        raise
    state, actual = 'uncertain', 0
    if 400 <= response.status_code < 500:
        state = 'rejected'
    elif 200 <= response.status_code < 300:
        try:
            usage = response.json().get('usage', {})
            value = usage.get('total_tokens')
            if value is None and isinstance(usage.get('prompt_tokens'), int):
                value = usage['prompt_tokens'] + usage.get('completion_tokens', 0)
            if isinstance(value, int) and not isinstance(value, bool) and value >= 0:
                state, actual = 'completed', value
        except (ValueError, TypeError, AttributeError):
            pass
    try:
        settle(identifier, state, actual, '' if state == 'completed' else str(response.status_code))
    except Exception:
        pass  # fail closed for future calls: the reservation remains held
    return response


def status(*, database_factory=None, provider='gigachat'):
    from database_manager import DatabaseManager
    policy = limits() if provider == 'gigachat' else limits(provider)
    db = (database_factory or DatabaseManager)()
    try:
        day, month = windows()
        used = _usage(db.conn.cursor(), day, month, '') if provider == 'gigachat' else _usage(db.conn.cursor(), day, month, '', provider)
        return {'provider': provider, 'limits': policy, 'used': {k: used[k] for k in ('daily_tokens','monthly_tokens','daily_calls','monthly_calls')},
                'timezone': 'Europe/Moscow', 'manual_preparation_only': True,
                'warning': any(used[k] >= policy[k] * .8 for k in ('daily_tokens','monthly_tokens','daily_calls','monthly_calls'))}
    finally:
        db.close()
