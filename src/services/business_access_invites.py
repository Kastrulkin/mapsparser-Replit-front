"""Issue and redeem a business member invitation without sharing an account."""
import hashlib
import os
import re
import secrets
import uuid
from urllib.parse import urlencode

from auth_system import CONSENT_VERSION
from core.email_delivery import build_password_setup_link
from services import business_team_management
from services.business_chat_changes import row
from services.business_permissions import load_actor, require_permission
from services.max_webapp_auth import max_enabled

INVITE_PREFIX = "cabinet_"
INVITE_ERROR = "Приглашение недействительно, истекло или уже использовано. Попросите новую ссылку."
ROLES = ("viewer", "manager")


def _token_hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def _channel_url(channel, token):
    if channel == "max":
        name = os.getenv("MAX_BOT_USERNAME", "").strip().removeprefix("@")
        if not max_enabled():
            raise ValueError("MAX сейчас недоступен. Выберите Telegram или почту.")
        base, option = "https://max.ru/", "startapp"
    else:
        name = os.getenv("TELEGRAM_BOT_USERNAME", "LocalOspro_bot").strip().removeprefix("@")
        base, option = "https://t.me/", "start"
    if not re.fullmatch(r"[a-zA-Z0-9_]{3,64}", name):
        raise ValueError("Имя бота для этого канала не настроено.")
    return base + name + "?" + urlencode({option: INVITE_PREFIX + token})


def issue(cursor, *, business_id, actor_id, data):
    channel = data.get("channel")
    role = data.get("role", "viewer")
    name = data.get("name")
    if channel not in ("email", "telegram", "max") or role not in ROLES:
        raise ValueError("Выберите способ входа и уровень доступа.")
    if not isinstance(name, str) or not name.strip() or len(name.strip()) > 120:
        raise ValueError("Укажите имя получателя.")
    name = name.strip()
    actor = load_actor(cursor, actor_id)
    require_permission(cursor, business_id, actor, "team.manage")
    cursor.execute("SELECT id FROM businesses WHERE id=%s AND is_active IS NOT FALSE", (business_id,))
    if not cursor.fetchone():
        raise ValueError("Кабинет недоступен.")
    invite_id = str(uuid.uuid4())
    if channel == "email":
        return _issue_email(cursor, business_id, actor_id, invite_id, data.get("email"), name, role)

    token = secrets.token_urlsafe(32)
    url = _channel_url(channel, token)
    cursor.execute("""
        INSERT INTO business_access_invites
            (id, business_id, created_by_user_id, token_hash, channel, role, recipient_name, expires_at)
        VALUES (%s,%s,%s,%s,%s,%s,%s,NOW()+INTERVAL '7 days')
        RETURNING expires_at
    """, (invite_id, business_id, actor_id, _token_hash(token), channel, role, name))
    expires_at = row(cursor, cursor.fetchone())["expires_at"]
    return {"id": invite_id, "url": url, "channel": channel, "expires_at": expires_at.isoformat()}


def _issue_email(cursor, business_id, actor_id, action_id, email, name, role):
    payload = business_team_management.prepare(cursor, business_id, actor_id, {
        "email": email, "name": name, "role": role, "send_invitation": False,
    })
    for membership in payload["before_memberships"]:
        if membership.get("status") == "active" and membership.get("role") != role:
            raise ValueError("У получателя уже есть доступ. Измените роль отдельно в команде.")
    result = business_team_management.apply(cursor, business_id, actor_id, payload, action_id)
    cursor.execute("SELECT password_hash, verification_token FROM users WHERE id=%s", (result["user_id"],))
    account = row(cursor, cursor.fetchone())
    if account.get("password_hash"):
        url = os.getenv("PUBLIC_APP_URL", "https://localos.pro").rstrip("/") + "/login"
    else:
        token = account.get("verification_token") or secrets.token_urlsafe(32)
        if not account.get("verification_token"):
            cursor.execute("UPDATE users SET verification_token=%s, updated_at=NOW() WHERE id=%s", (token, result["user_id"]))
        url = build_password_setup_link(payload["email"], token, private_fragment=True)
    return {"url": url, "channel": "email"}


def revoke(cursor, *, business_id, actor_id, invite_id):
    require_permission(cursor, business_id, load_actor(cursor, actor_id), "team.manage")
    cursor.execute("""
        UPDATE business_access_invites SET revoked_at=NOW()
        WHERE id=%s AND business_id=%s AND redeemed_at IS NULL AND revoked_at IS NULL
        RETURNING id
    """, (invite_id, business_id))
    return bool(cursor.fetchone())


def _identity_account(cursor, channel, external_id):
    if channel == "max":
        cursor.execute("""
            SELECT u.id, u.is_active, m.revoked_at FROM max_identities m
            JOIN users u ON u.id=m.user_id WHERE m.max_id=%s FOR UPDATE OF m,u
        """, (external_id,))
    else:
        cursor.execute("SELECT id,is_active FROM users WHERE telegram_id=%s FOR UPDATE", (external_id,))
    account = row(cursor, cursor.fetchone())
    if account and (account.get("is_active") is False or account.get("revoked_at")):
        raise ValueError("Аккаунт недоступен. Обратитесь к администратору.")
    return account


def _create_account(cursor, channel, external_id, name):
    user_id = str(uuid.uuid4())
    cursor.execute("""
        INSERT INTO users (id,name,is_active,personal_data_consent_at,personal_data_consent_version,
                           privacy_accepted_at,terms_accepted_at)
        VALUES (%s,%s,TRUE,NOW(),%s,NOW(),NOW())
    """, (user_id,name,CONSENT_VERSION))
    if channel == "max":
        cursor.execute("INSERT INTO max_identities (max_id,user_id) VALUES (%s,%s)", (external_id,user_id))
    else:
        cursor.execute("UPDATE users SET telegram_id=%s WHERE id=%s", (external_id,user_id))
    return user_id


def redeem(cursor, *, channel, start, external_id):
    if channel not in ("telegram", "max") or not re.fullmatch(r"[1-9][0-9]{0,20}", str(external_id)):
        raise ValueError(INVITE_ERROR)
    if not isinstance(start, str) or not re.fullmatch(INVITE_PREFIX + r"[A-Za-z0-9_-]{43}", start):
        raise ValueError(INVITE_ERROR)
    cursor.execute("""
        SELECT i.id,i.business_id,i.created_by_user_id,i.role,i.recipient_name,i.redeemed_user_id,
               b.name AS business_name,b.owner_id
        FROM business_access_invites i JOIN businesses b ON b.id=i.business_id
        WHERE i.token_hash=%s AND i.channel=%s
          AND i.revoked_at IS NULL AND i.expires_at>NOW() AND b.is_active IS NOT FALSE
        FOR UPDATE OF i
    """, (_token_hash(start.removeprefix(INVITE_PREFIX)), channel))
    invite = row(cursor, cursor.fetchone())
    if not invite:
        raise ValueError(INVITE_ERROR)
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (f"{channel}-link-id:{external_id}",))
    account = _identity_account(cursor, channel, external_id)
    user_id = account.get("id")
    if invite.get("redeemed_user_id") and invite["redeemed_user_id"] != user_id:
        raise ValueError(INVITE_ERROR)

    if not invite.get("redeemed_user_id"):
        require_permission(cursor, invite["business_id"], load_actor(cursor, invite["created_by_user_id"]), "team.manage")
        if not user_id:
            user_id = _create_account(cursor, channel, external_id, invite["recipient_name"])
        if invite["owner_id"] != user_id:
            cursor.execute("""
                INSERT INTO business_members
                    (id,business_id,user_id,role,status,created_by_user_id)
                VALUES (%s,%s,%s,%s,'active',%s)
                ON CONFLICT (business_id,user_id) DO NOTHING
            """, (str(uuid.uuid4()), invite["business_id"], user_id, invite["role"], invite["created_by_user_id"]))
        cursor.execute("""
            UPDATE business_access_invites SET redeemed_user_id=%s, redeemed_at=NOW() WHERE id=%s
        """, (user_id, invite["id"]))
    if invite["owner_id"] != user_id:
        cursor.execute("SELECT 1 FROM business_members WHERE business_id=%s AND user_id=%s AND status='active'", (invite["business_id"],user_id))
        if not cursor.fetchone():
            raise ValueError("Доступ к кабинету отозван. Обратитесь к администратору.")
    return {"user_id": user_id, "business_id": invite["business_id"], "business_name": invite["business_name"]}
