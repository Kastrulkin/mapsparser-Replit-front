"""Vaideo transport. Paid requests require an explicit runtime switch."""
import hashlib
import hmac
import os
import re
import time
from urllib.parse import urlparse

import requests

API = 'https://app2.vaideo.org/api/v1'
CAPABILITIES = {'provider': 'vaideo', 'version': '2026-11-20-v1',
                'durations': [15, 30, 60], 'aspect_ratios': ['9:16'],
                'languages': ['ru'], 'own_media': False, 'exact_script': False,
                'cancel': False, 'webhook': True}
CAPABILITIES['controlled_visuals_for_external_narration'] = False
CAPABILITIES['speechkit_pipeline_status'] = 'unsupported_by_documented_contract'


class VideoProviderError(Exception):
    def __init__(self, code, *, definitive=False):
        super().__init__(code)
        self.code = code
        self.definitive = definitive


def paid_requests_enabled():
    return os.getenv('VIDEO_GENERATION_PAID_REQUESTS_ENABLED', '').lower() == 'true'


def verify_webhook(raw, signature, secret, now=None):
    if not secret or len(raw) > 65536:
        return False
    try:
        parts = dict(part.split('=', 1) for part in signature.split(','))
        timestamp = int(parts['t'])
        if abs((time.time() if now is None else now) - timestamp) > 300:
            return False
        expected = hmac.new(secret.encode(), parts['t'].encode() + b'.' + raw, hashlib.sha256).hexdigest()
        return hmac.compare_digest(expected, parts['v1'])
    except (KeyError, ValueError, TypeError):
        return False


class VaideoAdapter:
    def __init__(self, key):
        if not key:
            raise VideoProviderError('provider_not_configured')
        self.key = key

    def _request(self, method, path, payload=None, key=None):
        headers = {'Authorization': 'Bearer ' + self.key, 'Accept': 'application/json'}
        if key:
            headers['Idempotency-Key'] = key
        try:
            response = requests.request(method, API + path, headers=headers, json=payload,
                                        timeout=(5, 30), allow_redirects=False)
        except requests.RequestException:
            raise VideoProviderError('provider_unreachable')
        if response.status_code not in {200, 201}:
            # A rejection does not imply an earlier timed-out create was rejected.
            raise VideoProviderError('provider_http_' + str(response.status_code),
                                     definitive=response.status_code in {400, 401, 402, 422})
        try:
            body = response.json()
        except ValueError:
            raise VideoProviderError('provider_invalid_response')
        if not isinstance(body, dict):
            raise VideoProviderError('provider_invalid_response')
        return body

    def estimate_cost(self, payload):
        result = self._request('POST', '/videos/estimate', payload)
        units = result.get('credits')
        if not isinstance(units, int) or isinstance(units, bool) or units <= 0:
            raise VideoProviderError('provider_invalid_estimate')
        return units

    def create_video(self, payload, key):
        if not paid_requests_enabled():
            raise VideoProviderError('paid_requests_disabled')
        result = self._request('POST', '/videos', payload, key)
        if not isinstance(result.get('id'), str) or not re.fullmatch(r'[a-zA-Z0-9_-]{1,200}',result['id']):
            raise VideoProviderError('provider_missing_id')
        return result

    def get_status(self, identifier):
        if not isinstance(identifier, str) or not re.fullmatch(r'[a-zA-Z0-9_-]{1,200}',identifier):
            raise VideoProviderError('provider_invalid_id')
        return self._request('GET', '/videos/' + identifier)

    def get_balance(self):
        return self._request('GET', '/account')

    def download_video(self, url, destination, max_bytes=250 * 1024 * 1024):
        # V1 only accepts the documented same-origin signed file endpoint. CDN
        # support must be explicitly reviewed instead of following redirects.
        parsed = urlparse(url or '')
        if (parsed.scheme != 'https' or parsed.hostname != 'app2.vaideo.org'
                or parsed.port not in {None, 443} or parsed.username or parsed.password
                or not parsed.path.startswith('/api/v1/files/')):
            raise VideoProviderError('unsafe_download_url')
        started = time.monotonic()
        try:
            response = requests.get(url, stream=True, timeout=(5, 15), allow_redirects=False)
        except requests.RequestException:
            raise VideoProviderError('download_unreachable')
        try:
            if response.status_code != 200:
                raise VideoProviderError('download_http_' + str(response.status_code))
            total = 0
            handle = open(destination, 'wb')
            try:
                for chunk in response.iter_content(1024 * 1024):
                    total += len(chunk)
                    if total > max_bytes or time.monotonic() - started > 180:
                        raise VideoProviderError('download_limit_exceeded')
                    handle.write(chunk)
            finally:
                handle.close()
            if total == 0:
                raise VideoProviderError('empty_video')
        finally:
            response.close()
