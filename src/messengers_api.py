#!/usr/bin/env python3
"""
API endpoints для ChatGPT интеграции
- Регистрация с созданием бизнеса
- Обновление профиля бизнеса
- Подключение Telegram/WhatsApp
- Определение часового пояса
"""
from flask import Blueprint, current_app, request, jsonify
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from database_manager import DatabaseManager, get_db_connection
from auth_system import CONSENT_VERSION, verify_session
from core.email_delivery import send_verification_email
from subscription_manager import get_capability_access
from timezone_utils import get_timezone_from_address
from core.telegram_token_store import (
    decode_telegram_bot_token,
    encode_telegram_bot_token,
    mask_telegram_bot_token,
)
from core.telegram_network import telegram_urlopen
from core.channel_router import (
    load_business_channel_context,
    build_channel_statuses,
    get_routing_plan,
    dispatch_with_routing,
)
from services.lead_journey_service import JourneyError, journey_enabled, load_public_journey, reserve_journey
from services import registration_business_lookup
import uuid
import json
from datetime import datetime, timedelta

messengers_bp = Blueprint('messengers', __name__)


@messengers_bp.before_request
def require_chat_capability():
    protected_endpoints = {
        'messengers.connect_telegram',
        'messengers.telegram_bot_status',
        'messengers.telegram_bot_publish_target_probe',
        'messengers.channels_status',
        'messengers.channels_test_send',
        'messengers.verify_whatsapp',
    }
    if request.endpoint not in protected_endpoints or request.method == 'OPTIONS':
        return None
    user_data = require_auth()
    if not user_data:
        return jsonify({"error": "Требуется авторизация"}), 401
    payload = request.get_json(silent=True) or {}
    business_id = str(payload.get('business_id') or request.args.get('business_id') or '').strip()
    if not business_id:
        return None
    access = get_capability_access(business_id, 'chats', bool(user_data.get('is_superadmin')))
    if access.get('allowed'):
        return None
    return jsonify({"success": False, "error": "payment_required", **access, "return_to": request.full_path.rstrip('?')}), 402


def _row_get(row, key, index=0, default=None):
    if row is None:
        return default
    if isinstance(row, dict):
        return row.get(key, default)
    try:
        return row[index]
    except Exception:
        return default

def require_auth():
    """Проверка авторизации"""
    auth_header = request.headers.get('Authorization')
    if not auth_header or not auth_header.startswith('Bearer '):
        return None
    token = auth_header.split(' ')[1]
    user_data = verify_session(token)
    return user_data

def _looks_like_url(value: str) -> bool:
    text = str(value or '').strip().lower()
    if not text:
        return False
    return (
        '://' in text
        or text.startswith('www.')
        or 'maps.app.goo.gl' in text
        or 'yandex.' in text
        or '2gis.' in text
        or 'google.com/maps' in text
        or 'maps.apple.com' in text
    )


def _row_to_dict(row):
    if not row:
        return {}
    if isinstance(row, dict):
        return dict(row)
    if hasattr(row, 'keys'):
        return {key: row[key] for key in row.keys()}
    return {}


def _telegram_bot_api_request(bot_token: str, method: str, params: dict | None = None) -> dict:
    token = str(bot_token or "").strip()
    if not token:
        return {"ok": False, "status": "missing_token", "error": "Telegram bot token is empty"}
    query = urllib.parse.urlencode(params or {})
    suffix = f"?{query}" if query else ""
    req = urllib.request.Request(f"https://api.telegram.org/bot{token}/{method}{suffix}", method="GET")
    try:
        resp = telegram_urlopen(req, timeout=10)
        try:
            body = resp.read().decode("utf-8", errors="ignore")
            parsed = json.loads(body or "{}")
            status_code = int(getattr(resp, "status", 500))
        finally:
            resp.close()
    except urllib.error.HTTPError:
        error = sys.exc_info()[1]
        body = ""
        try:
            body = error.read().decode("utf-8", errors="ignore")
        except Exception:
            body = str(error)
        return {
            "ok": False,
            "status": "telegram_http_error",
            "status_code": int(getattr(error, "code", 0) or 0),
            "error": body or str(error),
        }
    except (urllib.error.URLError, TimeoutError):
        error = sys.exc_info()[1]
        return {"ok": False, "status": "telegram_network_error", "error": str(error)}
    except Exception:
        error = sys.exc_info()[1]
        return {"ok": False, "status": "telegram_probe_error", "error": str(error)}
    if 200 <= status_code < 300 and bool(parsed.get("ok")):
        return {"ok": True, "status": "ok", "result": parsed.get("result") or {}}
    return {
        "ok": False,
        "status": "telegram_api_error",
        "status_code": status_code,
        "error": str(parsed.get("description") or body or "Telegram API error"),
        "result": parsed.get("result") or {},
    }


def _telegram_publish_target_probe(bot_token: str, chat_id: str) -> dict:
    clean_chat_id = str(chat_id or "").strip()
    if not str(bot_token or "").strip() or not clean_chat_id:
        missing = []
        if not str(bot_token or "").strip():
            missing.append("telegram_bot_token")
        if not clean_chat_id:
            missing.append("telegram_chat_id")
        return _telegram_publish_target_probe_payload(
            "missing_settings",
            False,
            missing,
            {},
            {},
            {},
        )
    get_me = _telegram_bot_api_request(bot_token, "getMe")
    if not bool(get_me.get("ok")):
        return _telegram_publish_target_probe_payload("bot_probe_failed", False, [], get_me, {}, {})
    bot_id = str((get_me.get("result") or {}).get("id") or "").strip()
    get_chat = _telegram_bot_api_request(bot_token, "getChat", {"chat_id": clean_chat_id})
    if not bool(get_chat.get("ok")):
        return _telegram_publish_target_probe_payload("chat_probe_failed", False, [], get_me, get_chat, {})
    member_probe = {}
    if bot_id:
        member_probe = _telegram_bot_api_request(
            bot_token,
            "getChatMember",
            {"chat_id": clean_chat_id, "user_id": bot_id},
        )
    member = member_probe.get("result") if isinstance(member_probe.get("result"), dict) else {}
    member_status = str(member.get("status") or "").strip()
    can_post = bool(member.get("can_post_messages"))
    chat = get_chat.get("result") if isinstance(get_chat.get("result"), dict) else {}
    chat_type = str(chat.get("type") or "").strip()
    if member_status in {"creator", "administrator"} and (can_post or chat_type != "channel"):
        status = "ready"
        ready = True
    elif chat_type in {"group", "supergroup"} and member_status in {"member", "creator", "administrator"}:
        status = "ready"
        ready = True
    elif member_probe and not bool(member_probe.get("ok")):
        status = "permission_probe_failed"
        ready = False
    else:
        status = "missing_publish_permission"
        ready = False
    return _telegram_publish_target_probe_payload(status, ready, [], get_me, get_chat, member_probe)


def _resolve_telegram_publish_probe_token(token_raw: str | None) -> dict:
    business_token = decode_telegram_bot_token(token_raw)
    if business_token:
        return {
            "bot_token": business_token,
            "token_source": "business_bot",
            "token_label_ru": "бот бизнеса",
            "token_label_en": "business bot",
        }
    global_token = str(os.getenv("TELEGRAM_BOT_TOKEN") or "").strip()
    if global_token:
        return {
            "bot_token": global_token,
            "token_source": "global_owner_bot",
            "token_label_ru": "глобальный бот LocalOS",
            "token_label_en": "global LocalOS bot",
        }
    return {
        "bot_token": "",
        "token_source": "missing",
        "token_label_ru": "бот не найден",
        "token_label_en": "bot not found",
    }


def _telegram_publish_target_probe_payload(
    status: str,
    ready: bool,
    missing_fields: list[str],
    get_me: dict,
    get_chat: dict,
    member_probe: dict,
) -> dict:
    checks = [
        _telegram_probe_check(
            "telegram_bot_token",
            bool(get_me.get("ok")),
            "Бот отвечает",
            "Bot responds",
            "getMe прошёл" if get_me.get("ok") else _telegram_probe_error_text(get_me, "Добавьте или обновите bot token."),
            "getMe passed" if get_me.get("ok") else _telegram_probe_error_text(get_me, "Add or refresh the bot token."),
        ),
        _telegram_probe_check(
            "telegram_chat_id",
            bool(get_chat.get("ok")),
            "Цель публикации доступна",
            "Publish target is reachable",
            "getChat прошёл" if get_chat.get("ok") else _telegram_probe_error_text(get_chat, "Укажите chat_id канала или чата."),
            "getChat passed" if get_chat.get("ok") else _telegram_probe_error_text(get_chat, "Set the channel or chat chat_id."),
        ),
        _telegram_probe_check(
            "telegram_publish_permission",
            bool(ready),
            "Право писать в цель",
            "Permission to write",
            _telegram_publish_target_probe_permission_detail(status, True),
            _telegram_publish_target_probe_permission_detail(status, False),
        ),
    ]
    return {
        "schema": "localos_telegram_publish_target_probe_v1",
        "ready": bool(ready),
        "status": str(status or "").strip(),
        "missing_fields": missing_fields,
        "checks": checks,
        "message_ru": _telegram_publish_target_probe_message(status, ready, True),
        "message_en": _telegram_publish_target_probe_message(status, ready, False),
        "next_action_ru": _telegram_publish_target_probe_next_action(status, True),
        "next_action_en": _telegram_publish_target_probe_next_action(status, False),
        "external_post_published": False,
        "social_post_published": False,
        "proof_kind": "telegram_publish_target_probe",
        "target_evidence": _telegram_publish_target_evidence(status, ready, get_me, get_chat, member_probe),
        "target_summary_ru": _telegram_publish_target_summary(status, ready, get_me, get_chat, member_probe, True),
        "target_summary_en": _telegram_publish_target_summary(status, ready, get_me, get_chat, member_probe, False),
        "send_message_performed": False,
    }


def _telegram_publish_target_evidence(
    status: str,
    ready: bool,
    get_me: dict,
    get_chat: dict,
    member_probe: dict,
) -> dict:
    bot = get_me.get("result") if isinstance(get_me.get("result"), dict) else {}
    chat = get_chat.get("result") if isinstance(get_chat.get("result"), dict) else {}
    member = member_probe.get("result") if isinstance(member_probe.get("result"), dict) else {}
    chat_title = str(chat.get("title") or chat.get("first_name") or chat.get("username") or "").strip()
    chat_username = str(chat.get("username") or "").strip()
    bot_username = str(bot.get("username") or "").strip()
    return {
        "schema": "localos_telegram_publish_target_evidence_v1",
        "ready": bool(ready),
        "status": str(status or "").strip(),
        "read_only": True,
        "external_post_published": False,
        "send_message_performed": False,
        "bot": {
            "id": str(bot.get("id") or "").strip(),
            "username": bot_username,
            "display_name": str(bot.get("first_name") or bot_username or "").strip(),
        },
        "target": {
            "id": str(chat.get("id") or "").strip(),
            "type": str(chat.get("type") or "").strip(),
            "title": chat_title,
            "username": chat_username,
            "display_name": chat_title or (f"@{chat_username}" if chat_username else ""),
        },
        "permission": {
            "member_status": str(member.get("status") or "").strip(),
            "can_post_messages": bool(member.get("can_post_messages")),
            "probe_ok": bool(member_probe.get("ok")),
            "publish_allowed": bool(ready),
        },
        "not_a_phone_target": True,
    }


def _telegram_publish_target_summary(
    status: str,
    ready: bool,
    get_me: dict,
    get_chat: dict,
    member_probe: dict,
    is_ru: bool,
) -> str:
    evidence = _telegram_publish_target_evidence(status, ready, get_me, get_chat, member_probe)
    bot_username = str((evidence.get("bot") or {}).get("username") or "").strip()
    target = evidence.get("target") if isinstance(evidence.get("target"), dict) else {}
    target_name = str(target.get("display_name") or target.get("id") or "").strip()
    target_type = str(target.get("type") or "").strip()
    if ready:
        if is_ru:
            return f"Бот @{bot_username or 'unknown'} может писать в {target_type or 'chat'} {target_name or 'без названия'}."
        return f"Bot @{bot_username or 'unknown'} can write to {target_type or 'chat'} {target_name or 'untitled'}."
    if status == "missing_settings":
        return (
            "Для Telegram-поста нужен chat_id канала/группы/чата; номер телефона сам по себе не является целью публикации."
            if is_ru
            else "A Telegram post needs a channel/group/chat chat_id; a phone number alone is not a publish target."
        )
    if target_name:
        return (
            f"Цель {target_name} найдена, но право публикации не подтверждено."
            if is_ru
            else f"Target {target_name} is reachable, but publishing permission is not confirmed."
        )
    return (
        "Цель Telegram не подтверждена read-only проверкой."
        if is_ru
        else "Telegram target was not confirmed by the read-only check."
    )


def _telegram_probe_check(
    key: str,
    ok: bool,
    label_ru: str,
    label_en: str,
    detail_ru: str,
    detail_en: str,
) -> dict:
    return {
        "key": key,
        "ok": bool(ok),
        "state": "ok" if ok else "needs_attention",
        "label_ru": label_ru,
        "label_en": label_en,
        "detail_ru": detail_ru,
        "detail_en": detail_en,
    }


def _telegram_probe_error_text(probe: dict, fallback: str) -> str:
    error = str(probe.get("error") or "").strip()
    if error:
        return error[:240]
    return fallback


def _telegram_publish_target_probe_permission_detail(status: str, is_ru: bool) -> str:
    clean = str(status or "").strip()
    if clean == "ready":
        return "бот может писать в выбранный chat_id" if is_ru else "the bot can write to the selected chat_id"
    if clean == "missing_settings":
        return "сначала нужны bot token и telegram_chat_id" if is_ru else "bot token and telegram_chat_id are required first"
    if clean == "permission_probe_failed":
        return (
            "LocalOS не смог проверить права бота; проверьте, что бот добавлен в канал/чат."
            if is_ru
            else "LocalOS could not verify bot permissions; check that the bot is added to the channel/chat."
        )
    return (
        "для канала добавьте бота администратором с правом публикации"
        if is_ru
        else "for a channel, grant the bot admin posting permission"
    )


def _telegram_publish_target_probe_message(status: str, ready: bool, is_ru: bool) -> str:
    if ready:
        return (
            "Telegram цель публикации готова: следующий proof можно делать через preview → подтверждение → расписание."
            if is_ru
            else "Telegram publish target is ready: the next proof can go through preview → approval → queue."
        )
    if status == "missing_settings":
        return "Для проверки нужны bot token и telegram_chat_id." if is_ru else "Bot token and telegram_chat_id are required for the check."
    if status == "chat_probe_failed":
        return (
            "Бот отвечает, но выбранный chat_id недоступен."
            if is_ru
            else "The bot responds, but the selected chat_id is not reachable."
        )
    if status == "bot_probe_failed":
        return "Telegram bot token не прошёл live-проверку." if is_ru else "Telegram bot token failed the live check."
    return (
        "Telegram подключение найдено, но право публикации в выбранную цель не подтверждено."
        if is_ru
        else "Telegram connection exists, but posting permission to the selected target is not confirmed."
    )


def _telegram_publish_target_probe_next_action(status: str, is_ru: bool) -> str:
    if status == "ready":
        return (
            "Подготовьте один пост из контент-плана, проверьте preview, подтвердите и поставьте в расписание."
            if is_ru
            else "Prepare one content-plan post, review preview, approve it, and queue it."
        )
    if status == "missing_settings":
        return "Сохраните bot token и telegram_chat_id." if is_ru else "Save the bot token and telegram_chat_id."
    if status == "bot_probe_failed":
        return "Проверьте bot token у BotFather и сохраните заново." if is_ru else "Check the bot token in BotFather and save it again."
    if status == "chat_probe_failed":
        return (
            "Укажите username канала или числовой chat_id и добавьте бота в этот канал/чат."
            if is_ru
            else "Set the channel username or numeric chat_id and add the bot to that channel/chat."
        )
    return (
        "Для канала добавьте бота администратором с правом публикации, затем повторите проверку."
        if is_ru
        else "For a channel, grant the bot admin posting permission, then rerun the check."
    )


def _claim_public_audit_business(cursor, audit_slug: str, user_id: str, requested_name: str = ''):
    slug = str(audit_slug or '').strip()
    if not slug:
        return None

    cursor.execute(
        """
        SELECT page_json
        FROM publicreportrequests
        WHERE slug = %s AND status = 'completed'
        LIMIT 1
        """,
        (slug,),
    )
    report_row = _row_to_dict(cursor.fetchone())
    page_json = report_row.get('page_json') if isinstance(report_row.get('page_json'), dict) else {}
    if not page_json:
        return None

    audit = page_json.get('audit') if isinstance(page_json.get('audit'), dict) else {}
    audit_profile = str(audit.get('audit_profile') or '').strip().lower()
    is_network_audit = audit_profile.startswith('network_')
    page_name = str(page_json.get('name') or page_json.get('display_name') or requested_name or '').strip()
    if not page_name:
        return None

    if is_network_audit:
        cursor.execute(
            """
            SELECT b.id, b.name, b.owner_id, b.network_id, b.business_type,
                   u.email AS owner_email, COALESCE(u.is_superadmin, FALSE) AS owner_is_superadmin
            FROM businesses b
            LEFT JOIN users u ON u.id = b.owner_id
            WHERE lower(b.name) = lower(%s)
              AND COALESCE(b.business_type, '') = 'network'
            ORDER BY b.created_at DESC
            LIMIT 1
            """,
            (page_name,),
        )
    else:
        cursor.execute(
            """
            SELECT b.id, b.name, b.owner_id, b.network_id, b.business_type,
                   u.email AS owner_email, COALESCE(u.is_superadmin, FALSE) AS owner_is_superadmin
            FROM businesses b
            LEFT JOIN users u ON u.id = b.owner_id
            WHERE lower(b.name) = lower(%s)
            ORDER BY b.created_at DESC
            LIMIT 1
            """,
            (page_name,),
        )

    business = _row_to_dict(cursor.fetchone())
    if not business:
        return None

    owner_id = str(business.get('owner_id') or '').strip()
    owner_email = str(business.get('owner_email') or '').strip().lower()
    owner_is_superadmin = bool(business.get('owner_is_superadmin'))
    if owner_id and owner_id != user_id and not owner_is_superadmin and owner_email != 'demyanovap@yandex.ru':
        return None

    business_id = str(business.get('id') or '').strip()
    network_id = str(business.get('network_id') or '').strip()
    if not business_id:
        return None

    if is_network_audit and network_id:
        cursor.execute(
            """
            UPDATE networks
            SET owner_id = %s, updated_at = NOW()
            WHERE id = %s
            """,
            (user_id, network_id),
        )
        cursor.execute(
            """
            UPDATE businesses
            SET owner_id = %s, updated_at = NOW()
            WHERE id = %s OR network_id = %s
            """,
            (user_id, business_id, network_id),
        )
    else:
        cursor.execute(
            """
            UPDATE businesses
            SET owner_id = %s, updated_at = NOW()
            WHERE id = %s
            """,
            (user_id, business_id),
        )

    return {
        'id': business_id,
        'name': str(business.get('name') or page_name),
        'moderation_status': 'claimed_from_public_audit',
        'claimed_from_audit_slug': slug,
    }


@messengers_bp.post('/api/auth/registration-businesses')
def lookup_registration_businesses():
    if request.content_length and request.content_length > 2048:
        return jsonify(code="invalid_search_input"), 413
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(code="invalid_search_input"), 400
    if "registration_pilot" in data and not registration_business_lookup.pilot_allows_registration(
        data.get("registration_pilot"), secret=current_app.secret_key,
    ):
        return jsonify(code="business_lookup_unavailable"), 404
    try:
        name = registration_business_lookup.search_input(data.get("name"), 2)
        city = registration_business_lookup.search_input(data.get("city", ""), 0)
    except ValueError:
        return jsonify(code="invalid_search_input"), 400

    signer = registration_business_lookup.serializer(current_app.secret_key)
    if not signer:
        return jsonify(code="business_lookup_unavailable"), 503
    try:
        return jsonify(branches=registration_business_lookup.lookup(
            name, city, signer,
            external_allowed=bool(current_app.config.get("REGISTRATION_LOOKUP_RATE_LIMITED")),
        ))
    except registration_business_lookup.SearchUnavailable:
        return jsonify(code="business_lookup_unavailable"), 503
    except Exception as exc:
        current_app.logger.warning("Registration branch lookup failed: %s", type(exc).__name__)
        return jsonify(code="business_lookup_unavailable"), 503


def _register_with_selected_branch():
    """Create a new cabinet from the signed public listing, never claim an existing cabinet."""
    try:
        data = request.get_json()
        email = data.get('email', '').strip()
        password = data.get('password', '').strip()
        name = data.get('name', '').strip()
        phone = data.get('phone', '').strip()
        personal_data_consent = bool(data.get('personal_data_consent'))
        consent_version = str(data.get('consent_version') or CONSENT_VERSION).strip()
        
        # Данные бизнеса
        business_name = data.get('business_name', '').strip()
        business_address = data.get('business_address', '').strip()
        business_city = data.get('business_city', '').strip()
        business_country = data.get('business_country', 'US').strip()
        audit_slug = data.get('audit_slug', '').strip()
        journey_token = str(data.get('journey_token') or '').strip()
        branch_token = data.get('business_branch_token')
        
        if not email or not password:
            return jsonify({"error": "Email и пароль обязательны"}), 400
        if not personal_data_consent:
            return jsonify({"error": "Необходимо согласие на обработку персональных данных"}), 400
        
        if not business_name or not business_address or not business_city:
            return jsonify({"error": "Название бизнеса, адрес и город обязательны"}), 400

        if _looks_like_url(business_address):
            return jsonify({"error": "Поле «Адрес» не должно содержать ссылку на карту"}), 400

        if _looks_like_url(business_city):
            return jsonify({"error": "Поле «Город» не должно содержать ссылку на карту"}), 400

        if journey_token:
            if not journey_enabled():
                return jsonify({"error": "Персональная ссылка пока недоступна"}), 404
            journey_db = DatabaseManager()
            try:
                load_public_journey(journey_db.conn.cursor(), journey_token)
            except JourneyError as exc:
                return jsonify({"error": str(exc), "code": exc.code}), exc.status_code
            finally:
                journey_db.close()
        
        from auth_system import create_user
        db = DatabaseManager()
        try:
            branch = None
            if branch_token is not None:
                try:
                    if "registration_pilot" in data and not registration_business_lookup.pilot_allows_registration(
                        data.get("registration_pilot"), email=email, secret=current_app.secret_key,
                    ):
                        return jsonify({
                            "error": "Воспользуйтесь адресом почты из приглашения в пилот.",
                            "code": "registration_pilot_required",
                        }), 403
                    if audit_slug:
                        raise registration_business_lookup.SelectionError
                    branch = registration_business_lookup.resolve_selection(
                        db.conn, branch_token, registration_business_lookup.serializer(current_app.secret_key),
                    )
                    if (business_name, business_address, business_city) != (branch["name"], branch["address"], branch["city"]):
                        raise registration_business_lookup.SelectionError
                    business_country = branch["country"]
                except registration_business_lookup.SelectionError:
                    return jsonify({
                        "error": "Выберите филиал ещё раз.",
                        "code": "registration_branch_stale",
                    }), 400

            result = create_user(
                email,
                password,
                name,
                phone,
                personal_data_consent=personal_data_consent,
                consent_version=consent_version,
                consent_ip=request.headers.get('X-Forwarded-For') or request.remote_addr,
                consent_user_agent=request.headers.get('User-Agent'),
                is_verified=False,
                **({"connection": db.conn} if branch else {}),
            )
            if 'error' in result:
                if branch:
                    db.conn.rollback()
                return jsonify({"error": result['error']}), 400
            user_id = result['id']

            timezone_result = (
                {key: branch[key] for key in ("latitude", "longitude", "timezone")}
                if branch else get_timezone_from_address(business_address, business_city)
            )
            cursor = db.conn.cursor()
            claimed_business = _claim_public_audit_business(cursor, audit_slug, user_id, business_name)
            if claimed_business:
                business_id = claimed_business['id']
            else:
                business_id = db.create_business(
                    name=business_name,
                    address=business_address,
                    city=business_city,
                    country=business_country,
                    owner_id=user_id,
                    moderation_status='pending',
                    business_type=None,
                    **({"yandex_url": branch["url"]} if branch else {}),
                )
                if branch:
                    registration_business_lookup.attach_branch(cursor, business_id, user_id, branch)

            # Обновляем часовой пояс и координаты, если они определены
            update_fields = []
            update_values = []

            if timezone_result.get('timezone') and db._businesses_has_column('timezone') and not timezone_result.get('error'):
                update_fields.append('timezone = %s')
                update_values.append(timezone_result['timezone'])

            if timezone_result.get('latitude') and db._businesses_has_column('latitude'):
                update_fields.append('latitude = %s')
                update_values.append(timezone_result['latitude'])

            if timezone_result.get('longitude') and db._businesses_has_column('longitude'):
                update_fields.append('longitude = %s')
                update_values.append(timezone_result['longitude'])

            if update_fields and not claimed_business:
                update_values.append(business_id)
                cursor.execute(f"""
                    UPDATE Businesses
                    SET {', '.join(update_fields)}
                    WHERE id = %s
                """, update_values)

            if journey_token:
                reserve_journey(
                    cursor,
                    token=journey_token,
                    user_id=user_id,
                    business_id=business_id,
                )

            from services import initial_business_setup
            if initial_business_setup.allowed(business_id) and initial_business_setup.installed(cursor):
                initial_business_setup.init(cursor, business_id, 'registration')
                from services import journey_pilot
                if branch and not claimed_business and (journey_pilot.enabled_for(business_id)
                                                        or os.getenv('LOCALOS_FUNNEL_HINTS_BUSINESS_ID', '').strip() == '*'):
                    initial_business_setup.mark_branch_workspace(cursor, business_id)
            db.conn.commit()
        except Exception:
            db.conn.rollback()
            current_app.logger.error("Selected branch registration rolled back")
            return jsonify({"error": "Не удалось создать кабинет. Попробуйте ещё раз."}), 500
        finally:
            db.close()

        email_sent = not result['email'].endswith('.example.test') and send_verification_email(
            result['email'],
            result.get('name'),
            result.get('verification_token'),
        )

        return jsonify({
            "success": True,
            "verification_required": True,
            "email_sent": bool(email_sent),
            "message": "Проверьте почту и подтвердите email",
            "user": {
                "id": user_id,
                "email": result['email'],
                "name": result['name'],
                "phone": result['phone']
            },
            "business": {
                "id": business_id,
                "name": claimed_business.get('name') if claimed_business else business_name,
                "moderation_status": claimed_business.get('moderation_status') if claimed_business else "pending",
                "claimed_from_audit_slug": claimed_business.get('claimed_from_audit_slug') if claimed_business else None,
            },
            "timezone": timezone_result.get('timezone') or 'UTC',
            "journey_pending": bool(journey_token),
            "map_check_awaiting_email": branch is not None,
        }), 201

    except Exception:
        current_app.logger.error("Selected branch registration failed")
        return jsonify({"error": "Не удалось завершить регистрацию. Проверьте почту или повторите попытку."}), 500

@messengers_bp.route('/api/auth/register-with-business', methods=['POST'])
def register_with_business():
    """Регистрация пользователя с автоматическим созданием бизнеса"""
    try:
        data = request.get_json()
        if isinstance(data, dict) and data.get('business_branch_token') is not None:
            return _register_with_selected_branch()
        email = data.get('email', '').strip()
        password = data.get('password', '').strip()
        name = data.get('name', '').strip()
        phone = data.get('phone', '').strip()
        personal_data_consent = bool(data.get('personal_data_consent'))
        consent_version = str(data.get('consent_version') or CONSENT_VERSION).strip()

        # Данные бизнеса
        business_name = data.get('business_name', '').strip()
        business_address = data.get('business_address', '').strip()
        business_city = data.get('business_city', '').strip()
        business_country = data.get('business_country', 'US').strip()
        audit_slug = data.get('audit_slug', '').strip()
        journey_token = str(data.get('journey_token') or '').strip()

        if not email or not password:
            return jsonify({"error": "Email и пароль обязательны"}), 400
        if not personal_data_consent:
            return jsonify({"error": "Необходимо согласие на обработку персональных данных"}), 400

        if not business_name:
            return jsonify({"error": "Укажите название бизнеса"}), 400

        if _looks_like_url(business_address):
            return jsonify({"error": "Поле «Адрес» не должно содержать ссылку на карту"}), 400

        if _looks_like_url(business_city):
            return jsonify({"error": "Поле «Город» не должно содержать ссылку на карту"}), 400

        if journey_token:
            if not journey_enabled():
                return jsonify({"error": "Персональная ссылка пока недоступна"}), 404
            journey_db = DatabaseManager()
            try:
                load_public_journey(journey_db.conn.cursor(), journey_token)
            except JourneyError as exc:
                return jsonify({"error": str(exc), "code": exc.code}), exc.status_code
            finally:
                journey_db.close()

        # Создаём пользователя
        from auth_system import create_user
        result = create_user(
            email,
            password,
            name,
            phone,
            personal_data_consent=personal_data_consent,
            consent_version=consent_version,
            consent_ip=request.headers.get('X-Forwarded-For') or request.remote_addr,
            consent_user_agent=request.headers.get('User-Agent'),
            is_verified=False,
        )
        
        if 'error' in result:
            return jsonify({"error": result['error']}), 400
        
        user_id = result['id']
        
        # Определяем часовой пояс по адресу (асинхронно, не блокируем регистрацию)
        timezone_result = get_timezone_from_address(business_address, business_city) if business_address or business_city else {}
        
        # Создаём бизнес
        db = DatabaseManager()
        try:
            cursor = db.conn.cursor()
            claimed_business = _claim_public_audit_business(cursor, audit_slug, user_id, business_name)
            if claimed_business:
                business_id = claimed_business['id']
            else:
                business_id = db.create_business(
                    name=business_name,
                    address=business_address,
                    city=business_city,
                    country=business_country,
                    owner_id=user_id,
                    moderation_status='pending',
                    business_type=None
                )
            
            # Обновляем часовой пояс и координаты, если они определены
            update_fields = []
            update_values = []
            
            if timezone_result.get('timezone') and not timezone_result.get('error'):
                update_fields.append('timezone = %s')
                update_values.append(timezone_result['timezone'])
            
            if timezone_result.get('latitude'):
                update_fields.append('latitude = %s')
                update_values.append(timezone_result['latitude'])
            
            if timezone_result.get('longitude'):
                update_fields.append('longitude = %s')
                update_values.append(timezone_result['longitude'])
            
            if update_fields and not claimed_business:
                update_values.append(business_id)
                cursor.execute(f"""
                    UPDATE Businesses 
                    SET {', '.join(update_fields)}
                    WHERE id = %s
                """, update_values)

            if journey_token:
                reserve_journey(
                    cursor,
                    token=journey_token,
                    user_id=user_id,
                    business_id=business_id,
                )
            
            if not claimed_business and not journey_token:
                from services.initial_business_setup import begin_new_cabinet
                begin_new_cabinet(cursor, business_id, 'registration')
            db.conn.commit()
            db.close()
        except Exception as e:
            db.rollback_and_close()
            return jsonify({"error": f"Ошибка создания бизнеса: {str(e)}"}), 500
        
        email_sent = send_verification_email(
            result['email'],
            result.get('name'),
            result.get('verification_token'),
        )
        
        return jsonify({
            "success": True,
            "verification_required": True,
            "email_sent": bool(email_sent),
            "message": "Проверьте почту и подтвердите email",
            "user": {
                "id": user_id,
                "email": result['email'],
                "name": result['name'],
                "phone": result['phone']
            },
            "business": {
                "id": business_id,
                "name": claimed_business.get('name') if claimed_business else business_name,
                "moderation_status": claimed_business.get('moderation_status') if claimed_business else "pending",
                "claimed_from_audit_slug": claimed_business.get('claimed_from_audit_slug') if claimed_business else None,
            },
            "timezone": timezone_result.get('timezone', 'UTC'),
            "journey_pending": bool(journey_token),
        }), 201
        
    except Exception as e:
        print(f"❌ Ошибка регистрации: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@messengers_bp.route('/api/business/profile', methods=['PUT'])
def update_business_profile():
    """Обновление профиля бизнеса"""
    try:
        user_data = require_auth()
        if not user_data:
            return jsonify({"error": "Требуется авторизация"}), 401
        
        data = request.get_json()
        business_id = data.get('business_id')
        
        if not business_id:
            return jsonify({"error": "business_id обязателен"}), 400
        
        # Проверяем доступ к бизнесу
        db = DatabaseManager()
        cursor = db.conn.cursor()
        
        cursor.execute("SELECT owner_id FROM Businesses WHERE id = %s", (business_id,))
        business = cursor.fetchone()
        
        if not business:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404
        
        owner_id = _row_get(business, 'owner_id', 0)
        if owner_id != user_data['user_id'] and not user_data.get('is_superadmin'):
            db.close()
            return jsonify({"error": "Нет доступа к этому бизнесу"}), 403

        automation_fields = {
            'ai_agent_enabled',
            'ai_agent_id',
            'ai_agent_language',
            'ai_agent_restrictions',
            'ai_agent_tone',
            'ai_agents_config',
        }
        if any(field in data for field in automation_fields):
            automation_access = get_capability_access(
                business_id,
                "automation",
                bool(user_data.get("is_superadmin")),
            )
            if not automation_access.get("allowed"):
                db.close()
                return jsonify({
                    "success": False,
                    "error": "payment_required",
                    **automation_access,
                    "return_to": "/dashboard/settings?section=ai-agents",
                }), 402
        
        # Собираем схему Businesses, чтобы безопасно обновлять только существующие поля
        cursor.execute("""
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'businesses'
        """)
        business_columns = {(_row_get(r, 'column_name', 0) or '').lower() for r in (cursor.fetchall() or [])}

        # Обновляем поля
        update_fields = []
        update_values = []
        
        if 'address' in data:
            update_fields.append('address = %s')
            update_values.append(data['address'])
        
        if 'city' in data:
            update_fields.append('city = %s')
            update_values.append(data['city'])
        
        if 'country' in data:
            update_fields.append('country = %s')
            update_values.append(data['country'])
        
        if 'working_hours_json' in data:
            # Сохраняем рабочие часы как JSON
            working_hours = json.dumps(data['working_hours_json'])
            update_fields.append('working_hours_json = %s')
            update_values.append(working_hours)
        
        # Если изменился адрес или город, определяем часовой пояс заново
        if 'address' in data or 'city' in data:
            address = data.get('address', '')
            city = data.get('city', '')
            if address and city:
                timezone_result = get_timezone_from_address(address, city)
                if timezone_result.get('timezone'):
                    update_fields.append('timezone = %s')
                    update_values.append(timezone_result['timezone'])
                if timezone_result.get('latitude'):
                    update_fields.append('latitude = %s')
                    update_values.append(timezone_result['latitude'])
                if timezone_result.get('longitude'):
                    update_fields.append('longitude = %s')
                    update_values.append(timezone_result['longitude'])
        
        if 'phone' in data:
            update_fields.append('phone = %s')
            update_values.append(data['phone'])
        
        if 'email' in data:
            update_fields.append('email = %s')
            update_values.append(data['email'])
        
        if 'website' in data:
            update_fields.append('website = %s')
            update_values.append(data['website'])
        
        # WABA credentials
        if 'waba_phone_id' in data:
            update_fields.append('waba_phone_id = %s')
            update_values.append(data['waba_phone_id'])
        
        if 'waba_access_token' in data:
            update_fields.append('waba_access_token = %s')
            update_values.append(data['waba_access_token'])
        
        # Telegram bot token
        if 'telegram_bot_token' in data:
            encoded_token = encode_telegram_bot_token(data['telegram_bot_token'])
            update_fields.append('telegram_bot_token = %s')
            update_values.append(encoded_token or None)

        if 'telegram_chat_id' in data and 'telegram_chat_id' in business_columns:
            update_fields.append('telegram_chat_id = %s')
            update_values.append(str(data.get('telegram_chat_id') or '').strip() or None)
        
        if 'ai_agent_id' in data or 'ai_agents_config' in data:
            from services.client_agent_scope import validate_selection
            try:
                validate_selection(cursor, business_id, data)
            except (ValueError, TypeError):
                db.close()
                return jsonify({"error": "Выберите агента этого бизнеса"}), 400

        # AI Agent settings
        if 'ai_agent_enabled' in data:
            update_fields.append('ai_agent_enabled = %s')
            update_values.append(data['ai_agent_enabled'])
        
        if 'ai_agent_type' in data:
            update_fields.append('ai_agent_type = %s')
            update_values.append(data['ai_agent_type'])
        
        if 'ai_agent_id' in data:
            update_fields.append('ai_agent_id = %s')
            update_values.append(data['ai_agent_id'] if data['ai_agent_id'] else None)
        
        if 'ai_agent_tone' in data:
            update_fields.append('ai_agent_tone = %s')
            update_values.append(data['ai_agent_tone'])
        
        if 'ai_agent_restrictions' in data:
            update_fields.append('ai_agent_restrictions = %s')
            update_values.append(data['ai_agent_restrictions'])
        
        if 'ai_agent_language' in data:
            update_fields.append('ai_agent_language = %s')
            update_values.append(data['ai_agent_language'])
        
        # Multi-agent configuration (new format)
        if 'ai_agents_config' in data and 'ai_agents_config' not in business_columns:
            cursor.execute("ALTER TABLE Businesses ADD COLUMN IF NOT EXISTS ai_agents_config TEXT")
            db.conn.commit()
            business_columns.add('ai_agents_config')

        if 'ai_agents_config' in data and 'ai_agents_config' in business_columns:
            update_fields.append('ai_agents_config = %s')
            update_values.append(data['ai_agents_config'])
        
        update_fields.append('updated_at = CURRENT_TIMESTAMP')
        update_values.append(business_id)
        
        if len(update_fields) > 1:  # Больше чем только updated_at
            cursor.execute(f"""
                UPDATE Businesses 
                SET {', '.join(update_fields)}
                WHERE id = %s
            """, update_values)
            db.conn.commit()
        
        db.close()
        
        return jsonify({
            "success": True,
            "message": "Профиль бизнеса обновлён"
        })
        
    except Exception as e:
        print(f"❌ Ошибка обновления профиля: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

@messengers_bp.route('/api/business/telegram/connect', methods=['POST'])
def connect_telegram():
    """Подключение Telegram бота"""
    try:
        user_data = require_auth()
        if not user_data:
            return jsonify({"error": "Требуется авторизация"}), 401
        
        data = request.get_json()
        business_id = data.get('business_id')
        
        if not business_id:
            return jsonify({"error": "business_id обязателен"}), 400
        
        # Проверяем доступ
        db = DatabaseManager()
        cursor = db.conn.cursor()
        
        cursor.execute("SELECT owner_id FROM Businesses WHERE id = %s", (business_id,))
        business = cursor.fetchone()
        
        if not business:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404
        
        owner_id = _row_get(business, 'owner_id', 0)
        if owner_id != user_data['user_id']:
            db.close()
            return jsonify({"error": "Нет доступа к этому бизнесу"}), 403
        
        # Генерируем токен для подключения (используем существующую систему токенов)
        from auth_system import create_telegram_bind_token
        token = create_telegram_bind_token(user_data['user_id'], business_id)
        
        db.close()
        
        return jsonify({
            "success": True,
            "token": token,
            "instructions": "Используйте этот токен для подключения бота @LocalOspro_bot"
        })
        
    except Exception as e:
        print(f"❌ Ошибка подключения Telegram: {e}")
        return jsonify({"error": str(e)}), 500


@messengers_bp.route('/api/business/telegram-bot/status', methods=['GET'])
def telegram_bot_status():
    """Проверка статуса пользовательского Telegram бота без возврата сырого токена."""
    try:
        user_data = require_auth()
        if not user_data:
            return jsonify({"error": "Требуется авторизация"}), 401

        business_id = (request.args.get("business_id") or "").strip()
        if not business_id:
            return jsonify({"error": "business_id обязателен"}), 400

        db = DatabaseManager()
        cursor = db.conn.cursor()
        cursor.execute(
            """
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'businesses'
            """
        )
        cols = {(_row_get(r, "column_name", 0) or "").lower() for r in (cursor.fetchall() or [])}
        has_chat_id = "telegram_chat_id" in cols

        select_sql = (
            "SELECT owner_id, telegram_bot_token, telegram_chat_id FROM Businesses WHERE id = %s"
            if has_chat_id
            else "SELECT owner_id, telegram_bot_token, NULL as telegram_chat_id FROM Businesses WHERE id = %s"
        )
        cursor.execute(select_sql, (business_id,))
        row = cursor.fetchone()
        if not row:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404

        owner_id = _row_get(row, 'owner_id', 0)
        if owner_id != user_data['user_id'] and not user_data.get('is_superadmin'):
            db.close()
            return jsonify({"error": "Нет доступа к этому бизнесу"}), 403

        token_raw = _row_get(row, 'telegram_bot_token', 1)
        chat_id = str(_row_get(row, 'telegram_chat_id', 2) or "").strip()
        transport = _resolve_telegram_publish_probe_token(token_raw)
        db.close()
        return jsonify(
            {
                "success": True,
                "configured": bool(str(token_raw or "").strip()),
                "masked_token": mask_telegram_bot_token(token_raw) or None,
                "telegram_chat_id": chat_id or None,
                "global_bot_configured": str(transport.get("token_source") or "") == "global_owner_bot",
                "publish_transport": str(transport.get("token_source") or "missing"),
                "publish_transport_label_ru": str(transport.get("token_label_ru") or ""),
                "publish_transport_label_en": str(transport.get("token_label_en") or ""),
            }
        )
    except Exception as e:
        print(f"❌ Ошибка статуса Telegram бота: {e}")
        return jsonify({"error": str(e)}), 500


@messengers_bp.route('/api/business/telegram-bot/publish-target-probe', methods=['POST'])
def telegram_bot_publish_target_probe():
    """Live-проверка цели публикации Telegram без отправки social post наружу."""
    try:
        user_data = require_auth()
        if not user_data:
            return jsonify({"error": "Требуется авторизация"}), 401

        data = request.get_json(silent=True) or {}
        business_id = str(data.get("business_id") or "").strip()
        if not business_id:
            return jsonify({"error": "business_id обязателен"}), 400

        db = DatabaseManager()
        cursor = db.conn.cursor()
        cursor.execute(
            """
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public' AND table_name = 'businesses'
            """
        )
        cols = {(_row_get(r, "column_name", 0) or "").lower() for r in (cursor.fetchall() or [])}
        has_chat_id = "telegram_chat_id" in cols
        select_sql = (
            "SELECT owner_id, telegram_bot_token, telegram_chat_id FROM Businesses WHERE id = %s"
            if has_chat_id
            else "SELECT owner_id, telegram_bot_token, NULL as telegram_chat_id FROM Businesses WHERE id = %s"
        )
        cursor.execute(select_sql, (business_id,))
        row = cursor.fetchone()
        if not row:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404

        owner_id = _row_get(row, 'owner_id', 0)
        if owner_id != user_data['user_id'] and not user_data.get('is_superadmin'):
            db.close()
            return jsonify({"error": "Нет доступа к этому бизнесу"}), 403

        token_raw = _row_get(row, 'telegram_bot_token', 1)
        chat_id = str(_row_get(row, 'telegram_chat_id', 2) or "").strip()
        db.close()

        transport = _resolve_telegram_publish_probe_token(token_raw)
        probe = _telegram_publish_target_probe(str(transport.get("bot_token") or ""), chat_id)
        return jsonify(
            {
                "success": True,
                "business_id": business_id,
                "telegram_chat_id": chat_id or None,
                "masked_token": mask_telegram_bot_token(token_raw) or None,
                "telegram_transport": str(transport.get("token_source") or "missing"),
                "probe": probe,
                "ready": bool(probe.get("ready")),
                "status": str(probe.get("status") or "").strip(),
                "message_ru": str(probe.get("message_ru") or "").strip(),
                "next_action_ru": str(probe.get("next_action_ru") or "").strip(),
                "target_evidence": probe.get("target_evidence") if isinstance(probe.get("target_evidence"), dict) else {},
                "target_summary_ru": str(probe.get("target_summary_ru") or "").strip(),
                "target_summary_en": str(probe.get("target_summary_en") or "").strip(),
                "send_message_performed": False,
                "external_post_published": False,
            }
        )
    except Exception:
        e = sys.exc_info()[1]
        print(f"❌ Ошибка проверки цели публикации Telegram: {e}")
        return jsonify({"error": str(e)}), 500


@messengers_bp.route('/api/channels/status', methods=['GET'])
def channels_status():
    """Unified channel readiness status for Channel Control Center."""
    try:
        user_data = require_auth()
        if not user_data:
            return jsonify({"error": "Требуется авторизация"}), 401

        business_id = (request.args.get("business_id") or "").strip()
        if not business_id:
            return jsonify({"error": "business_id обязателен"}), 400

        preferred_provider = (request.args.get("preferred_provider") or "telegram").strip().lower()

        db = DatabaseManager()
        cursor = db.conn.cursor()
        cursor.execute("SELECT id, name, owner_id FROM businesses WHERE id = %s", (business_id,))
        business_row = cursor.fetchone()
        if not business_row:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404

        owner_id = _row_get(business_row, "owner_id", 2)
        if owner_id != user_data["user_id"] and not user_data.get("is_superadmin"):
            db.close()
            return jsonify({"error": "Нет доступа к этому бизнесу"}), 403

        ctx = load_business_channel_context(
            cursor,
            business_id,
            global_telegram_bot_token=(os.getenv("TELEGRAM_BOT_TOKEN") or "").strip(),
        )
        db.close()
        if not ctx:
            return jsonify({"error": "Бизнес не найден"}), 404

        channels = build_channel_statuses(ctx)
        route = get_routing_plan(ctx, preferred_provider=preferred_provider)
        return jsonify(
            {
                "success": True,
                "business_id": business_id,
                "business_name": ctx.get("name") or _row_get(business_row, "name", 1) or "",
                "channels": channels,
                "recommended_route": route,
            }
        ), 200
    except Exception as e:
        print(f"❌ Ошибка /api/channels/status: {e}")
        return jsonify({"error": str(e)}), 500


@messengers_bp.route('/api/channels/test-send', methods=['POST'])
def channels_test_send():
    """Send test message via selected channel or auto-fallback route."""
    try:
        user_data = require_auth()
        if not user_data:
            return jsonify({"error": "Требуется авторизация"}), 401

        data = request.get_json(silent=True) or {}
        business_id = str(data.get("business_id") or "").strip()
        if not business_id:
            return jsonify({"error": "business_id обязателен"}), 400

        channel_id = str(data.get("channel_id") or "auto").strip() or "auto"
        preferred_provider = str(data.get("preferred_provider") or "telegram").strip().lower()
        custom_text = str(data.get("message") or "").strip()
        message_text = custom_text or "✅ LocalOS: тест канала из Центра каналов."

        db = DatabaseManager()
        cursor = db.conn.cursor()
        cursor.execute("SELECT id, name, owner_id FROM businesses WHERE id = %s", (business_id,))
        business_row = cursor.fetchone()
        if not business_row:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404

        owner_id = _row_get(business_row, "owner_id", 2)
        if owner_id != user_data["user_id"] and not user_data.get("is_superadmin"):
            db.close()
            return jsonify({"error": "Нет доступа к этому бизнесу"}), 403

        ctx = load_business_channel_context(
            cursor,
            business_id,
            global_telegram_bot_token=(os.getenv("TELEGRAM_BOT_TOKEN") or "").strip(),
        )
        db.close()
        if not ctx:
            return jsonify({"error": "Бизнес не найден"}), 404

        forced_channel = None if channel_id == "auto" else channel_id
        result = dispatch_with_routing(
            ctx,
            message_text,
            preferred_provider=preferred_provider,
            force_channel_id=forced_channel,
        )

        if result.get("success"):
            selected_channel = str(result.get("selected_channel_id") or "")
            return jsonify(
                {
                    "success": True,
                    "business_id": business_id,
                    "business_name": ctx.get("name") or _row_get(business_row, "name", 1) or "",
                    "channel_id": selected_channel,
                    "attempts": result.get("attempts") or [],
                }
            ), 200

        return jsonify(
            {
                "success": False,
                "error": result.get("error") or "Тестовая отправка не удалась",
                "attempts": result.get("attempts") or [],
            }
        ), 400
    except Exception as e:
        print(f"❌ Ошибка /api/channels/test-send: {e}")
        return jsonify({"error": str(e)}), 500


@messengers_bp.route('/api/business/whatsapp/verify', methods=['POST'])
def verify_whatsapp():
    """Верификация WhatsApp номера"""
    try:
        user_data = require_auth()
        if not user_data:
            return jsonify({"error": "Требуется авторизация"}), 401
        
        data = request.get_json()
        business_id = data.get('business_id')
        # Поддерживаем оба варианта для совместимости
        phone = data.get('whatsapp_phone', '').strip() or data.get('phone', '').strip()
        verification_code = data.get('verification_code', '').strip()
        
        if not business_id or not phone:
            return jsonify({"error": "business_id и whatsapp_phone обязательны"}), 400
        
        # Проверяем доступ
        db = DatabaseManager()
        cursor = db.conn.cursor()
        
        cursor.execute("SELECT owner_id FROM Businesses WHERE id = %s", (business_id,))
        business = cursor.fetchone()
        
        if not business:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404
        
        owner_id = _row_get(business, 'owner_id', 0)
        if owner_id != user_data['user_id']:
            db.close()
            return jsonify({"error": "Нет доступа к этому бизнесу"}), 403
        
        # TODO: Реализовать отправку и проверку кода через WABA
        # Пока просто сохраняем номер
        if not verification_code:
            # Отправляем код (заглушка)
            # В реальности здесь будет вызов WABA API
            cursor.execute("""
                UPDATE Businesses 
                SET whatsapp_phone = %s, whatsapp_verified = 0
                WHERE id = %s
            """, (phone, business_id))
            db.conn.commit()
            db.close()
            
            return jsonify({
                "success": True,
                "message": "Номер WhatsApp сохранён",
                "verified": False,
                "verification_required": True
            })
        else:
            # Проверяем код (заглушка)
            # В реальности здесь будет проверка кода через WABA
            cursor.execute("""
                UPDATE Businesses 
                SET whatsapp_verified = 1
                WHERE id = %s
            """, (business_id,))
            db.conn.commit()
            db.close()
            
            return jsonify({
                "success": True,
                "message": "WhatsApp номер верифицирован",
                "verified": True
            })
        
    except Exception as e:
        print(f"❌ Ошибка верификации WhatsApp: {e}")
        return jsonify({"error": str(e)}), 500
