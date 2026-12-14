"""Fail-closed scope for the repository's explicit local CI database.

This is a test fixture boundary, not permission to use a working database.
No connection is opened on import. Connection strings are never logged.
"""

import os
import re
import uuid
from urllib.parse import unquote, urlsplit

import psycopg2
from psycopg2 import sql
from psycopg2.extensions import parse_dsn
from psycopg2.extras import RealDictCursor


FORBIDDEN_ENV = (
    "PGHOST",
    "PGHOSTADDR",
    "PGPORT",
    "PGDATABASE",
    "PGUSER",
    "PGSERVICE",
    "PGSERVICEFILE",
    "PGSYSCONFDIR",
    "PGOPTIONS",
)
DATABASE_NAME = "localos_ci_test"


def validated_local_test_dsn(value):
    """Accept only an explicit loopback URI for the documented CI database."""
    if any(name in os.environ for name in FORBIDDEN_ENV):
        raise ValueError("test database environment overrides are forbidden")
    try:
        if not isinstance(value, str) or not value or any(ord(c) < 32 for c in value):
            raise ValueError()
        parsed = urlsplit(value)
        if (
            parsed.scheme not in {"postgres", "postgresql"}
            or parsed.hostname not in {"127.0.0.1", "::1"}
            or parsed.port is None
            or not 1 <= parsed.port <= 65535
            or not parsed.username
            or parsed.path != "/" + DATABASE_NAME
            or "?" in value
            or "#" in value
        ):
            raise ValueError()
        effective = parse_dsn(value)
        expected = {
            "host": parsed.hostname,
            "port": str(parsed.port),
            "dbname": DATABASE_NAME,
            "user": unquote(parsed.username),
        }
        if set(effective) - (set(expected) | {"password"}):
            raise ValueError()
        if any(effective.get(key) != item for key, item in expected.items()):
            raise ValueError()
    except Exception:
        raise ValueError("explicit local CI PostgreSQL URI required") from None
    return value


def _one(connection, statement, parameters=None):
    cursor = connection.cursor()
    try:
        cursor.execute(statement, parameters)
        row = cursor.fetchone()
        return dict(row) if row is not None else None
    finally:
        cursor.close()


def connection_identity(connection):
    return _one(
        connection,
        """SELECT current_database() database_name,
        session_user database_user, inet_server_addr()::text server_address,
        inet_server_port() server_port, pg_postmaster_start_time() server_started""",
    )


def schema_identity(connection, name):
    return _one(
        connection, "SELECT oid, nspowner FROM pg_namespace WHERE nspname=%s", (name,)
    )


def _role_identity(connection):
    return _one(
        connection,
        "SELECT oid, rolname FROM pg_roles WHERE rolname=session_user",
    )


def _assert_connection_target(dsn, connection, identity, expected_identity=None):
    validated_local_test_dsn(dsn)
    requested = parse_dsn(dsn)
    effective = connection.get_dsn_parameters()
    if any(
        effective.get(key) != requested[key]
        for key in ("host", "port", "dbname", "user")
    ):
        raise ValueError("test database connection target mismatch")
    if (
        not identity
        or identity["database_name"] != requested["dbname"]
        or identity["database_user"] != requested["user"]
        or not identity["server_address"]
        or not identity["server_port"]
        or not identity["server_started"]
    ):
        raise ValueError("test database server identity mismatch")
    if expected_identity is not None and identity != expected_identity:
        raise ValueError("test database cluster identity changed")


def connect_to_owned_voice_schema(dsn, primary_connection, schema_name):
    """Open one admitted secondary session in an already-owned voice schema."""
    validated_local_test_dsn(dsn)
    if not re.fullmatch(r"voice_[0-9a-f]{32}", schema_name):
        raise ValueError("unsupported owned voice schema")

    primary_identity = connection_identity(primary_connection)
    _assert_connection_target(dsn, primary_connection, primary_identity)
    owned_schema = schema_identity(primary_connection, schema_name)
    primary_role = _role_identity(primary_connection)
    if (
        not owned_schema
        or not primary_role
        or owned_schema["nspowner"] != primary_role["oid"]
        or primary_role["rolname"] != primary_identity["database_user"]
    ):
        raise ValueError("owned voice schema identity mismatch")

    connection = psycopg2.connect(
        dsn, cursor_factory=RealDictCursor, connect_timeout=5
    )
    try:
        secondary_identity = connection_identity(connection)
        _assert_connection_target(
            dsn,
            connection,
            secondary_identity,
            expected_identity=primary_identity,
        )
        secondary_schema = schema_identity(connection, schema_name)
        secondary_role = _role_identity(connection)
        if (
            secondary_schema != owned_schema
            or not secondary_role
            or secondary_role != primary_role
            or secondary_schema["nspowner"] != secondary_role["oid"]
        ):
            raise ValueError("owned voice schema identity changed")
        IsolatedTestSchema._execute(
            connection,
            sql.SQL("SET search_path TO {}").format(sql.Identifier(schema_name)),
        )
        if _one(connection, "SELECT current_schema() name") != {"name": schema_name}:
            raise ValueError("test schema selection failed")
        connection.commit()
    except BaseException:
        connection.close()
        raise
    return connection


class IsolatedTestSchema:
    """Own one UUID schema; every additional connection is identity-checked."""

    def __init__(self, dsn, prefix):
        self.dsn = validated_local_test_dsn(dsn)
        if prefix not in {"test_sheet_provider_", "plan_", "registration_"}:
            raise ValueError("unsupported test schema namespace")
        self.name = prefix + uuid.uuid4().hex
        self.connections = []
        self.identity = None
        self.owned_schema = None
        self.first = self._connect()
        try:
            self.identity = connection_identity(self.first)
            self._assert_target(self.first, self.identity)
            self._execute(
                self.first,
                sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(self.name)),
            )
            self.owned_schema = schema_identity(self.first, self.name)
            if not self.owned_schema:
                raise ValueError("created test schema identity missing")
            self._set_schema(self.first)
        except BaseException:
            # CREATE is still uncommitted; closing rolls it back, never DROP an
            # existing/colliding schema. Do not replace this with IF NOT EXISTS.
            self.first.close()
            raise

    def _connect(self):
        validated_local_test_dsn(self.dsn)
        return psycopg2.connect(
            self.dsn, cursor_factory=RealDictCursor, connect_timeout=5
        )

    @staticmethod
    def _execute(connection, statement):
        cursor = connection.cursor()
        try:
            cursor.execute(statement)
        finally:
            cursor.close()

    def _assert_target(self, connection, identity):
        _assert_connection_target(
            self.dsn,
            connection,
            identity,
            expected_identity=self.identity,
        )

    def _set_schema(self, connection):
        if schema_identity(connection, self.name) != self.owned_schema:
            raise ValueError("test schema identity changed")
        self._execute(
            connection,
            sql.SQL("SET search_path TO {}").format(sql.Identifier(self.name)),
        )
        if _one(connection, "SELECT current_schema() name") != {"name": self.name}:
            raise ValueError("test schema selection failed")

    def bind(self, connection):
        """Check a runtime wrapper before any test DDL/write or search_path."""
        try:
            validated_local_test_dsn(self.dsn)
            self._assert_target(connection, connection_identity(connection))
            self._set_schema(connection)
            connection.commit()
        except BaseException:
            connection.close()
            raise
        self.connections.append(connection)
        return connection

    def connect(self):
        return self.bind(self._connect())

    def close(self):
        """Close readers first; never drop a schema whose identity changed."""
        try:
            close_failed = False
            for connection in self.connections:
                if not connection.closed:
                    try:
                        connection.close()
                    except Exception:
                        close_failed = True
            if close_failed:
                raise ValueError("test connection cleanup failed; schema retained")
            self.first.rollback()
            self._assert_target(self.first, connection_identity(self.first))
            observed = schema_identity(self.first, self.name)
            if observed is None:
                # A failed setup may have rolled back the uncommitted CREATE.
                return
            if observed != self.owned_schema or not re.fullmatch(
                r"(?:test_sheet_provider_|plan_|registration_)[0-9a-f]{32}", self.name
            ):
                raise ValueError("refusing cleanup of changed test schema")
            self._execute(
                self.first,
                sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(self.name)),
            )
            self.first.commit()
        finally:
            self.first.close()
