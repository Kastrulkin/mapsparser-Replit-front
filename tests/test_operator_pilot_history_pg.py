"""Exercise real access and conversation queries on a new pilot workspace."""
import os
from types import SimpleNamespace

import psycopg2
import pytest
from flask import Flask
from psycopg2.extras import RealDictCursor

from api import operator_api
from services.operator_query import read_reviews_request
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


def test_review_result_uses_owned_branch_and_preserves_unanswered_filter(chat_history, monkeypatch):
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT", "1")
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "point")
    _, db = chat_history
    cursor = db.cursor()
    cursor.execute("""
        ALTER TABLE businesses ADD COLUMN name text;
        UPDATE businesses SET name='Рога и копыта' WHERE id='point';
        CREATE TEMP TABLE companies(id text, canonical_name text);
        CREATE TEMP TABLE company_locations(id text, company_id text, display_name text);
        CREATE TEMP TABLE business_company_links(business_id text, company_id text, company_location_id text, relation_role text);
        CREATE TEMP TABLE externalbusinessreviews(id text, business_id text, company_location_id text,
            source text DEFAULT 'yandex_maps', external_review_id text, rating integer, author_name text,
            text text, response_text text, is_current boolean, published_at timestamptz,
            created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
        INSERT INTO companies VALUES ('a','Название компании'), ('b','Чужая компания');
        INSERT INTO company_locations VALUES ('1','a','Оливер'),('2','b','Чужая точка'),('3','a',' ');
        INSERT INTO business_company_links VALUES ('point','a','1','owner'),('point','a','1','owner'),
            ('point','a','3','owner'),('other','b','2','owner'),('point','b','2','competitor');
        INSERT INTO externalbusinessreviews (id,business_id,company_location_id,text,response_text,is_current) VALUES
            ('new','point','1','Спасибо',NULL,true),('old','point','1','Архив',NULL,false),
            ('other','other','2','Чужой отзыв',NULL,true),('answered','point','3','Очень хорошо','Спасибо!',true),
            ('unlinked','point','2','Без привязки','Спасибо!',true);
    """)
    result = read_reviews_request(cursor, "point", "Покажи отзывы без ответа")
    assert result["count"] == 1
    assert result["chat_response"].startswith("Отзывы без ответа · 1\n")
    assert "Яндекс Карты" in result["chat_response"]
    assert result["items"][0]["business_name"] == "Оливер"
    assert "Оливер" in result["chat_response"] and "Рога" not in result["chat_response"]
    assert result["result_ref"]["href"] == "/dashboard/card?tab=reviews&review_filter=needs_reply"
    assert result["ui_actions"][0]["href"] == result["result_ref"]["href"]
    assert result["ui_actions"][0]["label"] == result["result_ref"]["label"] == "Открыть отзывы без ответа"
    all_reviews = read_reviews_request(cursor, "point", "Покажи все отзывы")
    assert all_reviews["result_ref"]["href"] == "/dashboard/card?tab=reviews"
    assert {row["id"]: row["business_name"] for row in all_reviews["items"]} == {
        "new": "Оливер", "answered": "Название компании", "unlinked": "Рога и копыта",
    }
    assert "Чужая" not in all_reviews["chat_response"]

    for flag, target in [("1", "other"), ("0", "point"), ("1", "")]:
        monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT", flag)
        monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", target)
        normal = read_reviews_request(cursor, "point", "Покажи отзывы без ответа")
        assert normal["result_ref"]["href"] == normal["ui_actions"][0]["href"] == "/dashboard/card?tab=reviews"
        assert "Рога и копыта" in normal["chat_response"] and "Оливер" not in normal["chat_response"]
        assert "yandex_maps" in normal["chat_response"]
