import os
from urllib.parse import urlsplit

import psycopg2
from psycopg2.extras import RealDictCursor

import pytest
from flask import Flask

from api import superadmin_business_api
from database_manager import DatabaseManager, DBConnectionWrapper


@pytest.fixture
def report_client(monkeypatch):
    dsn = os.getenv("LOCALOS_TEST_DATABASE_URL")
    if not dsn:
        pytest.skip("Set LOCALOS_TEST_DATABASE_URL to the isolated test database")
    target = urlsplit(dsn)
    assert target.scheme in {"postgres", "postgresql"}
    assert target.hostname in {"127.0.0.1", "::1"} and target.port
    assert target.path == "/localos_ci_test" and not target.query and not target.fragment
    conn = psycopg2.connect(dsn, cursor_factory=RealDictCursor, options="-c search_path=pg_temp")
    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                CREATE TEMP TABLE users (id TEXT PRIMARY KEY, is_superadmin BOOLEAN);
                CREATE TEMP TABLE networks (id TEXT PRIMARY KEY, name TEXT);
                CREATE TEMP TABLE businesses (id TEXT PRIMARY KEY, name TEXT, address TEXT, city TEXT, entity_group TEXT,
                    yandex_url TEXT, network_id TEXT, is_active BOOLEAN, moderation_status TEXT, description TEXT);
                CREATE TEMP TABLE prospectingleads (business_id TEXT, parse_business_id TEXT);
                CREATE TEMP TABLE businessmaplinks (business_id TEXT, url TEXT);
                CREATE TEMP TABLE externalbusinessaccounts (id TEXT PRIMARY KEY, source TEXT, business_id TEXT,
                    external_id TEXT, auth_data_encrypted TEXT, is_active BOOLEAN, last_sync_at TIMESTAMP,
                    last_error TEXT, created_at TIMESTAMP DEFAULT now(), updated_at TIMESTAMP DEFAULT now());
                INSERT INTO users VALUES ('admin',TRUE),('owner',FALSE);
                INSERT INTO networks VALUES ('network','Сеть');
                INSERT INTO businesses VALUES
                    ('a','Кофейня','ул. Ленина, 1','Пермь','client','https://yandex.ru/maps/org/123456/','network',TRUE,NULL,NULL),
                    ('b','Кофейня','ул. Мира, 7','Пермь','client',NULL,'network',NULL,NULL,NULL),
                    ('inactive','Архив',NULL,NULL,'client',NULL,NULL,FALSE,NULL,NULL),
                    ('parser','Временная карточка',NULL,NULL,'client',NULL,NULL,TRUE,NULL,NULL),
                    ('lead','Лид',NULL,NULL,'lead',NULL,NULL,TRUE,NULL,NULL),
                    ('shadow','Копия',NULL,NULL,'client',NULL,NULL,TRUE,'lead_outreach',NULL);
                INSERT INTO prospectingleads VALUES ('a','parser');
                INSERT INTO businessmaplinks VALUES ('a','https://2gis.ru/perm/firm/123456'),
                    ('a','https://www.google.com/maps/place/Foo'), ('a','https://maps.apple.com/place?auid=1234'),
                    ('b','https://yandex.ru.fake.example/maps/org/123'), ('b','https://goo.gl/maps/test');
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
    first, second = response.json["businesses"]
    assert (first["id"], second["id"]) == ("a", "b")
    assert first["network_name"] == "Сеть"
    assert first["maps"]["yandex"] == {"status": "connected", "link_saved": True, "last_sync_at": "2026-12-10T10:15:00"}
    assert first["maps"]["2gis"] == {"status": "disabled", "link_saved": True, "last_sync_at": None}
    assert first["maps"]["google"]["status"] == "choose_listing"
    assert first["maps"]["apple"]["status"] == "listing_only"
    assert second["maps"]["google"]["status"] == "listing_only"
    assert second["maps"]["2gis"]["status"] == "sync_error"
    assert second["maps"]["yandex"]["status"] == "unknown"
    assert b"fixture-ciphertext" not in response.data and b"fixture-sensitive-error" not in response.data
