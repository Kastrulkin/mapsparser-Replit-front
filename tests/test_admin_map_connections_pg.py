import json
import os
from urllib.parse import urlsplit

import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import date

import pytest
from flask import Flask

from api import superadmin_business_api
from database_manager import DatabaseManager, DBConnectionWrapper


@pytest.fixture
def report_client(monkeypatch, tmp_path):
    dsn = os.getenv("LOCALOS_TEST_DATABASE_URL")
    if not dsn:
        pytest.skip("Set LOCALOS_TEST_DATABASE_URL to the isolated test database")
    target = urlsplit(dsn)
    assert target.scheme in {"postgres", "postgresql"}
    assert target.hostname in {"127.0.0.1", "::1"} and target.port
    assert target.path == "/localos_ci_test" and not target.query and not target.fragment
    conn = psycopg2.connect(dsn, cursor_factory=RealDictCursor, options="-c search_path=pg_temp")
    snapshot = tmp_path / "yandex-cabinet.json"
    snapshot.write_text(json.dumps({"checked_at": date.today().isoformat(), "organization_ids": ["123456", "222222"]}))
    monkeypatch.setenv("LOCALOS_YANDEX_BUSINESS_ACCESS_SNAPSHOT", str(snapshot))
    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                CREATE TEMP TABLE users (id TEXT PRIMARY KEY, is_superadmin BOOLEAN);
                CREATE TEMP TABLE networks (id TEXT PRIMARY KEY, name TEXT);
                CREATE TEMP TABLE businesses (id TEXT PRIMARY KEY, name TEXT, address TEXT, city TEXT, entity_group TEXT,
                    yandex_url TEXT, network_id TEXT, is_active BOOLEAN, moderation_status TEXT, description TEXT,
                    updated_at TIMESTAMPTZ DEFAULT now()-interval '60 days');
                CREATE TEMP TABLE prospectingleads (business_id TEXT, parse_business_id TEXT);
                CREATE TEMP TABLE businessmaplinks (business_id TEXT, url TEXT);
                CREATE TEMP TABLE externalbusinessaccounts (id TEXT PRIMARY KEY, source TEXT, business_id TEXT,
                    external_id TEXT, auth_data_encrypted TEXT, is_active BOOLEAN, last_sync_at TIMESTAMP,
                    last_error TEXT, created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now());
                CREATE TEMP TABLE cards (business_id TEXT, url TEXT, is_latest BOOLEAN, title TEXT);
                CREATE TEMP TABLE agent_runs (id TEXT PRIMARY KEY, business_id TEXT);
                CREATE TEMP TABLE agent_artifacts (id TEXT PRIMARY KEY, run_id TEXT, artifact_type TEXT,
                    payload_json JSONB, created_at TIMESTAMPTZ);
                INSERT INTO users VALUES ('admin',TRUE),('owner',FALSE);
                INSERT INTO networks VALUES ('network','Сеть');
                INSERT INTO businesses (id,name,address,city,entity_group,yandex_url,network_id,is_active,moderation_status,description) VALUES
                    ('a','Кофейня','ул. Ленина, 1','Пермь','client','https://yandex.ru/maps/org/123456/','network',TRUE,NULL,NULL),
                    ('b','Кофейня','ул. Мира, 7','Пермь','client',NULL,'network',NULL,NULL,NULL),
                    ('c','Магазин','ул. Мира, 12','Пермь','client',NULL,NULL,TRUE,NULL,NULL),
                    ('inactive','Архив',NULL,NULL,'client',NULL,NULL,FALSE,NULL,NULL),
                    ('parser','Временная карточка',NULL,NULL,'client',NULL,NULL,TRUE,NULL,NULL),
                    ('lead','Лид',NULL,NULL,'lead',NULL,NULL,TRUE,NULL,NULL),
                    ('shadow','Копия',NULL,NULL,'client',NULL,NULL,TRUE,'lead_outreach',NULL);
                INSERT INTO prospectingleads VALUES ('a','parser');
                INSERT INTO businessmaplinks VALUES ('a','https://2gis.ru/perm/firm/123456'),
                    ('a','https://www.google.com/maps/place/Foo'), ('a','https://maps.apple.com/place?auid=1234'),
                    ('b','https://yandex.ru.fake.example/maps/org/123'), ('b','https://goo.gl/maps/test'),
                    ('c','https://yandex.ru/maps/org/123456/');
                INSERT INTO cards VALUES ('b','https://yandex.ru/maps/org/222222/',TRUE,'Кофейня');
                INSERT INTO agent_runs VALUES ('run-a','a'),('run-b','b'),('run-c','c');
                INSERT INTO agent_artifacts VALUES
                    ('absent-a','run-a','map_card_initial_audit','{"provider":"2gis","status":"not_created","method":"owner_confirmation"}',now()),
                    ('absent-b','run-b','map_card_initial_audit','{"provider":"google","status":"not_created","method":"owner_confirmation"}',now()),
                    ('stale-b','run-b','map_card_initial_audit','{"provider":"yandex","status":"not_created","method":"owner_confirmation"}',now()-interval '35 days'),
                    ('absent-c','run-c','map_card_initial_audit','{"provider":"google","status":"not_created","method":"owner_confirmation"}',now()),
                    ('stale-c','run-c','map_card_initial_audit','{"provider":"2gis","status":"not_created","method":"owner_confirmation"}',now()-interval '35 days');
                INSERT INTO externalbusinessaccounts
                    (id,source,business_id,external_id,auth_data_encrypted,is_active,last_error,last_sync_at) VALUES
                    ('ya','yandex_business','a','123456','fixture-ciphertext',TRUE,NULL,'2026-12-10 10:15'),
                    ('ya-old','yandex_business','a','123456','fixture-ciphertext',FALSE,NULL,NULL),
                    ('google','google_business','a','accounts/123','fixture-ciphertext',TRUE,NULL,NULL),
                    ('2gis-a','two_gis','a','654','fixture-ciphertext',FALSE,NULL,NULL),
                    ('2gis-b','2gis','b','123','fixture-ciphertext',TRUE,'fixture-sensitive-error',NULL),
                    ('vk','vk','b','1','fixture-ciphertext',TRUE,NULL,NULL);
            """)
        conn.commit()
        db = object.__new__(DatabaseManager)
        db.conn = DBConnectionWrapper(conn)
        monkeypatch.setattr(db, "close", lambda: None)
        monkeypatch.setattr(db, "_businesses_has_column", lambda _: True)
        monkeypatch.setattr(db, "_prospectingleads_support_parser_scope", lambda: True)
        monkeypatch.setattr(superadmin_business_api, "DatabaseManager", lambda: db)
        monkeypatch.setattr(superadmin_business_api, "verify_session", lambda token: {
            "admin": {"user_id": "admin"}, "owner": {"user_id": "owner"},
            "demo": {"user_id": "admin", "session_kind": "demo"},
        }.get(token))
        app = Flask(__name__)
        app.register_blueprint(superadmin_business_api.superadmin_business_bp)
        yield app.test_client()
    finally:
        conn.close()


def test_map_report_uses_superadmin_access_and_current_connection_per_branch(report_client):
    path = "/api/superadmin/map-connections"
    assert report_client.get(path).status_code == 401
    assert report_client.get(path, headers={"Authorization": "Bearer owner"}).status_code == 403
    assert report_client.get(path, headers={"Authorization": "Bearer demo"}).status_code == 401
    response = report_client.get(path, headers={"Authorization": "Bearer admin"})
    assert response.status_code == 200
    assert response.headers["Cache-Control"] == "no-store"
    first, second, third = response.json["businesses"]
    assert (first["id"], second["id"], third["id"]) == ("a", "b", "c")
    assert first["network_name"] == "Сеть"
    assert first["maps"]["yandex"] == {"status": "connected", "link_saved": True, "last_sync_at": "2026-12-10T10:15:00",
                                        "access_verified_at": date.today().isoformat(), "next_action": None}
    assert first["maps"]["2gis"] == {"status": "disabled", "link_saved": True, "last_sync_at": None, "next_action": "request_access"}
    assert first["maps"]["google"]["status"] == "choose_listing"
    assert first["maps"]["apple"]["status"] == "listing_only"
    assert second["maps"]["google"]["status"] == "listing_only"
    assert second["maps"]["google"]["next_action"] == "check"
    assert second["maps"]["2gis"]["status"] == "sync_error"
    assert second["maps"]["yandex"] == {"status": "cabinet_access", "link_saved": False, "last_sync_at": None,
                                         "access_verified_at": date.today().isoformat(), "next_action": None}
    assert third["maps"]["google"]["next_action"] == "create_listing"
    assert third["maps"]["2gis"]["next_action"] == "check"
    assert third["maps"]["yandex"]["next_action"] == "check"
    assert "access_verified_at" not in third["maps"]["yandex"]
    assert b"fixture-ciphertext" not in response.data and b"fixture-sensitive-error" not in response.data
