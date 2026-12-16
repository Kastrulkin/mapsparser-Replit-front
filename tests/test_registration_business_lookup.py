import importlib
import json
import os
from types import SimpleNamespace
from unittest.mock import Mock

import pytest
from flask import Flask
from itsdangerous import URLSafeTimedSerializer
from psycopg2.extras import RealDictCursor

import auth_system
import database_manager
import messengers_api
from api import operator_api
from core.parsing_runtime_config import resolve_map_source_for_queue
from parsequeue_status import STATUS_AWAITING_REGISTRATION_EMAIL
from services import initial_business_setup, registration_business_lookup as lookup, registration_map_onboarding
from tests.helpers.postgres_safety import IsolatedTestSchema


def map_result(external_id, address, *, city="Москва", name="Пекарня Тест"):
    return {
        "id": external_id, "uri": "ymapsbm1://org?oid=" + external_id,
        "type": "business", "status": "open", "title": name,
        "address": f"{address}, {city}", "compositeAddress": {"locality": city},
        "coordinates": [37.62, 55.75],
    }


def map_response(items):
    state = {"stack": [{"results": {"items": items}}]}
    html = '<script type="application/json" class="state-view">' + json.dumps(state) + '</script>'
    return SimpleNamespace(body=html.encode(), status_code=200)


@pytest.mark.parametrize("url", [
    "https://yandex.ru.example.test/maps/org/1234567890/",
    "https://yandex.ru@other.test/maps/org/1234567890/",
    "https://user@yandex.ru/maps/org/1234567890/",
    "https://yandex.ru:444/maps/org/1234567890/",
    "https://yandex.ru/maps/?text=1234567890",
])
def test_lookup_never_treats_unrelated_urls_as_cards(url):
    assert lookup._map_identity(url) is None


def test_map_parser_reads_list_and_building_tenants_and_excludes_closed_or_ambiguous_cards(monkeypatch):
    shop = map_result("1234567890", "Тестовая улица, 4, строение 2")
    second = map_result("1234567891", "Первая улица, 6")
    fetch = Mock(return_value=map_response([
        shop, {**shop, "uri": "ymapsbm1://org?oid=1234567891", "id": "1234567892"},
        {**map_result("1234567893", "Улица, 1"), "status": "closed"},
        {**map_result("1234567894", "Улица, 1"), "permanentClosed": True},
        {**map_result("1234567895", "Улица, 1"), "compositeAddress": {}},
        {**map_result("1234567896", "Улица, 1"), "type": "street"},
        map_result("1234567897", "Улица"),
        {"type": "house", "businesses": {"items": [shop, second]}},
    ]))
    monkeypatch.setattr(lookup.registration_map_search, "public_pinned_get", fetch)
    cards = lookup.registration_map_search.search("Пекарня Тест", "Москва")
    assert [card["source_external_id"] for card in cards] == ["1234567890", "1234567891"]
    assert cards[0] == {
        "name": "Пекарня Тест", "address": "Тестовая улица, 4, строение 2", "city": "Москва",
        "source_external_id": "1234567890", "source_url": "https://yandex.ru/maps/org/1234567890/",
        "source": "yandex_maps", "longitude": 37.62, "latitude": 55.75,
    }
    assert fetch.call_count == 1 and fetch.call_args.args[0].startswith("https://yandex.ru/maps/?text=")


@pytest.mark.parametrize("status,body", [
    (403, b""), (429, b""), (302, b""), (200, b"showcaptcha"), (200, b"<html/>"),
    (200, b'<script class="state-view">invalid</script>'),
])
def test_map_parser_reports_blocks_or_unreadable_results_without_retry(monkeypatch, status, body):
    fetch = Mock(return_value=SimpleNamespace(status_code=status, body=body))
    monkeypatch.setattr(lookup.registration_map_search, "public_pinned_get", fetch)
    with pytest.raises(lookup.SearchUnavailable):
        lookup.registration_map_search.search("Книги", "")
    fetch.assert_called_once()


def test_wrong_city_and_unrelated_name_are_not_registered(monkeypatch):
    monkeypatch.setattr(lookup, "_registry_cards", Mock(return_value=[]))
    persist = Mock()
    monkeypatch.setattr(lookup, "_persist_candidates", persist)
    fetch = Mock(return_value=map_response([
        map_result("1234567800", "Улица, 1", name="Книги", city="Казань"),
        map_result("1234567801", "Улица, 1", name="Книгиня"),
    ]))
    monkeypatch.setattr(lookup.registration_map_search, "public_pinned_get", fetch)
    assert lookup.lookup("Книги", "Москва", lookup.serializer("test"), external_allowed=True) == []
    persist.assert_not_called()


def test_public_search_only_calls_external_when_rate_limited_and_registry_has_no_result(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    app = Flask(__name__)
    app.secret_key = "local-test-only"
    app.register_blueprint(messengers_api.messengers_bp)
    client = app.test_client()
    path = "/api/auth/registration-businesses"
    request = {"name": "Книги"}
    monkeypatch.setattr(lookup, "_registry_cards", Mock(return_value=[]))
    provider = Mock(side_effect=TimeoutError)
    monkeypatch.setattr(lookup.registration_map_search, "search", provider)
    assert client.post(path, json=request).status_code == 503
    provider.assert_not_called()
    app.config["REGISTRATION_LOOKUP_RATE_LIMITED"] = True
    failure = client.post(path, json=request)
    assert failure.status_code == 503 and failure.json == {"code": "business_lookup_unavailable"}
    provider.assert_called_once()
    provider.side_effect = None
    provider.return_value = []
    assert client.post(path, json=request).json == {"branches": []}


def test_public_lookup_keeps_explicit_pilot_invitations_restricted(monkeypatch):
    pilot_email = "one-pilot@example.test"
    settings = {"APP_ENV": "production", "LOCALOS_MAP_WORK_PILOT": "1", "LOCALOS_MAP_WORK_PILOT_EMAIL": pilot_email}
    for key, value in settings.items():
        monkeypatch.setenv(key, value)
    app = Flask(__name__)
    app.secret_key = "test-only-pilot-key"
    app.register_blueprint(messengers_api.messengers_bp)
    search = Mock(return_value=[])
    monkeypatch.setattr(lookup, "lookup", search)
    invitation = URLSafeTimedSerializer(app.secret_key, salt="registration-map-pilot-v1").dumps(pilot_email)
    path = "/api/auth/registration-businesses"
    client = app.test_client()
    assert client.post(path, json={"name": "Тестовая компания"}).status_code == 200
    assert search.call_args.kwargs == {"external_allowed": False}
    assert client.post(path, json={"name": "Тестовая компания", "registration_pilot": invitation + "x"}).status_code == 404
    assert client.post(path, json={"name": "Тестовая компания", "registration_pilot": invitation}).status_code == 200
    assert search.call_count == 2
    assert not lookup.pilot_allows_registration(invitation, email="another-owner@example.test", secret=app.secret_key)
    assert lookup.pilot_allows_registration(invitation, email=pilot_email.upper(), secret=app.secret_key)


class SchemaCursor(RealDictCursor):
    def execute(self, query, vars=None):
        if isinstance(query, str):
            query = query.replace("table_schema = 'public'", "table_schema = current_schema()")
        return super().execute(query, vars)


class RuntimeConnection(database_manager.DBConnectionWrapper):
    def cursor(self, *args, **kwargs):
        return super().cursor(*args, **{**kwargs, "cursor_factory": SchemaCursor})


@pytest.fixture
def registration_db(monkeypatch):
    dsn = os.getenv("REGISTRATION_TEST_DATABASE_URL")
    if not dsn:
        pytest.skip("Requires the disposable local registration database")
    schema = IsolatedTestSchema(dsn, "registration_")
    try:
        with schema.first.cursor() as cursor:
            cursor.execute("""
                CREATE TABLE users (
                    id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, phone TEXT, password_hash TEXT,
                    is_verified BOOLEAN, verification_token TEXT, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ
                );
                CREATE TABLE businesses (
                    id TEXT PRIMARY KEY, name TEXT, address TEXT, city TEXT, country TEXT,
                    yandex_url TEXT, owner_id TEXT REFERENCES users(id), moderation_status TEXT, is_active BOOLEAN
                );
                CREATE TABLE businessmaplinks (
                    id TEXT PRIMARY KEY, user_id TEXT REFERENCES users(id), business_id TEXT REFERENCES businesses(id),
                    url TEXT, map_type TEXT, created_at TIMESTAMPTZ
                );
                CREATE TABLE parsequeue (
                    id TEXT PRIMARY KEY, business_id TEXT REFERENCES businesses(id), user_id TEXT REFERENCES users(id),
                    url TEXT, source TEXT, task_type TEXT, status TEXT, created_at TIMESTAMPTZ, updated_at TIMESTAMPTZ,
                    retry_after TIMESTAMPTZ, error_message TEXT, warnings TEXT, captcha_required INTEGER,
                    captcha_url TEXT, captcha_session_id TEXT, captcha_started_at TEXT, captcha_status TEXT, resume_requested INTEGER
                );
                CREATE TABLE prospectingleads(id TEXT PRIMARY KEY);
                CREATE TABLE knowledge_sources(id UUID PRIMARY KEY);
                CREATE TABLE knowledge_evidence(id UUID PRIMARY KEY);
            """)
            migration = importlib.import_module("alembic_migrations.versions.20260727_add_company_registry")
            monkeypatch.setattr(migration, "op", SimpleNamespace(execute=cursor.execute))
            migration.upgrade()
            cursor.execute("""
                CREATE TABLE cards (
                    business_id TEXT, url TEXT, created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
                    reviews_count INTEGER, products TEXT, overview TEXT,
                    company_location_id UUID, external_profile_id UUID,
                    id TEXT, title TEXT, address TEXT, rating REAL, categories TEXT,
                    version INTEGER, is_latest BOOLEAN DEFAULT TRUE
                )
            """)
        schema.first.commit()

        def connect():
            return RuntimeConnection(schema.connect())

        monkeypatch.setattr(database_manager, "get_db_connection", connect)
        monkeypatch.setattr(auth_system, "get_db_connection", connect)
        monkeypatch.setattr(lookup, "get_db_connection", connect)
        monkeypatch.setattr(initial_business_setup, "allowed", lambda _: False)
        monkeypatch.setattr(messengers_api, "get_timezone_from_address", lambda *_: {})
        delivery = Mock(return_value=True)
        monkeypatch.setattr(messengers_api, "send_verification_email", delivery)
        app = Flask(__name__)
        app.secret_key = "test-only-registration-key"
        app.config["REGISTRATION_LOOKUP_RATE_LIMITED"] = True
        app.register_blueprint(messengers_api.messengers_bp)
        app.register_blueprint(operator_api.operator_bp)
        yield app.test_client(), schema.first, delivery
    finally:
        schema.close()


def test_registration_uses_registry_then_external_and_queues_only_the_confirmed_branch(registration_db, monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT_EMAIL", raising=False)
    client, conn, delivery = registration_db
    with conn.cursor() as cursor:
        cursor.execute("""
            WITH company AS (
                INSERT INTO companies(canonical_name) VALUES ('Пекарня Тест') RETURNING id
            ), location AS (
                INSERT INTO company_locations(company_id, city) SELECT id, 'Москва' FROM company RETURNING id
            )
            INSERT INTO company_external_profiles(company_location_id, provider, canonical_url)
            SELECT id, 'apify_yandex', 'https://yandex.ru/maps/org/old_slug/1234567890' FROM location
        """)
    conn.commit()
    provider = Mock(return_value=map_response([
        map_result("1234567890", "Первая улица, 1"),
        map_result("1234567891", "Вторая улица, 2"),
        map_result("1234567891", "Вторая улица, 2"),
    ]))
    monkeypatch.setattr(lookup.registration_map_search, "public_pinned_get", provider)
    request = {"name": "Пекарня Тест", "city": ""}
    first = client.post("/api/auth/registration-businesses", json=request)
    assert first.status_code == 200
    branches = first.json["branches"]
    assert len(branches) == 2
    assert {branch["address"] for branch in branches} == {"Первая улица, 1", "Вторая улица, 2"}
    assert all(set(branch) == {"name", "city", "address", "country", "token"} for branch in branches)
    assert client.post("/api/auth/registration-businesses", json=request).status_code == 200
    provider.assert_called_once()
    with conn.cursor() as cursor:
        cursor.execute("SELECT canonical_url FROM company_external_profiles")
        assert {row["canonical_url"] for row in cursor.fetchall()} == {
            "https://yandex.ru/maps/org/old_slug/1234567890", "https://yandex.ru/maps/org/1234567891",
        }
        cursor.execute("""SELECT l.latitude, l.longitude, c.first_seen_source
                          FROM company_locations l JOIN companies c ON c.id=l.company_id
                          WHERE l.address='Вторая улица, 2'""")
        geo = cursor.fetchone()
        assert geo["first_seen_source"] == "registration_map_search"
        assert round(geo["latitude"] * 100) == 5575
        assert round(geo["longitude"] * 100) == 3762
        # The registry can have coordinates even when the cabinet schema has no place for them.
        cursor.execute("""UPDATE company_locations l SET latitude=55.75, longitude=37.62, timezone='Europe/Moscow'
                          FROM company_external_profiles p
                          WHERE p.company_location_id=l.id AND p.external_id='1234567891'""")
        assert cursor.rowcount == 1
    conn.commit()

    chosen = next(branch for branch in branches if branch["address"] == "Вторая улица, 2")
    form = {
        "business_name": chosen["name"], "business_city": chosen["city"], "business_address": chosen["address"],
        "business_branch_token": chosen["token"], "email": "registration@example.test",
        "password": "test-only-password", "personal_data_consent": True,
    }
    register = "/api/auth/register-with-business"
    assert client.post(register, json={**form, "registration_pilot": "invalid"}).status_code == 403
    assert client.post(register, json={**form, "business_branch_token": chosen["token"] + "bad"}).status_code == 400
    assert client.post(register, json={**form, "business_address": "Другой адрес"}).json["code"] == "registration_branch_stale"
    assert not delivery.called

    real_attach = lookup.attach_branch
    monkeypatch.setattr(lookup, "attach_branch", Mock(side_effect=RuntimeError("test rollback")))
    assert client.post(register, json=form).status_code == 500
    monkeypatch.setattr(lookup, "attach_branch", real_attach)

    with conn.cursor() as cursor:
        setup_schema = importlib.import_module("alembic_migrations.versions.20261122_initial_business_setup")
        monkeypatch.setattr(setup_schema, "op", SimpleNamespace(execute=cursor.execute))
        setup_schema.upgrade()
    conn.commit()
    monkeypatch.setenv("LOCALOS_INITIAL_SETUP_ENABLED", "1")
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.setattr(initial_business_setup, "allowed", lambda _: True)
    monkeypatch.setattr(initial_business_setup, "installed", lambda _: True)
    registered = client.post(register, json=form)
    assert registered.status_code == 201
    assert registered.json["map_check_awaiting_email"] is True
    delivery.assert_called_once()
    verification_token = delivery.call_args.args[2]
    business_id, owner_id = registered.json["business"]["id"], registered.json["user"]["id"]
    with conn.cursor() as cursor:
        assert registration_map_onboarding.has_workspace_marker(cursor, business_id)
        assert registration_map_onboarding.claim_registration_job(cursor, form["email"]) is None
        # Continue the existing queue tests in plain registration mode.
        cursor.execute("UPDATE initial_business_setups SET data='{}' WHERE business_id=%s", (business_id,))
        cursor.execute("""SELECT q.status, q.source, q.url, q.task_type, l.address, m.map_type, l.timezone
                          FROM parsequeue q JOIN business_company_links b ON b.business_id = q.business_id
                          JOIN company_locations l ON l.id = b.company_location_id AND l.id = q.company_location_id
                          JOIN company_external_profiles p ON p.id = q.external_profile_id AND p.company_location_id = l.id
                          JOIN businessmaplinks m ON m.business_id = q.business_id AND m.url = q.url""")
        row = cursor.fetchone()
        assert tuple(row.values()) == (
            STATUS_AWAITING_REGISTRATION_EMAIL, lookup.PARSER_SOURCE, "https://yandex.ru/maps/org/1234567891/",
            "parse_card", "Вторая улица, 2", "yandex", "Europe/Moscow",
        )
        assert resolve_map_source_for_queue(row["source"], True) == lookup.PARSER_SOURCE
        assert not cursor.fetchone()
        assert registration_map_onboarding.status(cursor, business_id, owner_id) is None
        cursor.execute("UPDATE parsequeue SET created_at = CURRENT_TIMESTAMP - INTERVAL '3 days'")
    conn.commit()
    assert auth_system.verify_email_token(verification_token)["registration_map_business_id"] == business_id
    assert "error" in auth_system.verify_email_token(verification_token)
    route = f"/api/operator/today/registration-map-check?business_id={business_id}"
    monkeypatch.setattr(operator_api, "require_auth_from_request", lambda: {"user_id": "another-owner"})
    assert client.get(route).json["registration_map_check"] is None
    assert client.post(route).status_code == 404
    monkeypatch.setattr(operator_api, "require_auth_from_request", lambda: {"user_id": owner_id})
    assert client.get(route).json["registration_map_check"]["status"] == "running"
    with conn.cursor() as cursor:
        cursor.execute("SELECT status, created_at > CURRENT_TIMESTAMP - INTERVAL '1 minute' AS fresh FROM parsequeue")
        assert [tuple(row.values()) for row in cursor.fetchall()] == [("pending", True)]
        assert registration_map_onboarding.status(cursor, business_id, "another-owner") is None
        assert registration_map_onboarding.status(cursor, business_id, owner_id)["status"] == "running"
        cursor.execute("UPDATE parsequeue SET status = 'error', updated_at = NOW() - INTERVAL '1 minute', error_message = 'old error'")
        assert registration_map_onboarding.status(cursor, business_id, owner_id)["status"] == "failed"
        assert registration_map_onboarding.retry(cursor, business_id, "another-owner") == "not_found"
        assert registration_map_onboarding.retry(cursor, business_id, owner_id) == "running"
        assert registration_map_onboarding.retry(cursor, business_id, owner_id) == "running"
        cursor.execute("SELECT status, error_message FROM parsequeue")
        assert cursor.fetchall() == [{"status": "pending", "error_message": None}]
        cursor.execute("UPDATE parsequeue SET status = 'completed'")
        # A completed job and a snapshot of the same card from another run are insufficient.
        cursor.execute("""
            INSERT INTO cards (business_id, url, reviews_count, products, overview, company_location_id, external_profile_id)
            SELECT business_id, url, 99, '[]', '{"registration_check_id":"another-run"}', company_location_id, external_profile_id
            FROM parsequeue
        """)
        assert registration_map_onboarding.status(cursor, business_id, owner_id)["status"] == "failed"
        cursor.execute("""
            INSERT INTO cards (business_id, url, reviews_count, products, overview, company_location_id, external_profile_id)
            SELECT business_id, url, 7, '[{"category":"Торты","items":[{"name":"Шоколадный"},{"name":"Медовик"}]}]',
                   json_build_object('registration_check_id', id)::text,
                   company_location_id, external_profile_id FROM parsequeue
        """)
        assert registration_map_onboarding.status(cursor, business_id, owner_id)["result"] == {"reviews": 7, "services": 2}
        assert registration_map_onboarding.retry(cursor, business_id, owner_id) == "retry_unavailable"
        cursor.execute("UPDATE parsequeue SET status='pending', created_at=clock_timestamp()")
        assert registration_map_onboarding.claim_registration_job(cursor, "another-owner@example.test") is None
        job = registration_map_onboarding.claim_registration_job(cursor, form["email"])
        assert job["status"] == "processing"
        assert registration_map_onboarding.claim_registration_job(cursor, form["email"]) is None
        conn.commit()
        overview = {"title": "Пекарня Тест", "address": "Вторая улица, 2", "rating": "4.8",
                    "categories": ["пекарня"], "reviews_count": 0}
        assert registration_map_onboarding.save_registration_snapshot(cursor, job, overview)
        assert registration_map_onboarding.status(cursor, business_id, owner_id)["result"] == {"reviews": 0}
        cursor.execute("SELECT is_latest FROM cards WHERE id IS NOT NULL")
        assert cursor.fetchone()["is_latest"] is False
