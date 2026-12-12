"""Disabled internal owner-only OAuth/preflight. No arbitrary MCP dispatch."""
import sys

from flask import Blueprint, jsonify, request, redirect

from core.auth_helpers import require_auth_from_request, session_allows_business
from database_manager import DatabaseManager
from services import pollo_connection
from services.pollo_mcp import PolloError

pollo_connection_bp = Blueprint('pollo_connection', __name__, url_prefix='/api/videos/pollo')
COOKIE = 'localos_pollo_oauth'


def _reply(body, code=200):
    response = jsonify(body)
    response.status_code = code
    response.headers['Cache-Control'] = 'private, no-store'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['X-Content-Type-Options'] = 'nosniff'
    return response


def _run(operation, callback=False):
    if not pollo_connection.enabled():
        return _reply({'error': 'Pollo пока выключен.', 'code': 'disabled'}, 503)
    actor = None if callback else require_auth_from_request()
    if not callback and (not actor or actor.get('session_kind') == 'demo'):
        return _reply({'error': 'Требуется авторизация владельца.'}, 401)
    db = None
    try:
        db = DatabaseManager()
        cursor = db.conn.cursor()
        if not pollo_connection.installed(cursor):
            return _reply({'error': 'Подключение Pollo ещё не установлено.'}, 503)
        if callback:
            state = request.args.get('state')
            cursor.execute("SELECT to_regclass('pollo_platform_oauth_states') present")
            platform = False
            if cursor.fetchone()['present'] and isinstance(state, str):
                cursor.execute('SELECT 1 FROM pollo_platform_oauth_states WHERE state_hash=%s', (pollo_connection._hash(state),))
                platform = bool(cursor.fetchone())
            if platform:
                from services import pollo_platform
                result = pollo_platform.finish(cursor, state, request.args.get('code'), request.cookies.get(COOKIE), db.conn.commit)
            else:
                result = pollo_connection.finish(cursor, state, request.args.get('code'), request.cookies.get(COOKIE), db.conn.commit)
        else:
            data = request.get_json(silent=True) if request.method == 'POST' else request.args
            if data is None:
                data = {}
            if not hasattr(data, 'get'):
                raise PolloError('invalid_request')
            business = data.get('business_id')
            if not isinstance(business, str) or not business or not session_allows_business(actor, business):
                raise PermissionError()
            uid = actor.get('user_id') or actor.get('id')
            if operation == 'preflight':
                result = pollo_connection.preflight(cursor, business, uid, db.conn.commit)
            else:
                result = getattr(pollo_connection, operation)(cursor, business, uid)
        db.conn.commit()
        if operation == 'begin':
            binding = result.pop('binding_cookie')
            secure = result.pop('secure_cookie')
            response = _reply(result)
            response.set_cookie(COOKIE, binding, max_age=600, httponly=True, secure=secure,
                                samesite='Lax', path=pollo_connection.CALLBACK_PATH)
            return response
        return _reply(result)
    except PermissionError:
        if db is not None:
            db.conn.rollback()
        return _reply({'error': 'Подключение доступно только владельцу выбранного бизнеса.'}, 403)
    except PolloError:
        if db is not None:
            db.conn.rollback()
        return _reply({'error': 'Не удалось проверить подключение Pollo.', 'code': sys.exception().code}, 400)
    except Exception:
        if db is not None:
            db.conn.rollback()
        return _reply({'error': 'Подключение Pollo временно недоступно.'}, 503)
    finally:
        if db is not None:
            db.close()


@pollo_connection_bp.get('/connection')
def status():
    return _run('status')


@pollo_connection_bp.post('/oauth/start')
def begin():
    return _run('begin')


@pollo_connection_bp.get('/oauth/callback')
def finish():
    response = _run('finish', callback=True)
    if response.status_code == 200 and (response.get_json() or {}).get('scope') == 'platform':
        response = redirect('/dashboard/content?section=video&pollo=connected')
    response.delete_cookie(COOKIE, path=pollo_connection.CALLBACK_PATH)
    return response


@pollo_connection_bp.post('/preflight')
def preflight():
    return _run('preflight')


@pollo_connection_bp.post('/disconnect')
def disconnect():
    return _run('disconnect')
