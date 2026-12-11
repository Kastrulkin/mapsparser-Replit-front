import logging
import secrets
import sys
import traceback
import uuid
from contextlib import closing
from datetime import datetime

from flask import Blueprint, jsonify, request

from auth_system import create_password_setup_token, get_user_by_id, set_password, verify_session
from core import email_delivery
from core.email_delivery import build_password_setup_link, send_password_setup_email
from database_manager import DatabaseManager


superadmin_business_bp = Blueprint("superadmin_business_api", __name__)
logger = logging.getLogger(__name__)


def _auth_token_from_request():
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None
    return auth_header.split(" ")[1]


def _require_superadmin(db=None):
    token = _auth_token_from_request()
    if not token:
        if db is not None:
            db.close()
        return None, (jsonify({"error": "Требуется авторизация"}), 401)

    user_data = verify_session(token)
    if not user_data or user_data.get("session_kind") == "demo":
        if db is not None:
            db.close()
        return None, (jsonify({"error": "Недействительный токен"}), 401)

    active_db = db or DatabaseManager()
    if not active_db.is_superadmin(user_data["user_id"]):
        active_db.close()
        return None, (jsonify({"error": "Недостаточно прав"}), 403)

    return user_data, None


@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>/prepared-cabinet", methods=["GET", "PUT"])
@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>/prepared-cabinet/invitation", methods=["POST", "DELETE"])
def admin_prepared_cabinet(business_id):
    from services import prepared_cabinet, prepared_cabinet_sources, connection_assistance

    db = DatabaseManager()
    _, error_response = _require_superadmin(db)
    if error_response:
        return error_response
    try:
        cursor = db.conn.cursor()
        cursor.execute("SELECT id,name,owner_id FROM businesses WHERE id=%s AND is_active IS NOT FALSE", (business_id,))
        business = cursor.fetchone()
        if not business:
            return jsonify({"error": "Бизнес недоступен."}), 404
        if request.method == "GET":
            preview = prepared_cabinet_sources.preview(cursor, business_id)
            cursor.execute("SELECT 1 FROM prepared_cabinets WHERE business_id=%s AND owner_id=%s", (business_id,business["owner_id"]))
            preview["saved"] = bool(cursor.fetchone())
            cursor.execute("SELECT COALESCE(password_hash,'') <> '' AS password_set,is_verified FROM users WHERE id=%s", (business["owner_id"],))
            preview["owner_state"] = dict(cursor.fetchone() or {})
            preview["requests"] = connection_assistance.list_requests(cursor, business_id)
            cursor.execute("""SELECT event_name,COUNT(*) AS count FROM product_analytics_events
                WHERE business_id=%s AND target='prepared-cabinet' GROUP BY event_name""", (business_id,))
            preview["events"] = {row["event_name"]: row["count"] for row in cursor.fetchall()}
            response = jsonify(preview)
            response.headers["Cache-Control"] = "no-store"
            return response
        if request.method == "PUT":
            data = request.get_json(silent=True)
            references = isinstance(data, dict) and "selection" in data
            materials = prepared_cabinet_sources.choose(cursor, business_id, data["selection"], data.get("version")) if references else data
            if not prepared_cabinet.save_materials(cursor, business_id, materials, references=references):
                return jsonify({"error": "Бизнес или владелец изменился."}), 409
            db.conn.commit()
            return jsonify({"success": True})
        if request.method == "DELETE":
            cursor.execute("UPDATE prepared_cabinets SET invite_hash = NULL, invite_expires_at = NULL WHERE business_id = %s", (business_id,))
            db.conn.commit()
            return jsonify({"success": True})
        link = prepared_cabinet.issue_invite(cursor, business_id)
        if not link:
            return jsonify({"error": "Сначала подготовьте материалы. Если у владельца уже есть пароль, отправьте обычную ссылку на кабинет."}), 409
        db.conn.commit()
        response = jsonify({"setup_url": link})
        response.headers["Cache-Control"] = "no-store"
        return response
    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    finally:
        db.close()


@superadmin_business_bp.route("/api/business/<business_id>/prepared-cabinet", methods=["GET", "POST"])
def owner_prepared_cabinet(business_id):
    from core.auth_helpers import require_auth_from_request
    from pg_db_utils import get_db_connection
    from services import prepared_cabinet

    user = require_auth_from_request()
    if not user:
        return jsonify({"error": "Требуется вход"}), 401
    if user.get("session_kind") == "demo":
        return jsonify({"sections": []})
    reviewed = None
    copied = None
    if request.method == "POST":
        data = request.get_json(silent=True)
        if not isinstance(data, dict) or data.get("key") not in prepared_cabinet.SECTIONS or not isinstance(data.get("version"), str):
            return jsonify({"error": "Проверьте раздел и версию материалов."}), 400
        if data.get("action") == "copied":
            copied = (data["key"], data["version"])
        else:
            reviewed = (data["key"], data["version"])
    conn = get_db_connection()
    try:
        sections = prepared_cabinet.owner_package(conn.cursor(), business_id, user["user_id"], reviewed)
        if copied and any(section["key"] == copied[0] and section["version"] == copied[1] for section in sections):
            from services.product_telemetry_service import record_product_event
            record_product_event(conn.cursor(), event_name="message_copied", surface="web", business_id=business_id,
                user_id=user["user_id"], target="prepared-cabinet", properties={"section": copied[0]}, signal_source="client_observation")
        if request.method == "POST":
            conn.commit()
        response = jsonify({"sections": sections})
        response.headers["Cache-Control"] = "no-store"
        return response
    finally:
        conn.close()


@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>/prepared-cabinet/milestone", methods=["POST"])
def prepared_cabinet_milestone(business_id):
    from services.product_telemetry_service import record_product_event

    db = DatabaseManager()
    user, error_response = _require_superadmin(db)
    if error_response:
        return error_response
    try:
        data = request.get_json(silent=True)
        action = data.get("action") if isinstance(data, dict) else None
        events = {"shared": "action_marked_sent", "agreed": "deal_started"}
        if action not in events:
            return jsonify({"error": "Выберите этап онбординга."}), 400
        cursor = db.conn.cursor()
        cursor.execute("SELECT owner_id FROM prepared_cabinets WHERE business_id=%s", (business_id,))
        cabinet = cursor.fetchone()
        if not cabinet:
            return jsonify({"error": "Сначала подготовьте кабинет."}), 409
        record_product_event(cursor, event_name=events[action], surface="web", business_id=business_id,
            user_id=user["user_id"], target="prepared-cabinet", properties={"confirmation": "team_reported"},
            signal_source="confirmed_user_action", deduplication_key="prepared:" + cabinet["owner_id"] + ":" + action)
        db.conn.commit()
        return jsonify({"success": True})
    finally:
        db.close()


@superadmin_business_bp.route("/api/business/<business_id>/connection-help", methods=["GET", "POST"])
def request_connection_help(business_id):
    from core.auth_helpers import require_auth_from_request
    from services import connection_assistance

    user = require_auth_from_request()
    if not user:
        return jsonify({"error": "Требуется вход."}), 401
    db = DatabaseManager()
    try:
        if request.method == "GET":
            from core.auth_helpers import verify_business_access
            allowed, _ = verify_business_access(db.conn.cursor(), business_id, user)
            if not allowed or user.get("session_kind") == "demo":
                return jsonify({"error": "Нет доступа."}), 403
            response = jsonify({"requests": connection_assistance.list_requests(db.conn.cursor(), business_id, user["user_id"])})
            response.headers["Cache-Control"] = "no-store"
            return response
        request_id = connection_assistance.create(db.conn, business_id, user, request.get_json(silent=True))
        db.conn.commit()
        return jsonify({"success": True, "request_id": request_id})
    except PermissionError as error:
        return jsonify({"error": str(error)}), 403
    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    finally:
        db.close()


@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>/connection-help", methods=["PATCH"])
def update_connection_help(business_id):
    from services import connection_assistance

    db = DatabaseManager()
    _, error_response = _require_superadmin(db)
    if error_response:
        return error_response
    try:
        connection_assistance.update(db.conn.cursor(), business_id, request.get_json(silent=True))
        db.conn.commit()
        return jsonify({"success": True})
    except ValueError as error:
        return jsonify({"error": str(error)}), 409
    finally:
        db.close()


@superadmin_business_bp.route("/api/superadmin/manual-access-grants", methods=["POST"])
def create_manual_access_grant():
    db = DatabaseManager()
    actor, error_response = _require_superadmin(db)
    if error_response:
        return error_response
    payload = request.get_json(silent=True) or {}
    try:
        from services.manual_access_grants import create_manual_access_grant as grant_access

        result = grant_access(
            db.conn.cursor(),
            actor_user_id=str(actor.get("user_id") or ""),
            target_type=payload.get("target_type"),
            target_id=payload.get("target_id"),
            tariff_id=payload.get("tariff_id"),
            period_end=payload.get("period_end"),
            payment_amount_rub=payload.get("payment_amount_rub"),
            payment_reference=payload.get("payment_reference") or "",
            request_id=payload.get("request_id"),
        )
        db.conn.commit()
        return jsonify({"success": True, "grant": result})
    except ValueError as exc:
        db.conn.rollback()
        error = str(exc)
        messages = {
            "client_business_not_found": "Клиентский бизнес не найден или отключён.",
            "business_owner_not_found": "У бизнеса не найден аккаунт владельца.",
            "network_not_found": "Сеть не найдена.",
            "network_owner_not_found": "У сети не найден аккаунт владельца.",
            "network_has_no_client_businesses": "В сети нет активных клиентских точек.",
            "period_end_must_not_be_past": "Дата окончания доступа уже прошла.",
            "request_id_conflicts_with_existing_grant": "Этот запрос уже использован для другого начисления.",
        }
        return jsonify({"success": False, "error": messages.get(error, "Проверьте тариф, сумму оплаты и дату окончания доступа."), "error_code": error}), 400
    except Exception:
        db.conn.rollback()
        print(f"❌ Ошибка ручного доступа после внешней оплаты: {sys.exc_info()[1]}")
        return jsonify({"success": False, "error": "Не удалось записать оплату и выдать доступ. Изменения отменены."}), 500
    finally:
        db.close()


@superadmin_business_bp.route("/api/superadmin/manual-access-grants", methods=["GET"])
def list_manual_access_grants():
    db = DatabaseManager()
    _, error_response = _require_superadmin(db)
    if error_response:
        return error_response
    try:
        try:
            limit = min(max(int(request.args.get("limit") or 50), 1), 100)
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Некорректный размер списка."}), 400
        cursor = db.conn.cursor()
        cursor.execute(
            """SELECT access_grant.id, access_grant.request_id, access_grant.target_type, access_grant.target_id,
                      access_grant.business_ids, access_grant.user_id, owner.email AS user_email,
                      access_grant.granted_by_user_id, admin.email AS granted_by_email,
                      access_grant.tariff_id, access_grant.tier, access_grant.credit_amount,
                      access_grant.balance_before, access_grant.balance_after, access_grant.payment_amount_rub,
                      access_grant.currency, access_grant.payment_reference, access_grant.period_start,
                      access_grant.period_end, access_grant.created_at,
                      COALESCE(business.name, network.name, 'Удалённый бизнес') AS target_name
               FROM manual_access_grants access_grant
               JOIN users owner ON owner.id = access_grant.user_id
               JOIN users admin ON admin.id = access_grant.granted_by_user_id
               LEFT JOIN businesses business ON access_grant.target_type = 'business' AND business.id = access_grant.target_id
               LEFT JOIN networks network ON access_grant.target_type = 'network' AND network.id = access_grant.target_id
               ORDER BY access_grant.created_at DESC LIMIT %s""",
            (limit,),
        )
        columns = [item[0] for item in (cursor.description or [])]
        rows = []
        for value in cursor.fetchall() or []:
            rows.append(dict(value) if isinstance(value, dict) else {columns[index]: value[index] for index in range(min(len(columns), len(value)))})
        return jsonify({"success": True, "grants": rows})
    except Exception:
        print(f"❌ Ошибка загрузки ручных начислений: {sys.exc_info()[1]}")
        return jsonify({"success": False, "error": "Не удалось загрузить историю оплат вне LocalOS."}), 500
    finally:
        db.close()


@superadmin_business_bp.route("/api/superadmin/map-connections", methods=["GET"])
def admin_map_connections():
    from services.admin_map_connections import build_report

    db = DatabaseManager()
    _, error_response = _require_superadmin(db)
    if error_response:
        return error_response
    try:
        businesses = db.get_admin_map_report_businesses()
        with closing(db.conn.cursor()) as cursor:
            report = build_report(cursor, businesses)
        response = jsonify({"businesses": report})
        response.headers["Cache-Control"] = "no-store"
        return response
    except Exception:
        logger.exception("Unable to build admin map connection report")
        return jsonify({"error": "Не удалось загрузить отчёт по картам."}), 503
    finally:
        db.close()


@superadmin_business_bp.route("/api/superadmin/businesses", methods=["GET"])
def get_all_businesses():
    """Получить все бизнесы (только для суперадмина)."""
    try:
        db = DatabaseManager()
        _, error_response = _require_superadmin(db)
        if error_response:
            return error_response

        businesses = db.get_all_businesses()
        db.close()

        return jsonify({"success": True, "businesses": businesses})

    except Exception:
        exc = sys.exc_info()[1]
        print(f"❌ Ошибка получения бизнесов: {exc}")
        return jsonify({"error": str(exc)}), 500


@superadmin_business_bp.route("/api/superadmin/businesses", methods=["POST"])
def create_business():
    """Создать новый бизнес (только для суперадмина)."""
    try:
        db = DatabaseManager()
        _, error_response = _require_superadmin(db)
        if error_response:
            return error_response

        data = request.get_json()
        name = data.get("name")
        description = data.get("description", "")
        industry = data.get("industry", "")
        business_type = str(data.get("business_type") or "").strip() or None
        owner_id = data.get("owner_id")
        owner_email = str(data.get("owner_email") or "").strip().lower()
        owner_name = data.get("owner_name", "")
        owner_phone = data.get("owner_phone", "")

        if not name:
            db.close()
            return jsonify({"error": "Название бизнеса обязательно"}), 400

        if business_type:
            cursor = db.conn.cursor()
            cursor.execute("""SELECT 1 FROM businesstypes
                WHERE type_key=%s AND COALESCE(LOWER(is_active::text), '1') IN ('1', 'true', 't')""",
                (business_type,))
            if not cursor.fetchone():
                db.close()
                return jsonify({"error": "Выберите доступный тип бизнеса из списка"}), 400

        if owner_email and not owner_id:
            existing_user = db.get_user_by_email(owner_email)
            if existing_user:
                owner_id = existing_user["id"]
            else:
                cursor = db.conn.cursor()
                owner_id = str(uuid.uuid4())

                try:
                    cursor.execute(
                        """
                        INSERT INTO Users (id, email, name, phone, created_at, is_active, is_verified)
                        VALUES (%s, %s, %s, %s, %s, %s, %s)
                        """,
                        (
                            owner_id,
                            owner_email,
                            owner_name or None,
                            owner_phone or None,
                            datetime.now().isoformat(),
                            True,
                            False,
                        ),
                    )

                except Exception:
                    exc = sys.exc_info()[1]
                    db.conn.rollback()
                    db.close()
                    print(f"❌ Ошибка создания пользователя: {exc}")
                    traceback.print_exc()
                    return jsonify({"error": f"Ошибка создания пользователя: {str(exc)}"}), 400

        if not owner_id:
            db.close()
            return jsonify({"error": "Необходимо указать owner_id или owner_email для создания бизнеса"}), 400

        try:
            is_network = data.get("is_network") is True
            if is_network:
                business_id = db.create_network(name, owner_id, description, commit=False)
                if business_type:
                    db.conn.cursor().execute("UPDATE businesses SET business_type=%s WHERE id=%s",
                                             (business_type, business_id))
            else:
                business_id = db.create_business(name, description, industry or business_type or "", owner_id,
                                                 business_type=business_type)
            from services.initial_business_setup import begin_new_cabinet
            begin_new_cabinet(db.conn.cursor(), business_id, 'staff')
            db.conn.commit()
            db.close()
            return jsonify({"success": True, "business_id": business_id, "owner_id": owner_id, "is_network": is_network})
        except Exception:
            exc = sys.exc_info()[1]
            db.conn.rollback()
            db.close()
            print(f"❌ Ошибка создания бизнеса: {exc}")
            traceback.print_exc()
            return jsonify({"error": f"Ошибка создания бизнеса: {str(exc)}"}), 500

    except Exception:
        exc = sys.exc_info()[1]
        print(f"❌ Ошибка создания бизнеса: {exc}")
        traceback.print_exc()
        return jsonify({"error": str(exc)}), 500


@superadmin_business_bp.route("/api/superadmin/networks/<network_id>/members", methods=["POST"])
def add_network_member(network_id):
    """Create or attach a regular user to all businesses in a network."""
    db = DatabaseManager()
    try:
        actor, error_response = _require_superadmin(db)
        if error_response:
            return error_response

        data = request.get_json(silent=True) or {}
        email = str(data.get("email") or "").strip().lower()
        name = str(data.get("name") or "").strip()
        role = str(data.get("role") or "member").strip().lower()
        if not email or "@" not in email:
            return jsonify({"error": "Укажите корректный email"}), 400
        if role not in {"manager", "member", "viewer"}:
            return jsonify({"error": "Недопустимая роль"}), 400

        cursor = db.conn.cursor()
        cursor.execute("SELECT id, name FROM networks WHERE id = %s LIMIT 1", (network_id,))
        network = cursor.fetchone()
        if not network:
            return jsonify({"error": "Сеть не найдена"}), 404
        network_name = network.get("name") if hasattr(network, "keys") else network[1]

        existing_user = db.get_user_by_email(email)
        account_created = existing_user is None
        if existing_user:
            user_id = existing_user["id"]
            cursor.execute(
                "UPDATE users SET is_active = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
                (user_id,),
            )
        else:
            user_id = str(uuid.uuid4())
            cursor.execute(
                """
                INSERT INTO users (id, email, name, created_at, updated_at, is_active, is_verified)
                VALUES (%s, %s, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, TRUE, FALSE)
                """,
                (user_id, email, name or None),
            )

        cursor.execute(
            """
            INSERT INTO network_members (
                id, network_id, user_id, role, status, created_by_user_id,
                created_at, updated_at
            ) VALUES (%s, %s, %s, %s, 'active', %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (network_id, user_id) DO UPDATE SET
                role = EXCLUDED.role,
                status = 'active',
                updated_at = CURRENT_TIMESTAMP
            """,
            (str(uuid.uuid4()), network_id, user_id, role, actor["user_id"]),
        )
        db.conn.commit()
        db.close()
        db = None

        setup_url = None
        email_sent = False
        setup_result = create_password_setup_token(user_id)
        if not setup_result.get("error"):
            setup_url = build_password_setup_link(email, setup_result["verification_token"])
            email_sent = bool(send_password_setup_email(email, name or None, setup_result["verification_token"]))

        return jsonify(
            {
                "success": True,
                "user_id": user_id,
                "email": email,
                "network_id": network_id,
                "network_name": network_name,
                "role": role,
                "account_created": account_created,
                "email_sent": email_sent,
                "setup_url": setup_url,
            }
        ), 201 if account_created else 200
    except Exception:
        exc = sys.exc_info()[1]
        if db is not None:
            db.conn.rollback()
        return jsonify({"error": str(exc)}), 500
    finally:
        if db is not None:
            db.close()


@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>/members", methods=["POST"])
def add_business_member(business_id):
    """Create or attach a regular user to one business."""
    db = DatabaseManager()
    try:
        actor, error_response = _require_superadmin(db)
        if error_response:
            return error_response

        data = request.get_json(silent=True) or {}
        email = str(data.get("email") or "").strip().lower()
        name = str(data.get("name") or "").strip()
        role = str(data.get("role") or "member").strip().lower()
        if not email or "@" not in email:
            return jsonify({"error": "Укажите корректный email"}), 400
        if role not in {"manager", "member", "viewer"}:
            return jsonify({"error": "Недопустимая роль"}), 400

        cursor = db.conn.cursor()
        cursor.execute("SELECT id, name FROM businesses WHERE id = %s LIMIT 1", (business_id,))
        business = cursor.fetchone()
        if not business:
            return jsonify({"error": "Бизнес не найден"}), 404
        business_name = business.get("name") if hasattr(business, "keys") else business[1]

        existing_user = db.get_user_by_email(email)
        account_created = existing_user is None
        if existing_user:
            user_id = existing_user["id"]
            cursor.execute(
                "UPDATE users SET is_active = TRUE, updated_at = CURRENT_TIMESTAMP WHERE id = %s",
                (user_id,),
            )
        else:
            user_id = str(uuid.uuid4())
            cursor.execute(
                """
                INSERT INTO users (id, email, name, created_at, updated_at, is_active, is_verified)
                VALUES (%s, %s, %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, TRUE, FALSE)
                """,
                (user_id, email, name or None),
            )

        cursor.execute(
            """
            INSERT INTO business_members (
                id, business_id, user_id, role, status, created_by_user_id,
                created_at, updated_at
            ) VALUES (%s, %s, %s, %s, 'active', %s, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (business_id, user_id) DO UPDATE SET
                role = EXCLUDED.role,
                status = 'active',
                updated_at = CURRENT_TIMESTAMP
            """,
            (str(uuid.uuid4()), business_id, user_id, role, actor["user_id"]),
        )
        db.conn.commit()
        db.close()
        db = None

        setup_url = None
        email_sent = False
        setup_result = create_password_setup_token(user_id)
        if not setup_result.get("error"):
            setup_url = build_password_setup_link(email, setup_result["verification_token"])
            email_sent = bool(send_password_setup_email(email, name or None, setup_result["verification_token"]))

        return jsonify(
            {
                "success": True,
                "user_id": user_id,
                "email": email,
                "business_id": business_id,
                "business_name": business_name,
                "role": role,
                "account_created": account_created,
                "email_sent": email_sent,
                "setup_url": setup_url,
            }
        ), 201 if account_created else 200
    except Exception:
        exc = sys.exc_info()[1]
        if db is not None:
            db.conn.rollback()
        return jsonify({"error": str(exc)}), 500
    finally:
        if db is not None:
            db.close()


@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>", methods=["PUT"])
def update_business(business_id):
    """Обновить бизнес (только для суперадмина)."""
    try:
        db = DatabaseManager()
        _, error_response = _require_superadmin(db)
        if error_response:
            return error_response

        data = request.get_json()
        name = data.get("name")
        description = data.get("description")
        industry = data.get("industry")

        db.update_business(business_id, name, description, industry)
        db.close()

        return jsonify({"success": True})

    except Exception:
        exc = sys.exc_info()[1]
        print(f"❌ Ошибка обновления бизнеса: {exc}")
        return jsonify({"error": str(exc)}), 500


@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>/send-credentials", methods=["POST"])
def send_business_credentials(business_id):
    """Отправить данные для входа владельцу бизнеса (только для суперадмина)."""
    try:
        db = DatabaseManager()
        _, error_response = _require_superadmin(db)
        if error_response:
            return error_response

        cursor = db.conn.cursor()
        cursor.execute(
            """
            SELECT b.*, u.email, u.name owner_name
            FROM Businesses b
            LEFT JOIN Users u ON b.owner_id = u.id
            WHERE b.id = %s
            """,
            (business_id,),
        )
        business_row = cursor.fetchone()

        if not business_row:
            db.close()
            return jsonify({"error": "Бизнес не найден"}), 404

        business = dict(business_row)
        owner_email = business.get("email")

        if not owner_email:
            db.close()
            return jsonify({"error": "У бизнеса не указан email владельца"}), 400

        owner_id = business.get("owner_id")
        if not owner_id:
            db.close()
            return jsonify({"error": "У бизнеса не указан владелец"}), 400

        owner_user = get_user_by_id(owner_id)
        if not owner_user:
            db.close()
            return jsonify({"error": "Владелец бизнеса не найден"}), 404

        temp_password = None
        if not owner_user.get("password_hash"):
            temp_password = secrets.token_urlsafe(12)
            set_password(owner_id, temp_password)
            print(f"✅ Сгенерирован временный пароль для {owner_email}")

        login_url = "https://beautybot.pro/login"
        subject = f"Данные для входа в личный кабинет {business.get('name', 'BeautyBot')}"

        if temp_password:
            body = f"""
Здравствуйте, {business.get('owner_name', '')}!

Ваш бизнес "{business.get('name', '')}" был зарегистрирован в системе BeautyBot.

Данные для входа в личный кабинет:
Email: {owner_email}
Пароль: {temp_password}

Пожалуйста, войдите в систему по ссылке: {login_url}

После первого входа рекомендуется изменить пароль в настройках профиля.

---
С уважением,
Команда BeautyBot
            """
        else:
            body = f"""
Здравствуйте, {business.get('owner_name', '')}!

Ваш бизнес "{business.get('name', '')}" зарегистрирован в системе BeautyBot.

Для входа в личный кабинет используйте ваш существующий пароль:
Email: {owner_email}

Войти в систему: {login_url}

Если вы забыли пароль, воспользуйтесь функцией восстановления пароля на странице входа.

---
С уважением,
Команда BeautyBot
            """

        email_sent = email_delivery.send_email(owner_email, subject, body)
        db.close()

        if email_sent:
            return jsonify(
                {
                    "success": True,
                    "message": f"Данные для входа отправлены на {owner_email}",
                    "password_generated": temp_password is not None,
                }
            )
        return jsonify({"error": "Не удалось отправить email"}), 500

    except Exception:
        exc = sys.exc_info()[1]
        print(f"❌ Ошибка отправки credentials: {exc}")
        traceback.print_exc()
        return jsonify({"error": str(exc)}), 500


@superadmin_business_bp.route("/api/superadmin/businesses/<business_id>", methods=["DELETE"])
def delete_business(business_id):
    """Удалить бизнес (только для суперадмина)."""
    try:
        db = DatabaseManager()
        _, error_response = _require_superadmin(db)
        if error_response:
            return error_response

        print(f"🔍 DELETE запрос для бизнеса: {business_id}")
        success = db.delete_business(business_id)
        db.close()

        if success:
            return jsonify({"success": True, "message": "Бизнес удалён навсегда"})
        return jsonify({"error": "Бизнес не найден или не удалось удалить"}), 404

    except Exception:
        exc = sys.exc_info()[1]
        print(f"❌ Ошибка удаления бизнеса: {exc}")
        traceback.print_exc()
        return jsonify({"error": str(exc)}), 500
