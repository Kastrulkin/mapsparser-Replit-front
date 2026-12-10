"""Admin-only gateway; every frame and input rechecks the LocalOS session."""
import hashlib
import hmac
import os

import requests
from flask import Response, jsonify, request
from database_manager import DatabaseManager

OPERATIONS = {'status', 'start', 'frame', 'action', 'finish', 'close'}


def register_yandex_browser_routes(blueprint, require_admin):
    @blueprint.route('/api/superadmin/yandex-browser/<operation>', methods=['POST'])
    def yandex_browser_control(operation):
        db = DatabaseManager()
        try:
            user, error = require_admin(db)
            if error:
                return error
        finally:
            db.close()
        if operation not in OPERATIONS:
            return jsonify(error='Действие недоступно.'), 404
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict) or len(request.data) > 8192:
            return jsonify(error='Некорректный запрос.'), 400
        secret = os.getenv('EXTERNAL_AUTH_SECRET_KEY', '').strip()
        if not secret:
            return jsonify(error='Подключение браузера ещё не настроено.'), 503
        token = hmac.new(secret.encode(), b'localos-yandex-browser-control-v1', hashlib.sha256).hexdigest()
        forwarded = {key: payload[key] for key in ('session_id', 'kind', 'x', 'y', 'text', 'key', 'delta') if key in payload}
        forwarded['user_id'] = str(user['user_id'])
        try:
            result = requests.post('http://yandex-browser:8096/control/' + operation,
                                   json=forwarded, headers={'Authorization': 'Bearer ' + token}, timeout=(3, 45))
            if result.headers.get('Content-Type', '').startswith('image/jpeg') and result.status_code == 200:
                response = Response(result.content, mimetype='image/jpeg')
                response.headers['X-Browser-Host'] = result.headers.get('X-Browser-Host', '')
            else:
                response = jsonify(result.json())
                response.status_code = result.status_code if result.status_code in (200, 400, 409, 503) else 503
        except (requests.RequestException, ValueError):
            response = jsonify(error='Сервис входа в Яндекс временно недоступен. Повторите позже.')
            response.status_code = 503
        response.headers['Cache-Control'] = 'no-store'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        return response
