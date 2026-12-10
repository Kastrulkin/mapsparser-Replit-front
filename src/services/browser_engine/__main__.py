"""Operator CLI in the same service account and persistent volume as Chromium."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import Error
from .profile import open_profile, ProfileBusy
from .yandex import calendar_branch, connected_branch, inspect_branch


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=("login", "check", "dry-run"))
    parser.add_argument("--business-id", required=True)
    parser.add_argument("--post-id")
    args = parser.parse_args()
    if args.action == "dry-run" and not args.post_id:
        parser.error("--post-id is required for dry-run")
    from database_manager import DatabaseManager
    db = DatabaseManager()
    try:
        if args.action == "dry-run":
            from .preview import load_preview, rehearse
            db.conn.cursor().execute("SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY")
            branch, text, files = load_preview(db.conn.cursor(), args.business_id, args.post_id)
        elif args.post_id:
            branch = calendar_branch(db.conn.cursor(), args.business_id, args.post_id)
        else:
            branch = connected_branch(db.conn.cursor(), args.business_id)
    finally:
        db.close()
    directory = Path(os.environ["LOCALOS_YANDEX_PROFILE"])
    with open_profile(directory, headed=args.action == "login",
                      executable=os.getenv("LOCALOS_CHROMIUM_BINARY")) as context:
        page = context.new_page()
        if args.action == "login":
            page.goto(branch.cabinet, wait_until="domcontentloaded")
            input("Завершите вход в Chromium и нажмите Enter здесь: ")
        status = rehearse(page, branch, text, files) if args.action == "dry-run" else inspect_branch(page, branch)
        if args.action == "login" and status == "form_visible":
            from .worker import enabled_businesses, resume_after_login
            with DatabaseManager() as db:
                resume_after_login(db.conn, enabled_businesses())
    print(json.dumps({"business_id": args.business_id, "post_id": args.post_id,
                      "organization_id": branch.org_id, "stage": args.action, "result": status}))
    return 0 if status in {"form_visible", "preview_ready"} else 1


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except ProfileBusy:
        raise SystemExit("profile_in_use")
    except PermissionError:
        raise SystemExit("profile_access_denied")
    except (ValueError, KeyError):
        raise SystemExit("calendar_or_configuration_unverified")
    except (Error, OSError):
        raise SystemExit("browser_or_network_unavailable")
    except Exception:
        raise SystemExit("preflight_failed")
