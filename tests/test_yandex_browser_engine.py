"""Offline Chromium checks and PostgreSQL queue checks for the preflight release."""
import os
from datetime import datetime, timedelta, timezone

import psycopg2
from psycopg2.extras import RealDictCursor
import pytest

from services.browser_engine.profile import locked_profile, open_profile, ProfileBusy
from services.browser_engine.yandex import Branch, inspect_branch
from services.browser_engine.worker import run_check

BRANCH = Branch("1221240931", "Весёлая расчёска", "Долгоозёрная улица, 14")
FORM = '<aside>Весёлая расчёска<br>Долгоозёрная улица, 14</aside><p>Новая публикация</p><button disabled>Создать</button>'


def test_private_profile_lock(tmp_path):
    with locked_profile(tmp_path):
        with pytest.raises(ProfileBusy), locked_profile(tmp_path):
            pytest.fail("profile acquired twice")
    with locked_profile(tmp_path):
        pass
    tmp_path.chmod(0o755)
    with pytest.raises(PermissionError), locked_profile(tmp_path):
        pytest.fail("profile readable by another user")


def test_chromium_restart_and_cabinet_checks(tmp_path):
    executable = os.getenv("LOCALOS_TEST_CHROMIUM_BINARY")
    if not executable:
        pytest.skip("set LOCALOS_TEST_CHROMIUM_BINARY to run sandboxed Chromium")
    for cycle in range(2):
        with open_profile(tmp_path, executable=executable) as context:
            page = context.new_page()
            context.route("**/*", lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=FORM))
            if cycle == 0:
                context.add_cookies([{"name":"synthetic_test", "value":"fixture", "domain":"yandex.ru",
                                      "path":"/", "expires":datetime.now(timezone.utc).timestamp()+3600}])
            else:
                assert any(c["name"] == "synthetic_test" for c in context.cookies())
            assert inspect_branch(page, BRANCH) == "form_visible"
            assert inspect_branch(page, Branch(BRANCH.org_id, BRANCH.name, "Другой филиал")) == "branch_unverified"
            context.unroute("**/*")
            context.route("**/*", lambda route: route.fulfill(status=401, content_type="text/html", body="sign in"))
            assert inspect_branch(page, BRANCH) == "requires_authorization"
            context.unroute("**/*")
            context.route("**/*", lambda route: route.fulfill(status=503, content_type="text/html", body="unavailable"))
            assert inspect_branch(page, BRANCH) == "provider_unavailable"
            context.unroute("**/*")
            context.route("**/*", lambda route: route.fulfill(content_type="text/html; charset=utf-8",
                          body=FORM.replace("Создать", "Изменённый элемент")))
            assert inspect_branch(page, BRANCH) == "interface_unverified"
            context.unroute("**/*")
            context.route("**/*", lambda route: route.abort("internetdisconnected"))
            assert inspect_branch(page, BRANCH) == "browser_or_network_error"


@pytest.fixture
def database():
    url = os.getenv("LOCALOS_TEST_DATABASE_URL")
    if not url:
        pytest.skip("requires local test PostgreSQL")
    params = psycopg2.extensions.parse_dsn(url)
    assert params.get("host") in {"localhost", "127.0.0.1", "postgres"} and "test" in params["dbname"]
    conn = psycopg2.connect(url, cursor_factory=RealDictCursor)
    try:
        with conn.cursor() as c:
            c.execute("CREATE TEMP TABLE businesses(id text, name text, address text)")
            c.execute("CREATE TEMP TABLE externalbusinessaccounts(business_id text, external_id text, source text, is_active boolean, id text DEFAULT 'account')")
            c.execute("""CREATE TEMP TABLE social_posts(id text, business_id text, platform text,
                content_plan_item_id text, approval_id text, approved_at timestamptz, status text,
                scheduled_for timestamptz, metadata_json jsonb, external_account_id text)""")
            c.execute("INSERT INTO businesses VALUES('b','Весёлая расчёска','Долгоозёрная улица, 14')")
            c.execute("INSERT INTO externalbusinessaccounts VALUES('b','1221240931','yandex_business',true)")
            c.execute("""INSERT INTO social_posts VALUES
                ('due','b','yandex_maps','i','a',NOW(),'queued',NOW()-INTERVAL '3 days','{}'),
                ('future','b','yandex_maps','i','a',NOW(),'queued',NOW()+INTERVAL '1 day','{}'),
                ('draft','b','yandex_maps','i',NULL,NULL,'draft',NOW(),'{}'),
                ('foreign','other','yandex_maps','i','a',NOW(),'queued',NOW(),'{}')""")
        conn.commit()
        yield conn
    finally:
        conn.close()


def test_due_scope_retries_and_alert(database, monkeypatch, tmp_path):
    from contextlib import contextmanager
    from services.browser_engine import worker
    @contextmanager
    def browser(*args, **kwargs):
        class Context:
            def new_page(self):
                return object()
        yield Context()
    alerts = []
    monkeypatch.setattr(worker, "open_profile", browser)
    monkeypatch.setattr(worker, "inspect_branch", lambda page, branch: "provider_unavailable")
    monkeypatch.setattr(worker, "queue_handoff_alert", lambda conn, **kw: alerts.append(kw))
    for attempt in range(1, 4):
        run_check(database, ["b"], tmp_path)
        with database.cursor() as c:
            c.execute("SELECT id,status,metadata_json->'browser_check' report FROM social_posts WHERE metadata_json <> '{}'")
            row, = c.fetchall()
            assert (row["id"], row["status"]) == ("due", "queued")
            report = row["report"]
            assert report["attempts"] == attempt
            if attempt < 3:
                assert datetime.fromisoformat(report["retry_at"]) > datetime.now(timezone.utc) + timedelta(minutes=4)
                run_check(database, ["b"], tmp_path)
                c.execute("""UPDATE social_posts SET metadata_json=jsonb_set(metadata_json,'{browser_check,retry_at}',
                    to_jsonb((NOW()-INTERVAL '1 minute')::text)) WHERE id='due'""")
                database.commit()
    run_check(database, ["b"], tmp_path)
    assert len(alerts) == 1


def test_offline_text_and_photo_rehearsal(tmp_path):
    from services.browser_engine.preview import rehearse
    executable = os.getenv("LOCALOS_TEST_CHROMIUM_BINARY")
    if not executable:
        pytest.skip("set LOCALOS_TEST_CHROMIUM_BINARY")
    import base64
    photo = {"name":"approved.png", "mimeType":"image/png",
             "buffer":base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==")}
    text = "  Утверждённый текст\n\nВторой абзац.  "
    fixture = FORM.replace('<button disabled>Создать</button>', """
        <textarea placeholder="Расскажите о событиях, акциях и новостях — они появятся в карточке организации"></textarea>
        <input type=file hidden onchange="document.querySelector('output').textContent='1 / 4'">
        <button onclick="document.querySelector('input').click()">Добавить</button><output>0 / 4</output>
        <button onclick="document.title='SENT'">Создать</button>""")
    with open_profile(tmp_path, executable=executable) as context:
        context.route("**/*", lambda route: route.fulfill(content_type="text/html; charset=utf-8", body=fixture))
        page = context.new_page()
        for files in ([], [photo]):
            assert rehearse(page, BRANCH, text, files) == "preview_ready"
            assert page.title() != "SENT"
            assert page.locator("textarea").input_value() == text
            assert page.locator("input").evaluate("(e) => e.files.length") == len(files)


def test_login_pause_survives_worker_restart_and_resumes(database, monkeypatch, tmp_path):
    from unittest.mock import MagicMock
    from services.browser_engine import worker
    browser = MagicMock()
    monkeypatch.setattr(worker, "open_profile", browser)
    monkeypatch.setattr(worker, "queue_handoff_alert", MagicMock())
    check = MagicMock(side_effect=["requires_authorization", "form_visible", "form_visible"])
    monkeypatch.setattr(worker, "inspect_branch", check)
    run_check(database, ["b"], tmp_path)
    with database.cursor() as c:
        c.execute("UPDATE social_posts SET scheduled_for=NOW() WHERE id='future'")
        database.commit()
    run_check(database, ["b"], tmp_path)
    assert check.call_count == 1
    worker.resume_after_login(database, ["b"])
    for _ in range(3):
        run_check(database, ["b"], tmp_path)
    assert check.call_count == 3
    with database.cursor() as c:
        c.execute("""SELECT id FROM social_posts
            WHERE metadata_json->'browser_check'->>'result'='form_visible' ORDER BY id""")
        assert [r["id"] for r in c.fetchall()] == ["due", "future"]


def test_preview_rejects_modified_approval_or_photo(database, monkeypatch):
    import hashlib
    from psycopg2.extras import Json
    from services import social_post_service
    from services.browser_engine import preview
    from services.content_editorial_quality import review_content_text
    photo = {"id": "test-img", "content_hash": hashlib.sha256(b"test bytes").hexdigest(),
             "storage_path": "private-file", "asset_version": 1, "mime_type": "image/png"}
    monkeypatch.setattr(social_post_service, "_strict_selected_media_assets", lambda *a, **k: [photo])
    monkeypatch.setattr(preview, "load_media_file", lambda path: b"test bytes")
    text = "Открыто катание с 9 утра."
    with database.cursor() as c:
        c.execute("ALTER TABLE social_posts ADD platform_text text")
        c.execute("UPDATE social_posts SET platform_text=%s WHERE id='due' RETURNING *", (text,))
        post = c.fetchone()
        metadata = review_content_text(text, source_text=text, platform="yandex_maps")
        metadata["yandex_browser_approval"] = preview.approval_package(c, post, post["approval_id"])
        assert "storage_path" not in metadata["yandex_browser_approval"]["photos"][0]
        c.execute("UPDATE social_posts SET metadata_json=%s WHERE id='due'", (Json(metadata),))
        branch, approved_text, files = preview.load_preview(c, "b", "due")
        assert (branch.org_id, approved_text, files[0]["buffer"]) == (BRANCH.org_id, text, b"test bytes")
        monkeypatch.setattr(preview, "load_media_file", lambda path: b"replaced")
        with pytest.raises(ValueError, match="approved_photo_unavailable"):
            preview.load_preview(c, "b", "due")
        c.execute("UPDATE social_posts SET platform_text=platform_text || ' ' WHERE id='due'")
        with pytest.raises(ValueError, match="approval_or_media_changed"):
            preview.load_preview(c, "b", "due")
        c.execute("UPDATE social_posts SET platform_text=%s WHERE id='due'", (text,))
        c.execute("UPDATE externalbusinessaccounts SET external_id='99'")
        with pytest.raises(ValueError, match="approval_or_media_changed"):
            preview.load_preview(c, "b", "due")


def test_private_error_evidence(tmp_path):
    from unittest.mock import MagicMock
    from services.browser_engine.diagnostics import save_cabinet_error
    page = MagicMock()
    page.url = BRANCH.cabinet
    page.screenshot.return_value = b"fixture"
    assert save_cabinet_error(page, BRANCH, tmp_path, "id", "a", "requires_authorization") is None
    page.screenshot.assert_not_called()
    filename = save_cabinet_error(page, BRANCH, tmp_path, "id", "a", "interface_unverified")
    path = tmp_path / "localos-diagnostics" / filename
    assert path.read_bytes() == b"fixture"
    assert path.stat().st_mode & 0o777 == 0o600
    assert path.parent.stat().st_mode & 0o777 == 0o700


def test_relaunch_after_chromium_crash(tmp_path):
    from playwright.sync_api import Error
    executable = os.getenv("LOCALOS_TEST_CHROMIUM_BINARY")
    if not executable:
        pytest.skip("set LOCALOS_TEST_CHROMIUM_BINARY")
    with pytest.raises(Error):
        with open_profile(tmp_path, executable=executable) as context:
            import signal
            from pathlib import Path
            page = context.new_page()
            profile_arg = f"--user-data-dir={tmp_path}".encode()
            candidates = []
            for entry in Path("/proc").glob("[0-9]*/cmdline"):
                try:
                    args = entry.read_bytes().split(b"\0")
                except OSError:
                    continue
                if profile_arg in args and not any(arg.startswith(b"--type=") for arg in args):
                    candidates.append(int(entry.parent.name))
            process_id, = candidates
            os.kill(process_id, signal.SIGKILL)
            page.get_by_text("Waiting for browser disconnect").wait_for(timeout=5000)
    with open_profile(tmp_path, executable=executable) as context:
        page = context.new_page()
        page.set_content("<h1>После перезапуска</h1>")
        assert page.get_by_role("heading").inner_text() == "После перезапуска"


def test_recheck_respects_write_access_and_cannot_clear_auth_pause(database, monkeypatch):
    from unittest.mock import Mock
    from services import social_post_service
    from services.browser_engine.worker import request_recheck
    access = Mock(side_effect=PermissionError)
    monkeypatch.setattr(social_post_service, "_load_post_for_write", access)
    monkeypatch.setenv("LOCALOS_YANDEX_PREFLIGHT_BUSINESSES", "b")
    with database.cursor() as c:
        with pytest.raises(PermissionError):
            request_recheck(c, "observer", "due")
        access.side_effect = None
        access.return_value = {"business_id": "b"}
        c.execute("""UPDATE social_posts SET metadata_json='{"browser_check":{"result":"requires_authorization","approval_id":"a"}}'
                     WHERE id='due'""")
        with pytest.raises(ValueError):
            request_recheck(c, "writer", "due")
        c.execute("""UPDATE social_posts SET metadata_json='{"browser_check":{"result":"branch_unverified","approval_id":"a"}}'
                     WHERE id='due'""")
        request_recheck(c, "writer", "due")
        with pytest.raises(ValueError):
            request_recheck(c, "writer", "due")
        c.execute("SELECT status,metadata_json->'browser_check' report FROM social_posts WHERE id='due'")
        result = c.fetchone()
        assert result["status"] == "queued" and result["report"]["retry_at"]
