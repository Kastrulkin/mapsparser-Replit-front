"""One explicitly selected business. Access is enforced by the regular APIs."""
import os
import re


def matches(business_id):
    target = os.getenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "").strip()
    return bool(target and os.getenv("LOCALOS_MAP_WORK_PILOT") == "1" and target == business_id)


def enabled_for(business_id):
    if os.getenv("APP_ENV", "").strip().lower() in {"development", "test", "testing", "local"}:
        return True
    return matches(business_id)


def index_name(path, args):
    business_id = args.get("business_id", "")
    if not matches(business_id) or not re.fullmatch(r"[a-zA-Z0-9_-]{1,96}", business_id):
        return None
    if len(args.getlist("business_id")) != 1:
        return None
    if path == "/login":
        if args.get("tab") != "register" or any(key in args for key in ("registration_pilot", "audit_slug", "journey_token")):
            return None
    elif path == "/checkout/return":
        if not args.get("session_id"):
            return None
    elif path != "/dashboard" and not path.startswith("/dashboard/"):
        return None
    return f"journey-{business_id}.html"
