"""One read-only Yandex connection check in the existing dispatcher cycle."""
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path

from playwright.sync_api import Error

from services.content_publish_notifications import queue_handoff_alert
from .profile import open_profile, ProfileBusy
from .diagnostics import save_cabinet_error
from .yandex import calendar_branch, inspect_branch

DUE = """
    SELECT id, business_id, approval_id, metadata_json->'browser_check' previous
    FROM social_posts
    WHERE business_id = ANY(%s) AND platform='yandex_maps'
      AND approved_at IS NOT NULL AND approval_id IS NOT NULL
      AND content_plan_item_id IS NOT NULL AND scheduled_for <= NOW()
      AND status IN ('approved','queued','needs_manual_publish','needs_supervised_publish')
      AND (metadata_json->'browser_check'->>'approval_id' IS DISTINCT FROM approval_id::text
           OR (metadata_json->'browser_check'->>'retry_at')::timestamptz <= NOW())
    ORDER BY scheduled_for, id LIMIT 1
"""


def enabled_businesses():
    return [value.strip() for value in os.getenv("LOCALOS_YANDEX_PREFLIGHT_BUSINESSES", "").split(",")
            if value.strip()]


def resume_after_login(conn, businesses):
    cursor = conn.cursor()
    cursor.execute("SELECT pg_advisory_xact_lock(91740368)")
    cursor.execute("""
        UPDATE social_posts SET metadata_json=jsonb_set(metadata_json, '{browser_check,retry_at}',
            to_jsonb(NOW()))
        WHERE business_id = ANY(%s) AND platform='yandex_maps'
          AND metadata_json->'browser_check'->>'result'='requires_authorization'
          AND metadata_json->'browser_check'->>'retry_at' IS NULL
    """, (businesses,))
    conn.commit()


def request_recheck(cursor, user_id, post_id):
    from services.social_post_service import _load_post_for_write
    post = _load_post_for_write(cursor, user_id, post_id)
    if post["business_id"] not in enabled_businesses():
        raise ValueError("Проверки кабинета для этого филиала выключены")
    cursor.execute("""
        UPDATE social_posts SET metadata_json=jsonb_set(metadata_json, '{browser_check,retry_at}', to_jsonb(NOW()))
        WHERE id=%s AND business_id=%s AND platform='yandex_maps' AND approved_at IS NOT NULL
          AND approval_id=metadata_json->'browser_check'->>'approval_id' AND scheduled_for <= NOW()
          AND status IN ('approved','queued','needs_manual_publish','needs_supervised_publish')
          AND metadata_json->'browser_check'->>'result' NOT IN ('requires_authorization','form_visible')
          AND metadata_json->'browser_check'->>'retry_at' IS NULL
        RETURNING id
    """, (post_id, post["business_id"]))
    if not cursor.fetchone():
        raise ValueError("Повторная проверка недоступна для текущего состояния задачи")


def run_check(conn, businesses, directory, executable=None):
    cursor = conn.cursor()
    # Multiple dispatcher replicas may share the same database. Keep their checks
    # serialized even if each was mistakenly given a different local volume.
    cursor.execute("SELECT pg_try_advisory_xact_lock(91740368) AS acquired")
    if not cursor.fetchone()["acquired"]:
        conn.rollback()
        return
    cursor.execute("""
        SELECT 1 FROM social_posts WHERE business_id = ANY(%s) AND platform='yandex_maps'
          AND metadata_json->'browser_check'->>'result'='requires_authorization'
          AND metadata_json->'browser_check'->>'retry_at' IS NULL LIMIT 1
    """, (businesses,))
    if cursor.fetchone():
        conn.rollback()
        return
    cursor.execute(DUE, (businesses,))
    row = cursor.fetchone()
    if not row:
        conn.rollback()
        return
    started = datetime.now(timezone.utc)
    post_id, business_id = row["id"], row["business_id"]
    approval_id = str(row["approval_id"])
    previous = row["previous"] or {}
    attempts = 1 + (previous.get("attempts", 0) if previous.get("approval_id") == approval_id else 0)
    screenshot = None
    try:
        branch = calendar_branch(cursor, business_id, post_id)
        with open_profile(directory, executable=executable) as context:
            page = context.new_page()
            status = inspect_branch(page, branch)
            screenshot = save_cabinet_error(page, branch, directory, post_id, approval_id, status)
    except ProfileBusy:
        conn.rollback()
        return
    except ValueError:
        status = "branch_unverified"
    except (OSError, Error):
        status = "browser_or_network_error"

    finished = datetime.now(timezone.utc)
    transient = status in {"provider_unavailable", "browser_or_network_error"}
    retry = finished + timedelta(minutes=5 ** attempts) if transient and attempts < 3 else None
    report = {"result": status, "approval_id": approval_id, "stage": "cabinet_check",
              "started_at": started.isoformat(), "finished_at": finished.isoformat(),
              "attempts": attempts, "retry_at": retry.isoformat() if retry else None}
    if screenshot:
        report["diagnostic_file"] = screenshot
    history = previous.get("history", []) if previous.get("approval_id") == approval_id else []
    report["history"] = [*history[-9:], dict(report)]
    cursor.execute("""
        UPDATE social_posts SET metadata_json=jsonb_set(COALESCE(metadata_json,'{}'::jsonb),
            '{browser_check}', %s::jsonb)
        WHERE id=%s AND business_id=%s AND approval_id=%s AND approved_at IS NOT NULL
          AND platform='yandex_maps' AND scheduled_for <= NOW()
          AND status IN ('approved','queued','needs_manual_publish','needs_supervised_publish')
        RETURNING id
    """, (json.dumps(report), post_id, business_id, row["approval_id"]))
    if cursor.fetchone() and status != "form_visible" and not retry:
        queue_handoff_alert(conn, business_id=business_id,
                            event_key=f"yandex-browser:{post_id}:{approval_id}:{status}",
                            message=f"Проверьте кабинет Яндекс Бизнеса. Задача {post_id}, результат {status}.")
    conn.commit()


def poll():
    businesses = enabled_businesses()
    if not businesses:
        return
    from database_manager import DatabaseManager
    db = DatabaseManager()
    try:
        run_check(db.conn, businesses, Path(os.environ["LOCALOS_YANDEX_PROFILE"]),
                  os.getenv("LOCALOS_CHROMIUM_BINARY"))
    except Exception:
        db.conn.rollback()
        print("[YANDEX_BROWSER] cabinet_check_failed", flush=True)
    finally:
        db.close()
