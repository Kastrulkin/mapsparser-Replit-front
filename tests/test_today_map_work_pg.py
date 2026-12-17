import importlib.util
import json
import os
from pathlib import Path
import uuid

import psycopg2
from psycopg2 import sql
from psycopg2.extras import RealDictCursor
import pytest

from services import today_map_work as work
from tests.helpers.postgres_safety import validated_local_test_dsn


OWNER = {"user_id": "owner"}
ADMIN = {"user_id": "staff", "is_superadmin": True}
SCOPE = {"kind": "business", "id": "point"}
YANDEX = "https://yandex.ru/maps/org/test/123/"


@pytest.fixture
def cursor(monkeypatch):
    dsn = os.getenv("LOCALOS_TEST_DATABASE_URL")
    if not dsn:
        pytest.skip("Set LOCALOS_TEST_DATABASE_URL to the isolated test database")
    db = psycopg2.connect(validated_local_test_dsn(dsn), cursor_factory=RealDictCursor)
    cur = db.cursor()
    schema = sql.Identifier("map_work_" + uuid.uuid4().hex)
    cur.execute(sql.SQL("CREATE SCHEMA {}; SET LOCAL search_path TO {} ").format(schema, schema))
    try:
        cur.execute("""CREATE TABLE users (id text PRIMARY KEY);
            CREATE TABLE businesses (id text PRIMARY KEY, name text, city text, address text, business_type text,
                phone text, website text, working_hours text, yandex_url text,
                updated_at timestamptz DEFAULT now(), is_active bool DEFAULT true);
            CREATE TABLE agent_runs (id text PRIMARY KEY, business_id text);
            CREATE TABLE agent_artifacts (id text PRIMARY KEY, run_id text, artifact_type text, payload_json jsonb,
                created_at timestamptz DEFAULT now());
            CREATE TABLE userservices (id text PRIMARY KEY, business_id text, name text, description text,
                optimized_description text, external_id text, source text, is_active bool DEFAULT true);
            CREATE TABLE journey_actions (id uuid PRIMARY KEY,business_id text,user_id text,flow_type text,entity_type text,
                entity_id text, action_type text, status text, title text, cta_label text, cta_target_json jsonb,
                payload_json jsonb,dedupe_key text, version int DEFAULT 1, completed_at timestamptz, updated_at timestamptz DEFAULT now());
            CREATE UNIQUE INDEX active_work ON journey_actions(dedupe_key) WHERE status IN ('ready','waiting','blocked','in_progress');
            CREATE TABLE journey_action_events (id uuid PRIMARY KEY,action_id uuid,event_type text,command text,
                from_status text,to_status text,actor_id text,idempotency_key text,actor_type text,surface text, UNIQUE(action_id,idempotency_key));
            INSERT INTO users VALUES ('owner'),('staff'),('other');
            INSERT INTO businesses (id,name,city,address,business_type,phone) VALUES
                ('point','Тест','Орёл','Тестовая, 1','Кондитерская','+70000000000'),
                ('other','Другой','Орёл','Другая, 1','Кондитерская','+70000000001');
            INSERT INTO agent_runs VALUES ('setup','point');
            INSERT INTO userservices VALUES
                ('good','point','Торты','Было','Стало','menu1','yandex_business',true),
                ('wrong','point','Другая площадка','Было','Стало','menu2','2gis',true),
                ('archived','point','Архив','Было','Стало','menu3','yandex_maps',false),
                ('no_link','point','Ручная','Было','Стало',null,'yandex_maps',true),
                ('foreign','other','Другая точка','Было','Стало','menu4','yandex_maps',true);""")
        path = Path(__file__).parents[1] / "alembic_migrations/versions/20261211_map_hint_preferences.py"
        spec = importlib.util.spec_from_file_location("map_hint_migration", path)
        migration = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(migration)
        monkeypatch.setattr(migration.op, "execute", cur.execute)
        migration.upgrade()
        migration.upgrade()
        monkeypatch.setattr(work, "_latest_sources", lambda _cursor, _business: ({"yandex": {"url": YANDEX}}, {}))

        def roles(_cursor, business, user):
            return ["owner"] if business == "point" and user["user_id"] in {"owner", "staff"} else ["viewer"]

        def require(db_cursor, business, user, permission):
            if not work.roles_allow(roles(db_cursor, business, user), permission):
                raise PermissionError()

        monkeypatch.setattr(work, "actor_roles", roles)
        monkeypatch.setattr(work, "require_permission", require)
        yield cur
    finally:
        db.rollback()
        db.close()


def confirm_absence(cursor, provider="2gis"):
    cursor.execute("INSERT INTO agent_artifacts VALUES (%s,'setup','map_card_initial_audit',%s::jsonb,clock_timestamp())",
                   (str(uuid.uuid4()), json.dumps({"provider": provider, "method": "owner_confirmation", "status": "not_created"})))


def command(offer, action, **extra):
    return {**{key: offer[key] for key in ("kind", "business_id", "version")}, "action": action, **extra}


def test_offers_use_confirmed_absence_and_exact_service_rows(cursor, monkeypatch):
    offers = work.overview(cursor, SCOPE, OWNER)["offers"]
    assert [item["kind"] for item in offers] == ["update_yandex_services"]
    assert [row["id"] for row in offers[0]["changes"]] == ["good"]
    confirm_absence(cursor)
    place, _ = work.overview(cursor, SCOPE, OWNER)["offers"]
    assert place["fields"]["address"] == "Тестовая, 1"
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({"2gis": {"url": "https://2gis.ru/orel/firm/123"}}, {}))
    assert work.overview(cursor, SCOPE, OWNER)["offers"] == []


def test_service_offer_uses_verified_access_to_the_exact_listing(cursor, monkeypatch, tmp_path):
    from datetime import date

    checked_at = date.today().isoformat()
    snapshot = tmp_path / "cabinet.json"
    snapshot.write_text(json.dumps({"checked_at": checked_at, "organization_ids": ["123456"]}))
    monkeypatch.setenv("LOCALOS_YANDEX_BUSINESS_ACCESS_SNAPSHOT", str(snapshot))
    listing = "https://yandex.ru/maps/org/test/123456/"
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({"yandex": {"url": listing}}, {}))
    verified = next(offer for offer in work.candidates(cursor, "point") if offer["kind"] == "update_yandex_services")
    assert verified["access_verified_at"] == checked_at

    different_listing = "https://yandex.ru/maps/org/test/123457/"
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({"yandex": {"url": different_listing}}, {}))
    unverified = next(offer for offer in work.candidates(cursor, "point") if offer["kind"] == "update_yandex_services")
    assert "access_verified_at" not in unverified


def test_accept_is_idempotent_scope_bound_and_rejects_stale_preview(cursor):
    place, service = _offers(cursor)
    with pytest.raises(PermissionError):
        work.change(cursor, SCOPE, OWNER, command(place, "accept", business_id="other"))
    with pytest.raises(PermissionError):
        work.change(cursor, SCOPE, {"user_id": "other"}, command(place, "accept"))
    cursor.execute("UPDATE userservices SET optimized_description='Изменилось' WHERE id='good'")
    with pytest.raises(work.MapWorkConflict):
        work.change(cursor, SCOPE, OWNER, command(service, "accept"))
    work.change(cursor, SCOPE, OWNER, command(place, "accept"))
    work.change(cursor, SCOPE, OWNER, command(place, "accept"))
    data = work.overview(cursor, SCOPE, OWNER)
    assert [item["kind"] for item in data["offers"]] == ["update_yandex_services"]
    assert len(data["orders"]) == 1 and data["orders"][0]["status"] == "ready"
    cursor.execute("SELECT count(*) AS events FROM journey_action_events")
    assert cursor.fetchone()["events"] == 1


def test_group_checks_every_platform_before_accepting_and_keeps_orders_separate(cursor, monkeypatch):
    for provider in ("yandex", "2gis", "google"):
        confirm_absence(cursor, provider)
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({}, {}))
    offers = work.overview(cursor, SCOPE, OWNER)["offers"]
    assert [offer["kind"] for offer in offers] == ["create_2gis", "create_yandex", "create_google"]
    selected = [offer for offer in offers if offer["kind"] != "create_yandex"]
    approvals = [{"kind": offer["kind"], "version": offer["version"]} for offer in selected]
    batch = {"action": "accept", "business_id": "point", "offers": approvals}
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({"google": {"url": "https://www.google.com/maps/place/Test"}}, {}))
    with pytest.raises(work.MapWorkConflict):
        work.change(cursor, SCOPE, OWNER, batch)
    assert work.overview(cursor, SCOPE, OWNER)["orders"] == []
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({}, {}))
    work.change(cursor, SCOPE, OWNER, batch)
    work.change(cursor, SCOPE, OWNER, batch)
    data = work.overview(cursor, SCOPE, OWNER)
    assert [offer["kind"] for offer in data["offers"]] == ["create_yandex"]
    assert len(data["orders"]) == 2
    assert {order["offer"]["kind"] for order in data["orders"]} == {"create_2gis", "create_google"}

    google = next(order for order in data["orders"] if order["offer"]["kind"] == "create_google")
    approve = command(google["offer"], "set_status", id=google["id"])
    work.change(cursor, SCOPE, ADMIN, {**approve, "revision": 1, "status": "in_progress"})
    work.change(cursor, SCOPE, ADMIN, {**approve, "revision": 2, "status": "blocked", "next_step": "Подтвердите профиль Google"})
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({"google": {"url": "https://www.google.com/maps/place/Test"}}, {}))
    work.change(cursor, SCOPE, ADMIN, {**approve, "revision": 3, "status": "in_progress"})
    finish = {**approve, "revision": 4, "status": "completed", "verified": True}
    with pytest.raises(ValueError):
        work.change(cursor, SCOPE, ADMIN, {**finish, "result_url": "https://www.google.com/maps/"})
    with pytest.raises(work.MapWorkConflict):
        work.change(cursor, SCOPE, ADMIN, {**finish, "result_url": "https://www.google.com/maps/place/Test"})
    cursor.execute("""INSERT INTO agent_artifacts VALUES ('observed','setup','map_card_initial_audit',
        '{"provider":"google","status":"completed","url":"https://www.google.com/maps/place/Test"}',clock_timestamp())""")
    work.change(cursor, SCOPE, ADMIN, {**finish, "result_url": "https://www.google.com/maps/place/Test"})
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({}, {}))
    confirm_absence(cursor, "google")
    assert [offer["kind"] for offer in work.overview(cursor, SCOPE, OWNER)["offers"]] == ["create_yandex"]


def test_bound_google_profile_blocks_new_listing_even_without_a_public_url(cursor):
    cursor.execute("""CREATE TABLE externalbusinessaccounts
        (business_id TEXT, source TEXT, is_active BOOLEAN, external_id TEXT);
        INSERT INTO externalbusinessaccounts VALUES ('point','google_business',TRUE,'locations/123');""")
    confirm_absence(cursor, "google")
    assert [offer["kind"] for offer in work.overview(cursor, SCOPE, OWNER)["offers"]] == ["update_yandex_services"]


def _offers(cursor):
    confirm_absence(cursor)
    return work.overview(cursor, SCOPE, OWNER)["offers"]


def test_settings_are_personal_and_requests_survive_hiding(cursor):
    place, service = _offers(cursor)
    work.change(cursor, SCOPE, OWNER, command(place, "later"))
    work.change(cursor, SCOPE, OWNER, command(service, "accept"))
    work.set_preferences(cursor, "owner", {"enabled": False})
    data = work.overview(cursor, SCOPE, OWNER)
    assert data["offers"] == [] and len(data["orders"]) == 1
    assert work.preferences(cursor, "staff")["enabled"] is True
    work.set_preferences(cursor, "owner", {"enabled": True})
    assert work.overview(cursor, SCOPE, OWNER)["offers"] == []


def test_only_operator_can_finish_and_only_with_platform_evidence(cursor):
    _, service = _offers(cursor)
    work.change(cursor, SCOPE, OWNER, command(service, "accept"))
    order = work.overview(cursor, SCOPE, OWNER)["orders"][0]
    start = command(service, "set_status", id=order["id"], revision=1, status="in_progress")
    with pytest.raises(PermissionError):
        work.change(cursor, SCOPE, OWNER, start)
    work.change(cursor, SCOPE, ADMIN, start)
    stop = command(service, "set_status", id=order["id"], revision=2, status="completed")
    with pytest.raises(ValueError):
        work.change(cursor, SCOPE, ADMIN, {**stop, "result_url": YANDEX})
    with pytest.raises(ValueError):
        work.change(cursor, SCOPE, ADMIN, {**stop, "result_url": YANDEX.replace("123", "999"), "verified": True})
    cursor.execute("""CREATE TABLE cards (id text, business_id text, url text, title text,address text,
        products jsonb,created_at timestamptz,is_latest boolean);
        INSERT INTO cards VALUES ('sync','point',%s,'Филиал','Улица, 1',
        '[{"external_id":"menu1","name":"Торты","description":"Было"}]',clock_timestamp(),true)""",(YANDEX,))
    with pytest.raises(work.MapWorkConflict):
        work.change(cursor, SCOPE, ADMIN, {**stop, "result_url": YANDEX, "verified": True})
    cursor.execute("""UPDATE cards SET products='[{"external_id":"menu1","name":"Торты","description":"Стало"}]'""")
    work.change(cursor, SCOPE, ADMIN, {**stop, "result_url": YANDEX, "verified": True})
    assert work.overview(cursor, SCOPE, OWNER)["orders"][0]["result_url"] == YANDEX


def test_stale_accepted_work_cannot_start(cursor):
    _, service = _offers(cursor)
    work.change(cursor, SCOPE, OWNER, command(service, "accept"))
    order = work.overview(cursor, SCOPE, OWNER)["orders"][0]
    cursor.execute("UPDATE userservices SET optimized_description='Более свежая правка' WHERE id='good'")
    with pytest.raises(work.MapWorkConflict):
        work.change(cursor, SCOPE, ADMIN, command(service, "set_status", id=order["id"], revision=1, status="in_progress"))


def test_web_endpoints_return_scoped_offers_and_save_consent(cursor, monkeypatch):
    from flask import Flask
    from api import operator_api
    from services import business_permissions

    class LocalConnection:
        def cursor(self):
            return cursor.connection.cursor()

        def commit(self):
            pass  # Keep all fixture state in the rollback-only test transaction.

    class LocalDB:
        conn = LocalConnection()

        def close(self):
            pass

    session = dict(OWNER)
    scope = dict(SCOPE)
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT", "1")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", raising=False)
    monkeypatch.setattr(operator_api, "DatabaseManager", LocalDB)
    monkeypatch.setattr(operator_api, "require_auth_from_request", lambda: session)
    monkeypatch.setattr(operator_api, "_resolve_operator_read_scope", lambda *_: scope)
    monkeypatch.setattr(operator_api, "build_mobile_today", lambda *_, **__: {"active_work": []})
    monkeypatch.setattr(business_permissions, "require_permission", work.require_permission)
    app = Flask(__name__)
    app.register_blueprint(operator_api.operator_bp)
    client = app.test_client()
    assert "map_work" not in client.get("/api/operator/today").json
    assert client.get("/api/operator/today/map-hints").status_code == 404
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "point")
    response = client.get("/api/operator/today")
    assert response.status_code == 200
    service, = response.json["map_work"]["offers"]
    assert client.get("/api/operator/today/map-work").json["map_work"]["offers"] == [service]
    scope.update(kind="network", id="network", business_ids=["point"])
    assert "map_work" not in client.get("/api/operator/today").json
    assert client.post("/api/operator/today/map-work", json=command(service, "accept")).status_code == 403
    scope.update(kind="business", id="other")
    assert "map_work" not in client.get("/api/operator/today").json
    assert client.post("/api/operator/today/map-work", json=command(service, "accept")).status_code == 403
    scope.update(SCOPE)
    session["user_id"] = "other"
    assert client.get("/api/operator/today/map-hints").status_code == 404
    session.update(OWNER)
    session["impersonating"] = True
    assert client.post("/api/operator/today/map-work", json=command(service, "accept")).status_code == 404
    session.pop("impersonating")
    response = client.post("/api/operator/today/map-work", json=command(service, "accept"))
    assert response.status_code == 200
    assert response.json["map_work"]["orders"][0]["status"] == "ready"
    settings = client.post("/api/operator/today/map-hints", json={"enabled": False})
    assert settings.json == {"preferences": {"enabled": False, "maps_enabled": True}}


def test_listing_is_verified_only_on_later_matching_audit(cursor):
    place, _ = _offers(cursor)
    work.change(cursor, SCOPE, OWNER, command(place, "accept"))
    order = work.overview(cursor, SCOPE, OWNER)["orders"][0]
    target = "https://2gis.ru/orel/firm/123456"
    def observe(url, timestamp):
        cursor.execute("""INSERT INTO agent_artifacts VALUES (%s,'setup','map_card_initial_audit',
            %s::jsonb, CASE WHEN %s THEN clock_timestamp() ELSE now() - interval '1 day' END)""",
            (str(uuid.uuid4()), json.dumps(dict(provider="2gis", status="completed", url=url)), timestamp))
    work.change(cursor, SCOPE, ADMIN, command(place, "set_status", id=order["id"], revision=1, status="in_progress"))
    work.change(cursor, SCOPE, ADMIN, command(place, "set_status", id=order["id"], revision=2,
                                               status="waiting", result_url=target))
    observe(target, False)
    work.reconcile_map_work(cursor, "*")
    observe(target.replace("123456", "999999"), True)
    work.reconcile_map_work(cursor, "*")
    assert work.overview(cursor, SCOPE, OWNER)["orders"][0]["status"] == "waiting"
    observe(target, True)
    work.reconcile_map_work(cursor, "other")
    assert work.overview(cursor, SCOPE, OWNER)["orders"][0]["status"] == "waiting"
    work.reconcile_map_work(cursor, "*")
    work.reconcile_map_work(cursor, "*")
    assert work.overview(cursor, SCOPE, OWNER)["orders"][0]["status"] == "completed"
    cursor.execute("SELECT count(*) n FROM journey_action_events WHERE command='verify_map'")
    assert cursor.fetchone()["n"] == 1


def test_existing_listing_access_is_scoped_and_verified(cursor, monkeypatch):
    url = "https://yandex.ru/maps/org/test/6234567/"
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({"yandex": {"url": url}}, {}))
    cursor.execute("""CREATE TABLE businessmaplinks(business_id text, url text, map_type text);
        CREATE TABLE externalbusinessaccounts(id text, business_id text, source text, external_id text,
             is_active boolean, last_sync_at timestamptz, auth_data_encrypted text, last_error text,
             updated_at timestamptz, created_at timestamptz);
        INSERT INTO businessmaplinks VALUES ('point', %s,'yandex');
        UPDATE userservices SET optimized_description=NULL""", (url,))
    def view():
        return work.report_work(cursor, "point", OWNER, None, work.preferences(cursor, "owner"))
    cursor.execute("INSERT INTO businessmaplinks VALUES ('point',%s,'yandex')", (url.replace("6234567", "8234567"),))
    assert view()["offers"] == []
    cursor.execute("DELETE FROM businessmaplinks WHERE url<>%s", (url,))
    offer, = view()["offers"]
    assert offer["kind"] == "access_yandex"
    work.change(cursor, SCOPE, OWNER, command(offer, "accept", confirmation="self"), from_journal=True)
    order, = view()["orders"]
    assert order["confirmation"] == "self" and not view()["offers"]
    work.change(cursor, SCOPE, ADMIN, command(offer, "set_status", id=order["id"], revision=1, status="in_progress"))
    cursor.execute("""INSERT INTO externalbusinessaccounts VALUES
        ('a','point','yandex_business','8234567',true,clock_timestamp(),'key',NULL,now(),now())""")
    work.reconcile_map_work(cursor, "*")
    assert view()["orders"][0]["status"] == "in_progress"
    cursor.execute("UPDATE externalbusinessaccounts SET external_id='6234567',last_sync_at=clock_timestamp()")
    work.reconcile_map_work(cursor, "*")
    assert view()["orders"][0]["status"] == "completed" and not view()["offers"]


@pytest.mark.parametrize("action", ["later", "hide"])
def test_service_snooze_survives_access_change_but_not_new_text(cursor, monkeypatch, action):
    cursor.execute("CREATE TABLE businessmaplinks(business_id text, url text, map_type text)")
    monkeypatch.setattr(work, "pending_yandex_access", lambda *_: "replies-order")
    def visible():
        return work.report_work(cursor, "point", OWNER, None, work.preferences(cursor, "owner"))["offers"]
    service, = visible()
    assert service["pending_access"] == "replies-order"
    work.change(cursor, SCOPE, OWNER, command(service, action), from_journal=True)
    monkeypatch.setattr(work, "pending_yandex_access", lambda *_: None)
    assert not visible() and not work.overview(cursor, SCOPE, OWNER)["offers"]
    monkeypatch.setattr(work, "yandex_cabinet_access_date", lambda *_: "2026-12-17")
    assert not visible()
    cursor.execute("UPDATE userservices SET optimized_description='Печём торты на заказ' WHERE id='good'")
    assert visible()[0]["changes"][0]["after"] == "Печём торты на заказ"


@pytest.mark.parametrize("provider,source,external_id,url", [
    ("google", "google_business", "locations/222222", "https://www.google.com/maps?cid=1234567"),
    ("2gis", "2gis", "6234567", "https://2gis.ru/orel/firm/6234567"),
])
def test_access_needs_matching_provider_identity(cursor, monkeypatch, provider, source, external_id, url):
    monkeypatch.setattr(work, "_latest_sources", lambda *_: ({provider: {"url": url}}, {}))
    cursor.execute("""CREATE TABLE businessmaplinks(business_id text, url text, map_type text);
        CREATE TABLE externalbusinessaccounts(id text, business_id text, source text, external_id text,
             is_active boolean, last_sync_at timestamptz, auth_data_encrypted text, last_error text,
             updated_at timestamptz, created_at timestamptz);
        INSERT INTO businessmaplinks VALUES ('point', %s,%s)""", (url, provider))
    offer, = work.report_work(cursor, "point", OWNER, None, work.preferences(cursor, "owner"))["offers"]
    assert offer["kind"] == "access_" + provider
    work.change(cursor, SCOPE, OWNER, command(offer, "accept"), from_journal=True)
    order, = work.overview(cursor, SCOPE, OWNER)["orders"]
    work.change(cursor, SCOPE, ADMIN, command(offer, "set_status", id=order["id"], revision=1, status="in_progress"))
    cursor.execute("""INSERT INTO externalbusinessaccounts VALUES
        ('a','point',%s,%s,true,clock_timestamp(),'key',NULL,now(),now())""", (source, external_id))
    if provider == "google":
        def add_audit(link):
            payload = dict(provider=provider, status="completed", method="google_api", identity=external_id, url=link)
            cursor.execute("""INSERT INTO agent_artifacts VALUES (%s,'setup','map_card_initial_audit',
                %s::jsonb,clock_timestamp())""", (str(uuid.uuid4()), json.dumps(payload)))
        add_audit(url.replace("1234567", "8888888"))
        work.reconcile_map_work(cursor, "*")
        assert work.overview(cursor, SCOPE, OWNER)["orders"][0]["status"] == "in_progress"
        add_audit(url)
    work.reconcile_map_work(cursor, "*")
    assert work.overview(cursor, SCOPE, OWNER)["orders"][0]["status"] == "completed"
    assert not work._access_candidates(cursor, "point")
