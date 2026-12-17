from __future__ import annotations

import copy
from datetime import datetime, timedelta, timezone

import auth_system
import main
from database_manager import DBConnectionWrapper
from psycopg2.extras import RealDictRow


class _ResetDatabase:
    def __init__(self, *, reset_expires_at: datetime, fail_session_revoke: bool = False):
        self.fail_session_revoke = fail_session_revoke
        self.connections = []
        self.state = {
            "users": {
                "user-1": {
                    "id": "user-1",
                    "email": "owner@example.com",
                    "password_hash": auth_system.hash_password("old-password"),
                    "reset_token": "valid-reset-token",
                    "reset_token_expires": reset_expires_at,
                    "is_active": True,
                    "is_superadmin": False,
                },
                "user-2": {
                    "id": "user-2",
                    "email": "other@example.com",
                    "password_hash": auth_system.hash_password("other-password"),
                    "reset_token": None,
                    "reset_token_expires": None,
                    "is_active": True,
                    "is_superadmin": False,
                },
            },
            "sessions": {
                "old-owner-session": {"user_id": "user-1", "expires_at": datetime.now() + timedelta(days=7)},
                "other-user-session": {"user_id": "user-2", "expires_at": datetime.now() + timedelta(days=7)},
            },
        }

    def connection(self):
        connection = _ResetConnection(self)
        self.connections.append(connection)
        return connection


class _ResetConnection:
    """A small transactional PostgreSQL-shaped fake: uncommitted writes are discarded."""

    def __init__(self, database: _ResetDatabase):
        self._database = database
        self.state = copy.deepcopy(database.state)
        self.closed = False
        self.committed = False
        self.rolled_back = False
        self.queries = []

    def cursor(self):
        return _ResetCursor(self)

    def commit(self):
        self._database.state = copy.deepcopy(self.state)
        self.committed = True

    def rollback(self):
        self.rolled_back = True
        self.state = copy.deepcopy(self._database.state)

    def close(self):
        self.closed = True


class _ResetCursor:
    def __init__(self, connection: _ResetConnection):
        self.connection = connection
        self._row = None
        self.rowcount = 0

    def execute(self, query, params=None):
        normalized = " ".join(query.lower().split())
        params = params or ()
        self.connection.queries.append((query, params))
        self._row = None
        self.rowcount = 0

        if "select id, reset_token, reset_token_expires" in normalized:
            email, token = params
            row = next(
                (
                    user
                    for user in self.connection.state["users"].values()
                    if user["email"].lower() == email and user["reset_token"] == token
                ),
                None,
            )
            self._row = RealDictRow(
                (key, row[key]) for key in ("id", "reset_token", "reset_token_expires")
            ) if row else None
            return

        if "select id from users where id" in normalized:
            user = self.connection.state["users"].get(params[0])
            self._row = {"id": user["id"]} if user else None
            return

        if "from usersessions s" in normalized and "join users u" in normalized:
            token = params[0]
            session = self.connection.state["sessions"].get(token)
            if not session or session["expires_at"] <= datetime.now():
                return
            user = self.connection.state["users"][session["user_id"]]
            self._row = {
                "user_id": user["id"],
                "expires_at": session["expires_at"],
                "email": user["email"],
                "name": None,
                "phone": None,
                "is_active": user["is_active"],
                "is_superadmin": user["is_superadmin"],
                "session_id": token,
                "session_kind": "standard",
                "scope_business_id": None,
            }
            return

        if normalized.startswith("update users"):
            user_id = params[-1]
            user = self.connection.state["users"][user_id]
            if "password_hash" in normalized:
                user["password_hash"] = params[0]
            if "reset_token = null" in normalized:
                user["reset_token"] = None
                user["reset_token_expires"] = None
            self.rowcount = 1
            return

        if normalized.startswith("delete from usersessions where user_id"):
            if self.connection._database.fail_session_revoke:
                raise RuntimeError("synthetic session delete failure")
            user_id = params[0]
            deleted = [token for token, session in self.connection.state["sessions"].items() if session["user_id"] == user_id]
            for token in deleted:
                del self.connection.state["sessions"][token]
            self.rowcount = len(deleted)
            return

        raise AssertionError(f"Unexpected query: {query}")

    def fetchone(self):
        return self._row


def _install_database(monkeypatch, database: _ResetDatabase):
    # main uses the compatibility wrapper; auth_system uses raw RealDictCursor.
    monkeypatch.setattr(main, "get_db_connection", lambda: DBConnectionWrapper(database.connection()))
    monkeypatch.setattr(auth_system, "get_db_connection", database.connection)


def test_confirm_reset_accepts_runtime_hybrid_row_and_revokes_only_reset_users_sessions(monkeypatch):
    database = _ResetDatabase(reset_expires_at=datetime.now() + timedelta(hours=1))
    _install_database(monkeypatch, database)
    monkeypatch.setattr(auth_system, "set_password", lambda *_args: (_ for _ in ()).throw(AssertionError("nested set_password")))

    response = main.app.test_client().post(
        "/api/auth/confirm-reset",
        json={"email": "owner@example.com", "token": "valid-reset-token", "password": "new-password"},
    )

    assert response.status_code == 200
    assert response.get_json() == {"success": True, "message": "Пароль успешно изменен"}
    owner = database.state["users"]["user-1"]
    assert auth_system.verify_password("new-password", owner["password_hash"])
    assert owner["reset_token"] is None
    assert owner["reset_token_expires"] is None
    assert auth_system.verify_session("old-owner-session") is None
    assert auth_system.verify_session("other-user-session")["user_id"] == "user-2"
    route_connection = database.connections[0]
    assert route_connection.committed is True
    assert route_connection.closed is True
    assert "FOR UPDATE" in route_connection.queries[0][0]


def test_confirm_reset_rejects_expired_token_without_changing_password_or_sessions(monkeypatch):
    database = _ResetDatabase(reset_expires_at=datetime.now() - timedelta(seconds=1))
    _install_database(monkeypatch, database)
    before = copy.deepcopy(database.state)

    response = main.app.test_client().post(
        "/api/auth/confirm-reset",
        json={"email": "owner@example.com", "token": "valid-reset-token", "password": "new-password"},
    )

    assert response.status_code == 400
    assert response.get_json() == {"error": "Токен истек"}
    assert database.state == before
    assert database.connections[0].closed is True
    assert database.connections[0].committed is False


def test_confirm_reset_rejects_invalid_token_without_changing_password_or_sessions(monkeypatch):
    database = _ResetDatabase(reset_expires_at=datetime.now() + timedelta(hours=1))
    _install_database(monkeypatch, database)
    before = copy.deepcopy(database.state)

    response = main.app.test_client().post(
        "/api/auth/confirm-reset",
        json={"email": "owner@example.com", "token": "wrong-token", "password": "new-password"},
    )

    assert response.status_code == 400
    assert response.get_json() == {"error": "Неверный токен"}
    assert database.state == before
    assert database.connections[0].closed is True
    assert database.connections[0].committed is False


def test_confirm_reset_rolls_back_password_and_token_when_session_revocation_fails(monkeypatch):
    database = _ResetDatabase(
        reset_expires_at=datetime.now() + timedelta(hours=1),
        fail_session_revoke=True,
    )
    _install_database(monkeypatch, database)
    before = copy.deepcopy(database.state)

    response = main.app.test_client().post(
        "/api/auth/confirm-reset",
        json={"email": "owner@example.com", "token": "valid-reset-token", "password": "new-password"},
    )

    assert response.status_code == 500
    assert database.state == before
    assert database.connections[0].rolled_back is True
    assert database.connections[0].closed is True


def test_confirm_reset_rejects_non_object_or_wrongly_typed_payload_without_writes(monkeypatch):
    database = _ResetDatabase(reset_expires_at=datetime.now() + timedelta(hours=1))
    _install_database(monkeypatch, database)
    before = copy.deepcopy(database.state)
    client = main.app.test_client()

    non_object = client.post(
        "/api/auth/confirm-reset",
        json=["not", "an", "object"],
        environ_overrides={"REMOTE_ADDR": "127.0.0.21"},
    )
    wrong_type = client.post(
        "/api/auth/confirm-reset",
        json={"email": "owner@example.com", "token": 123, "password": "new-password"},
        environ_overrides={"REMOTE_ADDR": "127.0.0.22"},
    )

    assert non_object.status_code == 400
    assert wrong_type.status_code == 400
    assert database.state == before


def test_confirm_reset_consumes_an_iso_timestamp_token_once(monkeypatch):
    database = _ResetDatabase(reset_expires_at=datetime.now() + timedelta(hours=1))
    database.state["users"]["user-1"]["reset_token_expires"] = database.state["users"]["user-1"]["reset_token_expires"].isoformat()
    _install_database(monkeypatch, database)
    client = main.app.test_client()
    payload = {"email": "owner@example.com", "token": "valid-reset-token", "password": "new-password"}

    first = client.post("/api/auth/confirm-reset", json=payload, environ_overrides={"REMOTE_ADDR": "127.0.0.31"})
    replay = client.post("/api/auth/confirm-reset", json=payload, environ_overrides={"REMOTE_ADDR": "127.0.0.32"})

    assert first.status_code == 200
    assert replay.status_code == 400
    assert replay.get_json() == {"error": "Неверный токен"}


def test_confirm_reset_accepts_an_aware_postgres_expiry(monkeypatch):
    database = _ResetDatabase(reset_expires_at=datetime.now(timezone.utc) + timedelta(hours=1))
    _install_database(monkeypatch, database)

    response = main.app.test_client().post(
        "/api/auth/confirm-reset",
        json={"email": "owner@example.com", "token": "valid-reset-token", "password": "new-password"},
        environ_overrides={"REMOTE_ADDR": "127.0.0.41"},
    )

    assert response.status_code == 200


def test_concurrent_reset_consumes_token_once_on_postgres(postgres_container, monkeypatch):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from uuid import uuid4

    import psycopg2
    from psycopg2 import sql

    dsn = postgres_container.get_connection_url().replace("postgresql+psycopg2://", "postgresql://", 1)
    schema = "reset_test_" + uuid4().hex
    token = uuid4().hex
    barrier = Barrier(2)

    def use_token(index):
        with main.app.test_client() as client:
            barrier.wait(timeout=10)
            response = client.post(
                "/api/auth/confirm-reset",
                json={"email": "user@example.invalid", "token": token, "password": f"test-password-{index}"},
                environ_overrides={"REMOTE_ADDR": f"127.0.0.{51 + index}"},
            )
            return response.status_code

    connection = psycopg2.connect(dsn)
    try:
        with connection, connection.cursor() as cursor:
            cursor.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(schema)))
            cursor.execute(sql.SQL("SET search_path TO {}").format(sql.Identifier(schema)))
            cursor.execute("""CREATE TABLE users (
                id text PRIMARY KEY, email text, password_hash text, reset_token text,
                reset_token_expires timestamptz, updated_at timestamptz)""")
            cursor.execute("CREATE TABLE usersessions(user_id text)")
            cursor.execute("""INSERT INTO users VALUES
                ('u1','user@example.invalid','old',%s,now()+interval '10 minutes',now())""", (token,))
            cursor.execute("INSERT INTO usersessions VALUES ('u1'),('u2')")
        monkeypatch.setenv("DATABASE_URL", psycopg2.extensions.make_dsn(dsn, options=f"-csearch_path={schema}"))
        with ThreadPoolExecutor(max_workers=2) as pool:
            codes = list(pool.map(use_token, [0, 1]))
        assert sorted(codes) == [200, 400]
        with connection, connection.cursor() as cursor:
            cursor.execute("SELECT reset_token, password_hash FROM users WHERE id='u1'")
            reset, hashed = cursor.fetchone()
            assert reset is None
            assert auth_system.verify_password(f"test-password-{codes.index(200)}", hashed)
            cursor.execute("SELECT user_id FROM usersessions")
            assert cursor.fetchall() == [("u2",)]
    finally:
        try:
            with connection, connection.cursor() as cursor:
                cursor.execute(sql.SQL("DROP SCHEMA IF EXISTS {} CASCADE").format(sql.Identifier(schema)))
        finally:
            connection.close()
