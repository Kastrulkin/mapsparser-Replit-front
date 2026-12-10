import json

import pytest

from services.browser_engine.read_history import collect_authenticated_history


ORG = "243875812972"


def _html(items, total, limit=10, offset=0):
    return '<script>window.__PRELOAD_DATA = ' + json.dumps({"initialState": {"edit": {"posts": {"items": items, "pager": {"total": total, "limit": limit, "offset": offset}}}}}) + '</script>'


def _item(identifier):
    return {"id": str(identifier), "permanent_id": ORG, "content": "post" + str(identifier)}


class Response:
    def __init__(self, url, body, status=200):
        self.url, self.status = url, status
        self.headers = {"content-type": "text/html; charset=utf-8"}
        self._body = body.encode()

    def body(self):
        return self._body


def test_authenticated_history_rejects_redirect_and_duplicates():
    class Request:
        def get(self, url, **kwargs):
            return Response("https://passport.yandex.ru/", _html([], 0), 302)
    with pytest.raises(ValueError, match="unavailable"):
        collect_authenticated_history(type("Context", (), {"request": Request()})(), ORG)

    class Duplicate:
        def get(self, url, **kwargs):
            return Response(url, _html([_item(1), _item(1)], 2))
    with pytest.raises(ValueError, match="duplicate"):
        collect_authenticated_history(type("Context", (), {"request": Duplicate()})(), ORG)


def test_authenticated_history_bounded_and_complete():
    class Request:
        def get(self, url, **kwargs):
            assert kwargs == {"timeout": 25000, "max_redirects": 0}
            return Response(url, _html([_item(1)], 1))
    result = collect_authenticated_history(type("Context", (), {"request": Request()})(), ORG)
    assert [item["id"] for item in result] == ["1"]


def test_actual_nested_pager_scans_all_pages_and_rejects_offset_change():
    first = [_item(value) for value in range(1, 11)]
    second = [_item(value) for value in range(11, 19)]
    class Request:
        def get(self, url, **kwargs):
            return Response(url, _html(first, 18, 10, 0) if "?page=" not in url else _html(second, 18, 10, 10))
    assert len(collect_authenticated_history(type("Context", (), {"request": Request()})(), ORG)) == 18

    class BadOffset:
        def get(self, url, **kwargs):
            return Response(url, _html(first, 18, 10, 0) if "?page=" not in url else _html(second, 18, 10, 0))
    with pytest.raises(ValueError, match="pager_invalid"):
        collect_authenticated_history(type("Context", (), {"request": BadOffset()})(), ORG)


def test_missing_state_and_max_limit_fail_closed():
    class Missing:
        def get(self, url, **kwargs):
            return Response(url, "<html>missing</html>")
    with pytest.raises(ValueError, match="state_unavailable"):
        collect_authenticated_history(type("Context", (), {"request": Missing()})(), ORG)

    class TooMany:
        def get(self, url, **kwargs):
            return Response(url, _html([], 201, 10, 0))
    with pytest.raises(ValueError, match="limit"):
        collect_authenticated_history(type("Context", (), {"request": TooMany()})(), ORG)
