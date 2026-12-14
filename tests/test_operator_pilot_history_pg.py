"""Exercise real access and conversation queries on a new pilot workspace."""
import os
from types import SimpleNamespace

import psycopg2
import pytest
from flask import Flask
from psycopg2.extras import RealDictCursor

from api import operator_api
from tests.helpers.postgres_safety import validated_local_test_dsn


@pytest.fixture
def chat_history(monkeypatch):
    target = os.environ.get("LOCALOS_TEST_DATABASE_URL")
    if not target:
        pytest.skip("Requires isolated PostgreSQL")
    db = psycopg2.connect(validated_local_test_dsn(target), cursor_factory=RealDictCursor,
                          options="-c search_path=pg_temp")
    try:
        with db.cursor() as cursor:
            cursor.execute("""
                CREATE TEMP TABLE businesses(id text, owner_id text, network_id text, is_active boolean);
                CREATE TEMP TABLE business_members(business_id text, user_id text, status text);
                CREATE TEMP TABLE network_members(network_id text, user_id text, status text);
                CREATE TEMP TABLE networks(id text, owner_id text);
                CREATE TEMP TABLE operatorconversations(id text, business_id text, user_id text,
                    channel text, status text, updated_at timestamptz DEFAULT now());
                CREATE TEMP TABLE operatormessages(id text, business_id text, conversation_id text,
                    role text, content text, capability text, status text, result_json jsonb,
                    created_at timestamptz DEFAULT now());
                INSERT INTO businesses VALUES ('point','owner',NULL,true), ('other','someone',NULL,true);
            """)
        app = Flask(__name__)
        app.testing = True
        app.register_blueprint(operator_api.operator_bp)
        monkeypatch.setattr(operator_api, "DatabaseManager", lambda: SimpleNamespace(conn=db, close=lambda: None))
        monkeypatch.setattr(operator_api, "require_auth_from_request", lambda: {"user_id": "owner"})
        yield app.test_client(), db
    finally:
        db.close()


ROUTE = "/api/operator/conversations/current?channel=web&limit=100&business_id="


def test_new_workspace_chat_can_open_and_reload(chat_history):
    client, db = chat_history
    first = client.get(ROUTE + "point")
    assert first.status_code == 200
    assert first.get_json() == {"success": True, "conversation": None, "messages": []}
    with db.cursor() as cursor:
        cursor.execute("""
            INSERT INTO operatorconversations(id,business_id,user_id,channel,status) VALUES
                ('mine','point','owner','web','active'), ('staff','point','staff','web','active');
            INSERT INTO operatormessages(id,business_id,conversation_id,role,content) VALUES
                ('1','point','mine','assistant','Сверили данные'),
                ('2','point','staff','assistant','Отдельный диалог'),
                ('3','other','mine','assistant','Другая точка');
        """)
    reply = client.get(ROUTE + "point")
    assert reply.status_code == 200
    assert reply.get_json()["conversation"]["id"] == "mine"
    assert [m["id"] for m in reply.get_json()["messages"]] == ["1"]


def test_new_workspace_chat_keeps_access_boundary(chat_history, monkeypatch):
    client, db = chat_history
    assert client.get(ROUTE + "other").status_code == 403
    assert client.get(ROUTE + "missing").status_code == 404
    monkeypatch.setattr(operator_api, "require_auth_from_request", lambda: None)
    assert client.get(ROUTE + "point").status_code == 401
