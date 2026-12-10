"""Focused no-network contracts for the one-post Yandex browser pilot."""

from __future__ import annotations

import hashlib
from datetime import datetime, timedelta, timezone

from services import yandex_browser_publisher
from services.social_posts import approval_binding
from services.social_posts.yandex_schedule import parse_yandex_scheduled_for, yandex_scheduled_is_due


def _post(metadata=None):
    return {"id": "68ba2fb6-607b-4ed0-a5d6-79ed21cdfbb5", "business_id": "edbd961a-273f-4f15-836e-33aacc0aa0e3",
            "platform": "yandex_maps", "publish_mode": "local_supervised_browser", "approval_id": "approved-1",
            "platform_text": "Утверждённый текст", "metadata_json": metadata or {}}


def _snapshot(target):
    post = _post()
    target = dict(target)
    target.setdefault("authorization", {"kind": "superadmin_shared_yandex_profile", "authorized_by": "superadmin-1"})
    value = {"schema": approval_binding.SNAPSHOT_SCHEMA, "approval_id": post["approval_id"],
             "business_id": post["business_id"], "platform": post["platform"], "publish_mode": post["publish_mode"],
             "text_sha256": hashlib.sha256(post["platform_text"].encode()).hexdigest(), "media": [], "binding": target}
    value["hash"] = approval_binding._canonical_hash(value)
    return value


def test_browser_gate_fails_closed_without_explicit_pilot():
    assert approval_binding.snapshot_is_sendable({}, _post()) is False
    assert yandex_browser_publisher._outcome({"publish_outcome": "accepted"})["publish_outcome"] == "uncertain"


def test_serialized_schedule_is_strict_and_utc_aware():
    now = datetime.now(timezone.utc)
    assert yandex_scheduled_is_due((now - timedelta(seconds=1)).isoformat().replace("+00:00", "Z"), now)
    assert not yandex_scheduled_is_due((now + timedelta(seconds=1)).isoformat(), now)
    assert parse_yandex_scheduled_for("2026-12-10T10:00:00") is None
    assert parse_yandex_scheduled_for("not-a-date") is None
    assert parse_yandex_scheduled_for("") is None


def test_browser_binding_allows_observed_online_target_without_invented_address():
    snapshot = _snapshot({"provider": "yandex_maps", "recipient": {"org_id": "243875812972"},
                "sender": {"transport": "server_browser", "profile": "yandex-admin-v1"},
                "target": {"name": "Райдерра", "address": "", "online": True}})
    assert approval_binding.snapshot_is_sendable(snapshot, _post()) is True
    snapshot["binding"]["target"]["online"] = False
    assert approval_binding.snapshot_is_sendable(snapshot, _post()) is False


def test_shared_profile_authority_is_part_of_frozen_binding(monkeypatch):
    snapshot = _snapshot({"provider": "yandex_maps", "recipient": {"org_id": "243875812972"},
                "sender": {"transport": "server_browser", "profile": "yandex-admin-v1"},
                "target": {"name": "Райдерра", "address": "", "online": True}})
    assert approval_binding.snapshot_is_sendable(snapshot, _post()) is True
    snapshot["binding"].pop("authorization")
    snapshot["hash"] = approval_binding._canonical_hash({key: value for key, value in snapshot.items() if key != "hash"})
    assert approval_binding.snapshot_is_sendable(snapshot, _post()) is False
    original = _snapshot({"provider": "yandex_maps", "recipient": {"org_id": "243875812972"},
                "sender": {"transport": "server_browser", "profile": "yandex-admin-v1"},
                "target": {"name": "Райдерра", "address": "", "online": True}})
    changed = dict(original)
    changed["binding"] = {**original["binding"], "authorization": {"kind": "superadmin_shared_yandex_profile", "authorized_by": "other-user"}}
    changed["hash"] = approval_binding._canonical_hash({key: value for key, value in changed.items() if key != "hash"})
    monkeypatch.setattr(approval_binding, "build_approval_snapshot", lambda *_args: original)
    assert approval_binding.current_snapshot_matches(object(), _post(), changed) is False


def test_media_hash_drift_blocks_before_browser_request(monkeypatch):
    data = b"approved"
    snapshot = {"media": [{"asset_id": "asset", "storage_path": "private", "mime_type": "image/png", "content_hash": hashlib.sha256(data).hexdigest()}]}
    monkeypatch.setattr(yandex_browser_publisher, "load_media_file", lambda _path: b"different")
    try:
        yandex_browser_publisher._files(snapshot)
    except ValueError:
        pass
    else:
        raise AssertionError("changed media reached browser payload")


def test_accepted_moderation_receipt_and_ambiguity_are_distinct():
    pending = yandex_browser_publisher._outcome({"publish_outcome": "accepted", "status": "pending_moderation", "provider_post_id": "receipt-1"})
    assert pending["publish_outcome"] == "accepted"
    assert yandex_browser_publisher._outcome({"publish_outcome": "uncertain"})["publish_outcome"] == "uncertain"
    unknown = yandex_browser_publisher._outcome({"publish_outcome": "accepted", "status": "queued", "provider_post_id": "receipt-2"})
    assert unknown["publish_outcome"] == "uncertain"
    missing = yandex_browser_publisher._outcome({"publish_outcome": "accepted", "provider_post_id": "receipt-3"})
    assert missing["publish_outcome"] == "uncertain"


def test_reconcile_uses_reconcile_endpoint_and_never_execute(monkeypatch):
    class Response:
        def read(self):
            return b'{"publish_outcome":"accepted","status":"published","provider_post_id":"receipt"}'

        def close(self):
            return None

    calls = []
    monkeypatch.setattr(yandex_browser_publisher, "_browser_token", lambda: "test")
    monkeypatch.setattr(yandex_browser_publisher.urllib.request, "urlopen", lambda request, timeout: calls.append((request.full_url, request.data)) or Response())
    snapshot = _snapshot({"provider": "yandex_maps", "recipient": {"org_id": "243875812972"},
                "sender": {"transport": "server_browser", "profile": "yandex-admin-v1"},
                "target": {"name": "Райдерра", "address": "", "online": True}})
    result = yandex_browser_publisher.reconcile_yandex_browser_post(_post(), snapshot, "attempt")
    assert result["publish_outcome"] == "accepted"
    assert calls[0][0] == "http://yandex-browser:8096/publication/reconcile"
    assert __import__("json").loads(calls[0][1]) == yandex_browser_publisher._publication_payload(_post(), snapshot, "attempt")


def test_receipt_metadata_is_sanitized():
    result = yandex_browser_publisher._outcome({"publish_outcome": "accepted", "status": "published", "provider_post_id": "receipt", "provider_receipt": {"org_id": "243875812972", "post_id": "73188526", "token": "not-stored"}})
    assert result["metadata_json"]["provider_receipt"] == {"org_id": "243875812972", "post_id": "73188526"}


def test_scheduler_selector_survives_db_cursor_wrapper_without_question_adaptation(monkeypatch):
    from database_manager import DBCursorWrapper
    from services.social_posts import workflow

    class RawCursor:
        def __init__(self):
            self.calls = []

        def execute(self, query, params):
            self.calls.append((query, params))

        def fetchall(self):
            return []

    raw = RawCursor()

    class Connection:
        def cursor(self):
            return DBCursorWrapper(raw)

    class Manager:
        def __init__(self):
            self.conn = Connection()

        def close(self):
            return None

    monkeypatch.setattr(workflow, "DatabaseManager", Manager)
    monkeypatch.setattr(workflow, "ensure_social_post_tables", lambda _cursor: None, raising=False)
    for select in (workflow.dispatch_due_yandex_browser_posts, workflow.reconcile_due_yandex_browser_posts):
        result = select()
        selector, params = raw.calls[-1]
        assert result["picked"] == 0
        assert params == (1,)
        assert "jsonb_typeof(metadata_json->'approval_publish_snapshot')='object'" in selector
        assert "?" not in selector
