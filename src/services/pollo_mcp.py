"""Pinned Pollo OAuth/Streamable HTTP transport. No generation or write tools."""
import json
import time
import uuid

import requests

RESOURCE = 'https://mcp.pollo.ai/mcp'
ENDPOINTS = {RESOURCE, 'https://mcp.pollo.ai/plugin/mcp'}
AUTHORIZE_URL = 'https://pollo.ai/api/oauth/authorize'
TOKEN_URL = 'https://pollo.ai/api/oauth/token'
MAX_BYTES = 2 * 1024 * 1024
VERSIONS = {'2025-03-26', '2025-06-18', '2025-11-25'}
READ_TOOLS = {'list_models', 'list_creation_commands', 'get_creation_command',
              'list_voices', 'estimate_generation_cost'}


class PolloError(ValueError):
    def __init__(self, code):
        self.code = code
        super().__init__('Подключение Pollo недоступно: ' + code)


def token_request(data, session=None):
    """No automatic retry: an authorization code/rotating refresh can be consumed."""
    response = None
    try:
        response = (session or requests.Session()).post(
            TOKEN_URL, data={**data, 'resource': RESOURCE}, timeout=(5, 20),
            allow_redirects=False)
        if response.status_code != 200:
            raise PolloError('oauth_exchange_failed')
        body = response.json()
        if not isinstance(body, dict):
            raise PolloError('invalid_token_response')
        token = body.get('access_token')
        refresh = body.get('refresh_token')
        expires = body.get('expires_in')
        if (not isinstance(token, str) or not token or len(token) > 16384
                or any(c.isspace() for c in token)
                or str(body.get('token_type', '')).lower() != 'bearer'
                or type(expires) is not int or not 0 < expires <= 31536000
                or (refresh is not None and (not isinstance(refresh, str)
                    or not refresh or len(refresh) > 16384 or any(c.isspace() for c in refresh)))):
            raise PolloError('invalid_token_response')
        return {'access_token': token, 'refresh_token': refresh,
                'expires_at': time.time() + expires}
    except PolloError:
        raise
    except (requests.RequestException, ValueError):
        raise PolloError('oauth_exchange_uncertain') from None
    finally:
        if response is not None:
            response.close()


class PolloReadClient:
    """This class intentionally has no general tool-call escape hatch."""
    def __init__(self, access_token, endpoint=RESOURCE, session=None):
        if endpoint not in ENDPOINTS:
            raise PolloError('invalid_endpoint')
        if not isinstance(access_token, str) or not access_token or any(c.isspace() for c in access_token):
            raise PolloError('invalid_access_token')
        self.endpoint = endpoint
        self.session = session or requests.Session()
        self.headers = {'Authorization': 'Bearer ' + access_token,
                        'Accept': 'application/json, text/event-stream',
                        'Content-Type': 'application/json'}
        self.started = False

    @staticmethod
    def _matching(body, identifier):
        messages = body if isinstance(body, list) else [body]
        for message in messages:
            if isinstance(message, dict) and message.get('jsonrpc') == '2.0' and message.get('id') == identifier:
                if 'error' in message or not isinstance(message.get('result'), dict):
                    raise PolloError('mcp_rejected')
                return message['result']
        return None

    def _rpc(self, method, params):
        if method not in {'initialize', 'notifications/initialized', 'tools/list', 'tools/call'}:
            raise PolloError('operation_forbidden')
        if method == 'tools/call':
            if (not isinstance(params, dict) or set(params) != {'name', 'arguments'}
                    or not isinstance(params.get('arguments'), dict)
                    or not self._tool_allowed(params.get('name'),params['arguments'])):
                raise PolloError('operation_forbidden')
        identifier = str(uuid.uuid4())
        notification = method == 'notifications/initialized'
        payload = {'jsonrpc': '2.0', 'method': method, 'params': params}
        if not notification:
            payload['id'] = identifier
        response = None
        try:
            response = self.session.post(self.endpoint, json=payload, headers=self.headers,
                                         timeout=(5, 20), allow_redirects=False, stream=True)
            if response.status_code == 401:
                raise PolloError('needs_reconnect')
            if response.status_code not in {200, 202}:
                raise PolloError('mcp_http_error')
            if notification and response.status_code == 202:
                return {}
            if response.status_code != 200:
                raise PolloError('invalid_mcp_response')
            sid = response.headers.get('Mcp-Session-Id')
            if method == 'initialize' and sid:
                if len(sid) > 512 or any(ord(c) < 33 or ord(c) > 126 for c in sid):
                    raise PolloError('invalid_session')
                self.headers['Mcp-Session-Id'] = sid
            content_type = response.headers.get('Content-Type', '').split(';')[0].lower()
            total = 0
            deadline = time.monotonic() + 30
            if content_type == 'text/event-stream':
                event = []
                pending = b''
                for chunk in response.iter_content(chunk_size=8192):
                    total += len(chunk)
                    if total > MAX_BYTES or time.monotonic() > deadline:
                        raise PolloError('mcp_response_limit')
                    pending += chunk
                    while b'\n' in pending:
                        line, pending = pending.split(b'\n', 1)
                        line = line.rstrip(b'\r')
                        if line.startswith(b'data:'):
                            event.append(line[5:].lstrip())
                        if not line and event:
                            result = self._matching(json.loads(b'\n'.join(event)), identifier)
                            event = []
                            if result is not None:
                                return result
            elif content_type == 'application/json':
                parts = []
                for chunk in response.iter_content(chunk_size=8192):
                    total += len(chunk)
                    if total > MAX_BYTES or time.monotonic() > deadline:
                        raise PolloError('mcp_response_limit')
                    parts.append(chunk)
                result = self._matching(json.loads(b''.join(parts)), identifier)
                if result is not None:
                    return result
            raise PolloError('invalid_mcp_response')
        except PolloError:
            raise
        except (requests.RequestException, ValueError):
            raise PolloError('mcp_read_failed') from None
        finally:
            if response is not None:
                response.close()

    def _tool_allowed(self,name,arguments):
        return ((name=='account_status' and not arguments)
                or (name in READ_TOOLS and (name!='list_voices' or arguments.get('source','official')=='official')))

    def catalog(self):
        result = self._rpc('initialize', {'protocolVersion': '2025-03-26', 'capabilities': {},
                           'clientInfo': {'name': 'LocalOS-readonly', 'version': '1'}})
        version = result.get('protocolVersion')
        if version not in VERSIONS:
            raise PolloError('unsupported_protocol')
        self.headers['MCP-Protocol-Version'] = version
        self._rpc('notifications/initialized', {})
        names = set()
        cursor = None
        seen = set()
        for _ in range(20):
            result = self._rpc('tools/list', {'cursor': cursor} if cursor else {})
            entries = result.get('tools')
            if not isinstance(entries, list):
                raise PolloError('invalid_tool_catalog')
            for tool in entries:
                if not isinstance(tool, dict) or not isinstance(tool.get('name'), str):
                    raise PolloError('invalid_tool_catalog')
                names.add(tool['name'])
            cursor = result.get('nextCursor')
            if not cursor:
                self.started = True
                return sorted(names)
            if not isinstance(cursor, str) or cursor in seen:
                raise PolloError('invalid_tool_cursor')
            seen.add(cursor)
        raise PolloError('catalog_page_limit')

    def account(self):
        if not self.started:
            raise PolloError('initialize_required')
        result = self._rpc('tools/call', {'name': 'account_status', 'arguments': {}})
        if result.get('isError'):
            raise PolloError('account_read_failed')
        body = result.get('structuredContent')
        if not isinstance(body, dict):
            contents = result.get('content') or []
            texts = [item.get('text') for item in contents if isinstance(item, dict) and item.get('type') == 'text']
            try:
                body = json.loads(texts[0]) if texts else {}
            except (ValueError, TypeError):
                raise PolloError('invalid_account_response') from None
        if (not isinstance(body, dict) or not isinstance(body.get('credit'), dict)
                or not isinstance(body.get('subscription'), dict)):
            raise PolloError('invalid_account_response')
        balance = body['credit'].get('availableCredits')
        if type(balance) not in {int, float} or not 0 <= balance < 1e12:
            raise PolloError('invalid_account_response')
        return {'available_credits': balance,
                'subscription_active': (body.get('subscription') or {}).get('isActive') is True}

    def read(self, name, arguments):
        """Explicit non-billable discovery/estimate operations; no general dispatch."""
        if not self.started:
            raise PolloError('initialize_required')
        if name not in {'list_models', 'list_creation_commands', 'get_creation_command',
                        'list_voices', 'estimate_generation_cost'}:
            raise PolloError('operation_forbidden')
        if name == 'list_voices' and arguments.get('source', 'official') != 'official':
            raise PolloError('operation_forbidden')
        result = self._rpc('tools/call', {'name': name, 'arguments': arguments})
        if result.get('isError'):
            raise PolloError('discovery_rejected')
        body = result.get('structuredContent')
        if body is None:
            texts = [v.get('text') for v in result.get('content', [])
                     if isinstance(v, dict) and v.get('type') == 'text']
            try:
                body = json.loads(texts[0]) if texts else None
            except (ValueError, TypeError):
                raise PolloError('invalid_discovery_response') from None
        if not isinstance(body, dict):
            raise PolloError('invalid_discovery_response')
        return body
