"""Private, single-owner browser display. No database or customer-send access."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hmac
import json
import math
import os
from pathlib import Path
import secrets
import threading
import time
from urllib.parse import urlsplit

from flask import Flask, Response, jsonify, request
from playwright.sync_api import sync_playwright
from .profile import locked_profile

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024
POOL = ThreadPoolExecutor(max_workers=1)
LIFETIME = 20 * 60
HOME = 'https://yandex.ru/sprav/companies'
DOMAINS = ('yandex.ru', 'yandex.com', 'yandex.net', 'yastatic.net', 'yandex.st', 'yandexcloud.net')
KEYS = {'Enter', 'Tab', 'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Escape', 'PageUp', 'PageDown', 'Control+A', 'Meta+A', 'Shift+Tab'}


# A server browser cannot use the owner's local face/fingerprint authenticator.
# Explicitly decline that unsupported method; never emulate a successful key.
REMOTE_LOGIN_COMPATIBILITY = r"""(() => {
  if (!['passport.yandex.ru', 'passport.yandex.com', 'id.yandex.ru'].includes(location.hostname)) return;
  if (window.PublicKeyCredential) {
    for (const name of ['isUserVerifyingPlatformAuthenticatorAvailable', 'isConditionalMediationAvailable']) {
      Object.defineProperty(PublicKeyCredential, name, { configurable: true, value: () => Promise.resolve(false) });
    }
  }
  if (navigator.credentials) {
    for (const name of ['get', 'create']) {
      const original = navigator.credentials[name].bind(navigator.credentials);
      Object.defineProperty(navigator.credentials, name, { configurable: true, value: options => {
        if (options && options.publicKey) return Promise.reject(new DOMException('Use another sign-in method in this remote browser.', 'NotAllowedError'));
        return original(options);
      }});
    }
  }
})()"""


def allowed_url(url):
    parsed = urlsplit(url)
    host = parsed.hostname or ''
    return (parsed.scheme == 'https' and parsed.port in (None, 443)
            and not parsed.username and not parsed.password
            and any(host == domain or host.endswith('.' + domain) for domain in DOMAINS))


class BrowserRoom:
    def __init__(self):
        self.context = None
        self.driver = None
        self.lock = None
        self.page = None
        self.owner = None
        self.session = None
        self.expires = 0
        self.directory = Path(os.getenv('LOCALOS_YANDEX_PROFILE', '/home/browser/state/yandex'))
        self.record = self.directory.parent / 'connection.json'

    def close(self):
        context, driver, lock = self.context, self.driver, self.lock
        self.context = self.driver = self.lock = self.page = None
        self.owner = self.session = None
        self.expires = 0
        for cleanup in (context.close if context else None,
                        driver.stop if driver else None,
                        (lambda: lock.__exit__(None, None, None)) if lock else None):
            if cleanup:
                try:
                    cleanup()
                except Exception:
                    pass

    def expire(self):
        if self.context and time.time() >= self.expires:
            self.close()

    def saved(self):
        try:
            return json.loads(self.record.read_text())
        except (OSError, ValueError):
            return {'status': 'not_connected'}

    def status(self, user):
        self.expire()
        return {**self.saved(), 'available': True, 'busy': bool(self.context),
                'owned': bool(self.context and self.owner == user),
                'session_id': self.session if self.owner == user else None,
                'expires_at': self.expires if self.owner == user else None}

    def require(self, user, session):
        self.expire()
        if not self.context or self.owner != user or not session or not hmac.compare_digest(self.session, session):
            raise PermissionError('Окно входа закрыто или принадлежит другой сессии. Начните подключение заново.')

    def start(self, user):
        self.expire()
        if self.context:
            if self.owner != user:
                raise PermissionError('Другой администратор уже использует окно входа. Повторите позже.')
            return self.status(user)
        try:
            lock = locked_profile(self.directory)
            lock.__enter__()
            self.lock = lock
            self.driver = sync_playwright().start()
            self.context = self.driver.chromium.launch_persistent_context(
                str(self.directory), executable_path=os.environ['LOCALOS_CHROMIUM_BINARY'],
                chromium_sandbox=True, headless=True, accept_downloads=False,
                viewport={'width': 600, 'height': 760}, locale='ru-RU',
                ignore_default_args=['--password-store=basic', '--use-mock-keychain'],
                timeout=30000,
            )
            self.context.add_init_script(REMOTE_LOGIN_COMPATIBILITY)
            self.context.route('**/*', lambda route: route.continue_() if allowed_url(route.request.url) else route.abort())
            pages = self.context.pages
            self.page = pages[0] if pages else self.context.new_page()
            self.context.on('page', self.opened_page)
            self.page.set_default_timeout(8000)
            self.page.goto(HOME, wait_until='domcontentloaded', timeout=25000)
            self.owner, self.session = user, secrets.token_urlsafe(32)
            self.expires = time.time() + LIFETIME
            return self.status(user)
        except Exception:
            self.close()
            raise

    def opened_page(self, page):
        # Yandex may open its sign-in form in a second tab. All requests still
        # pass the same domain restriction; keep the opener for its callback.
        self.page = page
        page.set_default_timeout(8000)

    def current_page(self):
        pages = [page for page in self.context.pages if not page.is_closed()]
        if not pages:
            raise ValueError('Окно Яндекса закрыто. Начните подключение заново.')
        if self.page.is_closed():
            self.page = pages[-1]

    def action(self, payload):
        kind = payload.get('kind')
        if kind == 'click':
            x, y = payload.get('x'), payload.get('y')
            if not all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) for v in (x, y)):
                raise ValueError('Некорректные координаты.')
            if not 0 <= x < 1100 or not 0 <= y < 760:
                raise ValueError('Некорректные координаты.')
            # Keep the existing 1100x760 input contract for already open tabs.
            self.page.mouse.click(x * 600 / 1100, y)
        elif kind == 'text':
            value = payload.get('text')
            if not isinstance(value, str) or not 0 < len(value) <= 2048:
                raise ValueError('Некорректный ввод.')
            self.page.keyboard.insert_text(value)
        elif kind == 'key' and payload.get('key') in KEYS:
            self.page.keyboard.press(payload['key'])
        elif kind == 'scroll':
            delta = payload.get('delta')
            if not isinstance(delta, (int, float)) or not math.isfinite(delta):
                raise ValueError('Некорректная прокрутка.')
            self.page.mouse.wheel(0, max(-760, min(760, delta)))
        else:
            raise ValueError('Действие недоступно.')
        return {'success': True}

    def finish(self):
        self.page.goto(HOME, wait_until='domcontentloaded', timeout=25000)
        url = urlsplit(self.page.url)
        cookies = self.context.cookies(HOME)
        signed_in = (url.hostname == 'yandex.ru' and url.path.rstrip('/') == '/sprav/companies'
                     and any(c['name'] == 'Session_id' and c['value'] for c in cookies)
                     and 'организаци' in self.page.locator('body').inner_text(timeout=8000).lower())
        if not signed_in:
            raise ValueError('Вход пока не подтверждён. Завершите вход в Яндекс и дождитесь списка организаций.')
        result = {'status': 'session_saved', 'verified_at': datetime.now(timezone.utc).isoformat()}
        temporary = self.record.with_suffix('.tmp')
        fd = os.open(temporary, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'w') as output:
            json.dump(result, output)
        os.replace(temporary, self.record)
        self.close()
        return {**result, 'available': True, 'busy': False}

    def dispatch(self, operation, payload):
        user = payload.get('user_id')
        if not isinstance(user, str) or not user:
            raise PermissionError('Требуется администратор.')
        if operation == 'status':
            return self.status(user)
        if operation == 'start':
            return self.start(user)
        self.require(user, payload.get('session_id'))
        if operation != 'close':
            self.current_page()
        if operation == 'frame':
            return self.page.screenshot(type='jpeg', quality=75, timeout=8000), urlsplit(self.page.url).hostname
        if operation == 'action':
            return self.action(payload)
        if operation == 'finish':
            return self.finish()
        if operation == 'close':
            self.close()
            return {'success': True}
        raise ValueError('Действие недоступно.')


ROOM = BrowserRoom()


@app.before_request
def authorize():
    token = os.environ.get('LOCALOS_BROWSER_CONTROL_TOKEN', '')
    if not token or not hmac.compare_digest(request.headers.get('Authorization', ''), 'Bearer ' + token):
        return jsonify(error='unauthorized'), 401


@app.post('/control/<operation>')
def control(operation):
    if request.content_length and request.content_length > 8192:
        return jsonify(error='request_too_large'), 413
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error='Некорректный запрос.'), 400
    try:
        result = POOL.submit(ROOM.dispatch, operation, payload).result(timeout=40)
        if isinstance(result, tuple):
            content, host = result
            response = Response(content, mimetype='image/jpeg')
            response.headers['X-Browser-Host'] = host or ''
        else:
            response = jsonify(result)
        response.headers['Cache-Control'] = 'no-store'
        return response
    except PermissionError as exc:
        return jsonify(error=str(exc)), 409
    except ValueError as exc:
        return jsonify(error=str(exc)), 400
    except Exception:
        return jsonify(error='Окно браузера недоступно. Закройте подключение и повторите вход.'), 503



@app.post('/publication/<operation>')
def publication(operation):
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify(error='invalid_payload'), 400
    def run():
        ROOM.expire()
        if ROOM.context:
            raise PermissionError('admin_browser_in_use')
        from .publisher import inspect_cabinet, run_publication
        if operation == 'inspect':
            return inspect_cabinet(payload)
        if operation == 'execute':
            return run_publication(payload)
        if operation == 'reconcile':
            return run_publication(payload, reconcile=True)
        if operation == 'dry-run':
            return run_publication(payload, dry_run=True)
        raise ValueError('unsupported_operation')
    try:
        response = jsonify(POOL.submit(run).result(timeout=120))
        response.headers['Cache-Control'] = 'no-store'
        return response
    except PermissionError:
        return jsonify(error='admin_browser_in_use'), 409
    except ValueError as exc:
        return jsonify(error=str(exc)), 400
    except Exception:
        return jsonify(error='browser_publication_unavailable'), 503


def expire_loop():
    while True:
        time.sleep(10)
        try:
            POOL.submit(ROOM.expire).result(timeout=40)
        except Exception:
            pass


threading.Thread(target=expire_loop, daemon=True).start()
