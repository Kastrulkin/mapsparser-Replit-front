import os
from types import SimpleNamespace
from urllib.parse import urlsplit

import psycopg2
import pytest
from psycopg2.extras import RealDictCursor
from flask import Flask

from api import operator_api
from database_manager import DBConnectionWrapper
from services import business_permissions, funnel_hints, listing_replies


@pytest.fixture
def local_funnel(monkeypatch):
    dsn = os.getenv("LOCALOS_TEST_DATABASE_URL")
    if not dsn:
        pytest.skip("Set LOCALOS_TEST_DATABASE_URL to the isolated test database")
    target = urlsplit(dsn)
    assert target.scheme in {"postgres", "postgresql"}
    assert target.hostname in {"127.0.0.1", "::1"} and target.port
    assert target.path == "/localos_ci_test" and not target.query and not target.fragment
    db = psycopg2.connect(dsn, cursor_factory=RealDictCursor, options="-c search_path=pg_temp")
    try:
        with db.cursor() as cursor:
            cursor.execute("""
                CREATE TEMP TABLE users (id TEXT PRIMARY KEY, map_hint_preferences JSONB DEFAULT '{}');
                CREATE TEMP TABLE businesses (id TEXT PRIMARY KEY, yandex_url TEXT);
                CREATE TEMP TABLE cards (id TEXT PRIMARY KEY,business_id TEXT,url TEXT,title TEXT,address TEXT,
                    is_latest BOOLEAN, created_at TIMESTAMPTZ DEFAULT NOW());
                CREATE TEMP TABLE parsequeue (business_id TEXT,status TEXT);
                CREATE TEMP TABLE externalbusinessreviews (id TEXT PRIMARY KEY,business_id TEXT,source TEXT,text TEXT,
                    response_text TEXT,is_current BOOLEAN,published_at TIMESTAMPTZ,created_at TIMESTAMPTZ);
                CREATE TEMP TABLE social_posts (id TEXT PRIMARY KEY,business_id TEXT,status TEXT,platform TEXT,
                    platform_text TEXT,base_text TEXT,published_at TIMESTAMPTZ,updated_at TIMESTAMPTZ DEFAULT NOW());
                CREATE TEMP TABLE prospectingleads (id TEXT PRIMARY KEY,disqualification_reason TEXT,qualified_at TIMESTAMPTZ);
                CREATE TEMP TABLE lead_workstreams (id UUID PRIMARY KEY,lead_id TEXT,client_business_id TEXT,
                    workstream_type TEXT,status TEXT,last_contact_at TIMESTAMPTZ,updated_at TIMESTAMPTZ DEFAULT NOW());
                CREATE TEMP TABLE lead_relationship_states (workstream_id UUID,do_not_call BOOLEAN);
                CREATE TEMP TABLE creator_business_preferences (creator_profile_id UUID,business_id TEXT,disposition TEXT,
                    updated_at TIMESTAMPTZ DEFAULT NOW());
                CREATE TEMP TABLE finance_daily_summaries (id TEXT PRIMARY KEY,business_id TEXT,date DATE,version INT,is_voided BOOLEAN);
                CREATE TEMP TABLE userservices (id TEXT PRIMARY KEY,business_id TEXT,name TEXT,price TEXT,is_active BOOLEAN);
                CREATE TEMP TABLE businesscardautomationsettings (business_id TEXT,review_sync_enabled BOOLEAN);
                CREATE TEMP TABLE subscriptions (business_id TEXT,tariff_id TEXT,status TEXT);
                CREATE TEMP TABLE journey_actions (id UUID PRIMARY KEY,business_id TEXT,user_id TEXT,flow_type TEXT,entity_type TEXT,
                    entity_id TEXT,action_type TEXT,status TEXT,title TEXT,cta_label TEXT,cta_target_json JSONB,
                    payload_json JSONB,dedupe_key TEXT,version INT DEFAULT 1,completed_at TIMESTAMPTZ,
                    updated_at TIMESTAMPTZ DEFAULT NOW());
                CREATE UNIQUE INDEX active_work ON journey_actions(dedupe_key)
                    WHERE status IN ('ready','in_progress','waiting','blocked');
                CREATE TEMP TABLE journey_action_events (id UUID PRIMARY KEY,action_id UUID,event_type TEXT,command TEXT,
                    from_status TEXT,to_status TEXT,actor_id TEXT,actor_type TEXT DEFAULT 'user',
                    surface TEXT DEFAULT 'web',idempotency_key TEXT,UNIQUE(action_id,idempotency_key));
                INSERT INTO users(id) VALUES ('owner'),('other'),('staff');
                INSERT INTO businesses VALUES ('point','https://yandex.ru/maps/org/123456/'),('foreign',NULL);
                INSERT INTO externalbusinessreviews VALUES
                    ('recent','point','yandex_maps','Хороший визит',NULL,TRUE,NOW(),NOW()),
                    ('previous','point','two_gis','Хорошее обслуживание',NULL,TRUE,NOW()-INTERVAL '8 days',NOW()-INTERVAL '8 days'),
                    ('answered','point','yandex_maps','Хорошо','Спасибо!',TRUE,NOW(),NOW()),
                    ('someone_else','foreign','yandex_maps','Другая компания',NULL,TRUE,NOW(),NOW());
                INSERT INTO social_posts (id,business_id,status,platform,platform_text) VALUES
                    ('draft','point','needs_review','yandex_maps','В субботу открываемся в 10:00.'),
                    ('foreign','foreign','needs_review','vk','Текст другого бизнеса');
                INSERT INTO prospectingleads VALUES ('partner',NULL,NOW()),('do-not-call',NULL,NOW());
                INSERT INTO lead_workstreams (id,lead_id,client_business_id,workstream_type,status) VALUES
                    ('00000000-0000-0000-0000-000000000001','partner','point','client_partnership','in_progress'),
                    ('00000000-0000-0000-0000-000000000002','do-not-call','point','client_partnership','in_progress');
                INSERT INTO lead_relationship_states VALUES ('00000000-0000-0000-0000-000000000002',TRUE);
                INSERT INTO creator_business_preferences(creator_profile_id,business_id,disposition) VALUES
                    ('10000000-0000-0000-0000-000000000001','point','shortlisted'),
                    ('10000000-0000-0000-0000-000000000002','point','excluded');
                INSERT INTO finance_daily_summaries VALUES ('day','point',CURRENT_DATE,1,FALSE);
                INSERT INTO userservices VALUES ('a','point','Услуга 1','1000',TRUE),('b','point','Услуга 2','2000',TRUE);
                INSERT INTO subscriptions VALUES ('point','starter_monthly','active');
            """)
        db.commit()
        monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_ENABLED", "1")
        monkeypatch.setenv("APP_ENV", "test")
        monkeypatch.delenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", raising=False)
        identity = {"user_id": "owner"}

        def permission(_cursor, business_id, user, _permission):
            if business_id != "point" or user["user_id"] not in ("owner", "staff"):
                raise PermissionError("Нет права на это действие.")

        monkeypatch.setattr(business_permissions, "require_permission", permission)
        monkeypatch.setattr(operator_api, "require_auth_from_request", lambda: identity)
        # Exercise the application's parameter handling, including regex literals in listing queries.
        wrapped = DBConnectionWrapper(db)
        monkeypatch.setattr(operator_api, "DatabaseManager", lambda: SimpleNamespace(conn=wrapped, close=lambda: None))
        app = Flask(__name__)
        app.register_blueprint(operator_api.operator_bp)
        yield app.test_client(), db, identity
    finally:
        db.close()


def test_funnel_matches_real_data_and_places(local_funnel):
    client, db, _ = local_funnel
    assert client.get("/api/operator/funnel-hints?business_id=point&surface=partnerships").json["offer"] is None
    with db.cursor() as cursor:
        cursor.execute("""
            INSERT INTO journey_actions (id,business_id,entity_type,action_type,status,completed_at)
            VALUES ('00000000-0000-0000-0000-000000000001','point','today_map_work','create_2gis','completed',NOW())
        """)
    expected = {
        "progress": ("setup_sources", "onboarding", 1),
        "reviews": ("review_replies", "first_assignment", 2),
        "content": ("prepare_publication", "first_assignment", 1),
        "partnerships": ("partner_offers", "additional_services", 1),
        "influencers": ("creator_offers", "additional_services", 1),
        "finance": ("finance_summary", "first_result", 1),
        "average_ticket": ("service_packages", "additional_services", 2),
        "automation": ("review_monitoring", "additional_services", 2),
    }
    for surface, match in expected.items():
        offer = client.get(f"/api/operator/funnel-hints?business_id=point&surface={surface}").json["offer"]
        assert (offer["kind"], offer["stage"], offer["count"]) == match
    path = "/api/operator/funnel-hints?business_id=point&surface=progress"
    with db.cursor() as cursor:
        cursor.execute("INSERT INTO parsequeue VALUES ('point','pending')")
    assert client.get(path).json["offer"] is None
    with db.cursor() as cursor:
        cursor.execute("INSERT INTO cards VALUES ('first','point','https://yandex.ru/maps/org/123456/','Тест','Улица, 1',TRUE,NOW())")
    assert client.get(path).json["offer"]["kind"] == "review_first_results"
    growth = "/api/operator/funnel-hints?business_id=point&surface=growth"
    assert client.get(growth).json["offer"] is None
    with db.cursor() as cursor:
        cursor.execute("""
            INSERT INTO journey_actions (id,business_id,entity_type,action_type,status,completed_at)
            VALUES ('00000000-0000-0000-0000-000000000002','point','today_map_work','update_yandex_services','completed',NOW())
        """)
    assert client.get(growth).json["offer"]["kind"] == "plan_consultation"


def test_requests_require_current_evidence_and_survive_global_opt_out(local_funnel):
    client, db, identity = local_funnel
    prefs = "/api/operator/funnel-hints/preferences?business_id=point"
    reviews = "/api/operator/funnel-hints?business_id=point&surface=reviews"
    content = "/api/operator/funnel-hints?business_id=point&surface=content"
    today = "/api/operator/funnel-hints?business_id=point&surface=today"
    review = client.get(reviews).json["offer"]
    draft = client.get(content).json["offer"]
    assert client.post(reviews, json={**review, "action": "hide"}).json["offer"] is None
    assert client.get(reviews).json["offer"] is None
    assert client.post(reviews, json={**review, "action": "restore"}).json["offer"] == review
    assert client.post(reviews, json={**review, "action": "later"}).json["offer"] is None
    assert client.post(reviews, json={**review, "action": "restore"}).json["offer"] == review
    assert draft["preview"].startswith("В субботу")
    with db.cursor() as cursor:
        cursor.execute("UPDATE social_posts SET status='published', published_at=NOW() WHERE id='draft'")
    db.commit()
    assert client.post(content, json={**draft, "action": "accept"}).status_code == 409
    assert client.post(reviews, json={**review, "action": "accept"}).status_code == 200
    order = client.post(reviews, json={**review, "action": "accept"}).json["orders"][0]
    assert order["status"] == "ready"
    assert client.post(prefs, json={"maps_enabled": False}).status_code == 200
    assert client.get(today).json["offer"] is not None
    assert client.post(prefs, json={"enabled": False}).status_code == 200
    payload = client.get(today).json
    assert payload["offer"] is None and payload["enabled"] is False
    assert [row["id"] for row in payload["orders"]] == [order["id"]]
    assert client.get(reviews).json["orders"][0]["id"] == order["id"]
    change = {"action": "set_status", "kind": "review_replies", "id": order["id"], "revision": order["revision"], "status": "in_progress"}
    assert client.post(reviews, json=change).status_code == 403
    identity["user_id"] = "staff"
    identity["is_superadmin"] = True
    assert client.post(reviews, json=change).json["orders"][0]["status"] == "in_progress"
    assert client.get(reviews.replace("business_id=point", "business_id=foreign")).status_code == 403
    with db.cursor() as cursor:
        cursor.execute("SELECT payload_json->'evidence_ids' AS evidence FROM journey_actions")
        assert cursor.fetchall() == [{"evidence": ["recent", "previous"]}]


def test_production_hint_scope_requires_the_pilot_id(monkeypatch):
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_ENABLED", "1")
    monkeypatch.delenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", raising=False)
    assert not funnel_hints.allowed_scope("point")
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "point")
    assert funnel_hints.allowed_scope("point")
    assert not funnel_hints.allowed_scope("foreign")


def test_next_content_step_is_scoped_rechecked_and_suppressed(local_funnel):
    client, db, _ = local_funnel
    url = "/api/operator/funnel-hints?business_id=point&surface=content"
    with db.cursor() as cursor:
        cursor.execute("""
            DELETE FROM social_posts;
            CREATE TEMP TABLE usernews(id TEXT,business_id TEXT,generated_text TEXT,approved INT,
                created_at TIMESTAMPTZ DEFAULT NOW(),updated_at TIMESTAMPTZ DEFAULT NOW());
            CREATE TEMP TABLE contentplans(id TEXT,business_id TEXT,plan_status TEXT,period_end DATE,
                updated_at TIMESTAMPTZ DEFAULT NOW());
            ALTER TABLE social_posts ADD COLUMN content_plan_id TEXT, ADD COLUMN approved_at TIMESTAMPTZ,
                ADD COLUMN external_account_id TEXT, ADD COLUMN media_json JSONB DEFAULT '[]';
            CREATE TEMP TABLE externalbusinessaccounts(business_id TEXT,source TEXT,is_active BOOLEAN);
            INSERT INTO usernews(id,business_id,generated_text,approved)
                VALUES ('own','point','Новая услуга',0),('else','foreign','Не наш текст',1);
        """)
    db.commit()
    assert client.get(url).json["offer"] is None
    with db.cursor() as cursor:
        cursor.execute("UPDATE usernews SET approved=1 WHERE id='own'")
    db.commit()
    plan = client.get(url).json["offer"]
    assert plan["kind"] == "prepare_content_plan"
    with db.cursor() as cursor:
        cursor.execute("""
            INSERT INTO contentplans VALUES ('plan','point','generated',CURRENT_DATE+7);
            INSERT INTO social_posts(id,business_id,platform,content_plan_id,status,approved_at)
                VALUES ('p','point','vk','plan','approved',NOW());
            INSERT INTO externalbusinessaccounts VALUES ('foreign','vk',TRUE);
        """)
    db.commit()
    assert client.post(url, json={**plan,"action":"accept"}).status_code == 409
    channel = client.get(url).json["offer"]
    assert channel["kind"] == "connect_publication_channels" and channel["platform"] == "vk"
    with db.cursor() as cursor:
        cursor.execute("""
            INSERT INTO externalbusinessaccounts VALUES ('point','vk_group',TRUE);
            INSERT INTO social_posts(id,business_id,status,published_at,base_text)
              SELECT i::text,'point','published',NOW(),'Пост '||i FROM generate_series(1,3) i;
        """)
    db.commit()
    assert client.get(url).json["offer"] is None
    with db.cursor() as cursor:
        cursor.execute("""INSERT INTO journey_actions (id,business_id,entity_type,action_type,status,completed_at)
            VALUES ('00000000-0000-0000-0000-000000000003','point','today_map_work','update_yandex_services','completed',NOW())""")
    db.commit()
    video = client.get(url).json["offer"]
    assert video["kind"] == "video_ideas"
    assert client.post(url,json={**video,"action":"accept"}).status_code == 200
    assert client.get(url).json["offer"] is None
    assert client.get(url).json["orders"][0]["status"] == "ready"


def _pilot_input(local_funnel, monkeypatch):
    client, db, identity = local_funnel
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT", "1")
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "point")
    with db.cursor() as cursor:
        cursor.execute("""
            ALTER TABLE cards ADD COLUMN company_location_id text, ADD COLUMN overview jsonb;
            ALTER TABLE userservices ADD COLUMN description text, ADD COLUMN optimized_name text,
                ADD COLUMN optimized_description text;
            ALTER TABLE externalbusinessreviews ADD COLUMN company_location_id text DEFAULT 'branch',
                ADD COLUMN rating int DEFAULT 5;
            CREATE TEMP TABLE initial_business_setups (business_id text, provisional boolean, data jsonb);
            INSERT INTO cards VALUES ('card','point','https://yandex.ru/maps/org/123456/','Оливер',
                'Санкт-Петербург, улица Савушкина, 127',TRUE,NOW(),'branch',
                '{"registration_check_id":"check","registration_details":{"status":"ready","review_texts":14}}');
            INSERT INTO initial_business_setups VALUES ('point',false,
                '{"registration_check_id":"check","seo_prepared":true,"services":[
                  {"original":"Стрижка","description":"","proposed_description":"Стрижка с укладкой"},
                  {"original":"Укладка","proposed":"Укладка"}]}');
            INSERT INTO externalbusinessreviews SELECT 'r'||n,'point','yandex_maps','Отзыв '||n,
                NULL,true,NOW()-n*interval '1 day',NOW(),'branch',CASE WHEN n=12 THEN 2 ELSE 5 END
                FROM generate_series(1,12) n;
            INSERT INTO externalbusinessreviews VALUES
                ('empty','point','yandex_maps',' ',NULL,true,NOW(),NOW(),'branch',1),
                ('old','point','yandex_maps','Снят',NULL,false,NOW(),NOW(),'branch',1),
                ('elsewhere','point','yandex_maps','Чужой',NULL,true,NOW(),NOW(),'second',1);
            ALTER TABLE externalbusinessreviews ADD COLUMN author_name text, ADD COLUMN raw_payload jsonb,
                ADD COLUMN last_seen_at timestamptz;
            ALTER TABLE journey_action_events ADD COLUMN occurred_at timestamptz DEFAULT now();
            CREATE TEMP TABLE reviewreplydrafts(id text PRIMARY KEY,business_id text,review_id text UNIQUE,user_id text,
                source text,rating int,author_name text,review_text text,generated_text text,edited_text text,status text,
                tone text,prompt_key text,prompt_version text,created_at timestamptz,updated_at timestamptz);
        """)
    db.commit()
    chat = "/api/operator/funnel-hints?business_id=point&surface=progress"
    today = chat.replace("progress", "today")
    offer = client.get(chat).json["offer"]
    accept = dict(action="accept", kind="review_first_results", version=offer["version"])
    return chat, today, accept


def _pilot_review(local_funnel, monkeypatch):
    # Keep the manual path covered when source data is not ready at acceptance.
    client, db, identity = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    cursor = db.cursor()
    cursor.execute("UPDATE initial_business_setups SET provisional=true")
    accepted = client.post(chat, json=accept).json
    cursor.execute("UPDATE initial_business_setups SET provisional=false")
    cursor.close()
    db.commit()
    order = accepted["orders"][0]
    assert accepted["offer"] is None and order["status"] == "ready"
    assert client.post(chat, json=accept).json["orders"] == [order]
    assert client.get(today).json["offer"] is None
    step = dict(action="set_status", kind=accept["kind"], id=order["id"], revision=1, status="in_progress")
    assert client.post(today, json=step).status_code == 403
    identity.update(user_id="staff", is_superadmin=True)
    started = client.post(today, json=step).json["orders"][0]
    assert started["status"] == "in_progress" and "result" not in started
    proof = started["preview"]["proof"]
    return chat, today, dict(step, revision=2, status="completed", proof=proof)


def test_confirmed_listing_result_and_scoped_followup(local_funnel, monkeypatch):
    client, db, identity = local_funnel
    chat, today, confirm = _pilot_review(local_funnel, monkeypatch)
    identity.update(user_id="owner", is_superadmin=False)
    assert "preview" not in client.get(chat).json["orders"][0]
    assert client.post(today, json=confirm).status_code == 403
    identity.update(user_id="staff", is_superadmin=True)
    assert client.post(today, json=dict(confirm, proof=None)).status_code == 409
    assert client.post(today, json=dict(confirm, result={"texts":999})).status_code == 200
    assert client.post(today, json=confirm).status_code == 409
    identity.update(user_id="owner", is_superadmin=False)
    response = client.get(today).json
    order = response["orders"][0]
    report = order["result"]
    assert report["confirmed_at"] and order["status"] == "completed"
    assert (report["title"], report["texts"], report["unanswered"], report["priority"]) == ("Оливер", 14, 13, 1)
    assert report["changes"] == 1 and report["example"]["after"] == "Стрижка с укладкой"
    assert client.get(chat).json["orders"] == [order]
    assert response["offer"] is None and order["replies"]["state"] == "pending"
    prefs = "/api/operator/funnel-hints/preferences?business_id=point"
    client.post(prefs, json={"enabled": False})
    listing_replies.prepare_next(db, _generated)
    quiet = client.get(today).json
    assert quiet["offer"] is None
    items = quiet["orders"][0]["replies"]["items"]
    assert len(items) == 10 and items[0]["id"] == "r12"
    assert {item["id"] for item in items} <= {"recent", *(f"r{i}" for i in range(1,13))}
    with db.cursor() as cursor:
        cursor.execute("SELECT command,actor_id FROM journey_action_events WHERE to_status='completed'")
        assert cursor.fetchall() == [{"command": "confirm_report", "actor_id": "staff"}]
        cursor.execute("SELECT count(*) AS n FROM externalbusinessreviews WHERE response_text IS NOT NULL")
        assert cursor.fetchone()["n"] == 1


def test_stale_or_incomplete_listing_cannot_be_confirmed(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    _, today, confirm = _pilot_review(local_funnel, monkeypatch)
    with db.cursor() as cursor:
        cursor.execute("UPDATE externalbusinessreviews SET text='Изменился текст' WHERE id='r1'")
    db.commit()
    assert client.post(today, json=confirm).status_code == 409
    current = client.get(today).json["orders"][0]
    assert current["status"] == "in_progress" and "result" not in current
    confirm["proof"] = current["preview"]["proof"]
    with db.cursor() as cursor:
        cursor.execute("UPDATE initial_business_setups SET data=data||'{\"seo_dirty\":true}'::jsonb")
    db.commit()
    assert client.post(today, json=confirm).status_code == 409
    assert client.get(today).json["orders"][0]["preview"] is None
    with db.cursor() as cursor:
        cursor.execute("UPDATE initial_business_setups SET data=data-'seo_dirty'")
        cursor.execute("UPDATE externalbusinessreviews SET is_current=FALSE WHERE id='r3'")
    db.commit()
    assert client.get(today).json["orders"][0]["preview"] is None
    with db.cursor() as cursor:
        cursor.execute("UPDATE externalbusinessreviews SET is_current=TRUE WHERE id='r3'")
        cursor.execute("UPDATE cards SET url='https://yandex.ru/maps/org/654321/'")
    db.commit()
    assert client.get(today).json["orders"][0]["preview"] is None
    with db.cursor() as cursor:
        cursor.execute("UPDATE cards SET is_latest=FALSE")
    db.commit()
    assert client.post(today, json=confirm).status_code == 409
    assert client.get(today).json["offer"] is None


def test_followup_rechecks_live_reviews_without_rewriting_report(local_funnel, monkeypatch):
    client, db, identity = local_funnel
    _, today, confirm = _pilot_review(local_funnel, monkeypatch)
    saved = client.post(today, json=confirm).json
    identity.update(user_id="owner", is_superadmin=False)
    with db.cursor() as cursor:
        cursor.execute("UPDATE externalbusinessreviews SET response_text='Ответ' WHERE company_location_id='branch'")
    db.commit()
    assert client.post(today, json=dict(action="accept", kind="review_replies",
                                       version="x"*64)).status_code == 409
    current = client.get(today).json
    assert current["orders"] == saved["orders"] and current["offer"] is None


@pytest.mark.parametrize("url", ["https://yandex.ru/maps/org/123456/", "http://maps.yandex.ru/org/123456/", "https://ya.ru/maps/org/123456/"])
def test_all_clients_uses_saved_listing_without_registration_job(local_funnel, monkeypatch, url):
    client, db, identity = local_funnel
    monkeypatch.setenv("APP_ENV", "production")
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.setenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "unrelated")
    assert funnel_hints.allowed_scope("point") and not funnel_hints.allowed_scope("")
    assert not funnel_hints.journey_pilot.matches("point")
    with db.cursor() as cursor:
        cursor.execute("""
            ALTER TABLE cards ADD COLUMN company_location_id text, ADD COLUMN overview text;
            ALTER TABLE externalbusinessreviews ADD COLUMN company_location_id text, ADD COLUMN rating int;
            ALTER TABLE userservices ADD COLUMN description text, ADD COLUMN optimized_name text,
                ADD COLUMN optimized_description text;
            CREATE TEMP TABLE initial_business_setups (business_id text, provisional boolean, data jsonb);
            INSERT INTO cards VALUES ('old','point',%s,'Филиал',
                'Улица, 10',true,NOW()-interval '90 days','chosen','Предыдущее описание');
            INSERT INTO cards VALUES ('foreign','foreign','https://yandex.ru/maps/org/654321/','Другой',
                'Улица, 1',true,NOW(),'second','{}');
            UPDATE externalbusinessreviews SET company_location_id='chosen',rating=4 WHERE id='recent';
            UPDATE externalbusinessreviews SET company_location_id='second' WHERE id='answered';
            UPDATE userservices SET optimized_description='Добавили описание' WHERE id='a';
            INSERT INTO userservices(id,business_id,name,is_active) VALUES
                 ('foreign','foreign','Чужая услуга',true),('archived','point','Скрыта',false);
        """, (url,))
    db.commit()
    route = "/api/operator/funnel-hints?business_id=point&surface=progress"
    assert client.get(route.replace("=point", "=foreign")).status_code == 403
    response = client.get(route)
    assert response.status_code == 200, response.json
    offer = response.json["offer"]
    assert offer["branch"] == "Филиал" and offer["address"] == "Улица, 10"
    order = client.post(route, json=dict(action="accept", kind=offer["kind"], version=offer["version"])).json["orders"][0]
    assert order["status"] == "completed"
    report = order["result"]
    assert report["texts"] == 1 and report["services"] == 2 and report["changes"] == 1
    assert report["example"]["after"] == "Добавили описание"
    today = client.get(route.replace("progress", "today")).json
    assert today["orders"][0]["result"]["title"] == "Филиал"
    assert today["offer"] is None and today["orders"][0]["replies"]["state"] == "pending"


def test_accept_in_chat_returns_verified_result_and_includes_reply_drafts(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    forged = dict(accept, proof="fake", result={"texts": 999}, status="completed")
    response = client.post(chat, json=forged)
    assert response.status_code == 200, response.json
    result = response.json
    order, = result["orders"]
    assert order["status"] == "completed" and order["revision"] == 3
    assert order["result"]["automatic"] and order["result"]["confirmed_at"]
    assert order["result"]["texts"] == 14 and order["result"]["unanswered"] == 13
    assert "preview" not in order and result["offer"] is None
    assert client.post(chat, json=accept).json == result
    assert client.get(chat).json == result
    current = client.get(today).json
    assert current["orders"] == [order]
    assert current["offer"] is None
    listing_replies.prepare_next(db, _generated)
    listing_replies.prepare_next(db, lambda *_: pytest.fail("generated twice"))
    for route in (chat, today, today.replace("today","reviews")):
        response = client.get(route).json
        assert response["offer"] is None
        replies = response["orders"][0]["replies"]
        assert replies["state"] == "ready" and len(replies["items"]) == 10
    cursor = db.cursor()
    cursor.execute("SELECT count(*) n FROM journey_actions WHERE payload_json->>'result_proof' IS NOT NULL")
    assert cursor.fetchone()["n"] == 1
    cursor.execute("SELECT actor_type,actor_id,surface,to_status FROM journey_action_events ORDER BY idempotency_key")
    assert [tuple(row.values()) for row in cursor.fetchall()] == [
        ("user","owner","web","ready"), ("system",None,"system","in_progress"),
        ("system",None,"system","completed")]
    cursor.execute("SELECT count(*) n FROM externalbusinessreviews WHERE response_text IS NOT NULL")
    assert cursor.fetchone()["n"] == 1
    cursor.close()
    assert client.post(today,json=dict(action="accept",kind="review_replies",version="x"*64)).status_code == 409


def _generated(rows, *_):
    return {row["id"]: "Ответ на " + row["text"] for row in rows}


def test_pending_review_retries_only_after_matching_data_arrives(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    cursor = db.cursor()
    cursor.execute("UPDATE externalbusinessreviews SET is_current=false WHERE id='r2'")
    cursor.close()
    accepted = client.post(chat, json=accept).json
    assert accepted["orders"][0]["status"] == "ready"
    assert client.get(today).json["offer"] is None
    cursor = db.cursor()
    assert funnel_hints.reconcile_listing_reports(cursor) == 0
    cursor.execute("UPDATE externalbusinessreviews SET is_current=true WHERE id='r2'")
    cursor.execute("UPDATE cards SET company_location_id='another'")
    assert funnel_hints.reconcile_listing_reports(cursor) == 0
    cursor.execute("UPDATE cards SET company_location_id='branch'")
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "another")
    assert funnel_hints.reconcile_listing_reports(cursor) == 0
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    assert client.get(chat).json == accepted
    assert funnel_hints.reconcile_listing_reports(cursor) == 1
    assert funnel_hints.reconcile_listing_reports(cursor) == 0
    cursor.close()
    db.commit()
    result = client.get(today).json
    assert result["orders"][0]["result"]["automatic"]
    assert result["offer"] is None and result["orders"][0]["replies"]["state"] == "pending"


def test_manual_review_is_not_taken_over(local_funnel, monkeypatch):
    _, db, _ = local_funnel
    _pilot_review(local_funnel, monkeypatch)
    cursor = db.cursor()
    assert funnel_hints.reconcile_listing_reports(cursor) == 0
    cursor.execute("SELECT status FROM journey_actions")
    assert cursor.fetchone()["status"] == "in_progress"
    cursor.close()


def test_cancelled_and_unapproved_reports_stay_closed(local_funnel, monkeypatch):
    client, db, identity = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    cursor = db.cursor()
    cursor.execute("UPDATE initial_business_setups SET provisional=true")
    pending = client.post(chat, json=accept).json["orders"][0]
    cursor.execute("UPDATE initial_business_setups SET provisional=false")
    cursor.execute("UPDATE journey_action_events SET command='preview'")
    assert funnel_hints.reconcile_listing_reports(cursor) == 0
    cursor.execute("UPDATE journey_action_events SET command='accept'")
    db.commit()
    identity.update(user_id="staff", is_superadmin=True)
    cancel = dict(action="set_status", kind=accept["kind"], id=pending["id"], revision=1, status="cancelled")
    assert client.post(today, json=cancel).status_code == 200
    assert funnel_hints.reconcile_listing_reports(cursor) == 0
    cursor.execute("SELECT status FROM journey_actions")
    assert cursor.fetchone()["status"] == "cancelled"
    cursor.close()


def test_publication_is_separate_scoped_and_bound_to_exact_drafts(local_funnel, monkeypatch):
    client, db, identity = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    client.post(chat, json=accept)
    listing_replies.prepare_next(db, _generated)
    batch = client.get(today).json["orders"][0]["replies"]
    item = batch["items"][0]
    command = dict(action="request_publication", kind="review_replies", version=batch["version"], selected=[item["id"]])
    assert client.post(today.replace("point","foreign"), json=command).status_code == 403
    assert client.post(today, json=dict(command,selected=["elsewhere"])).status_code == 409
    assert client.post(today, json=dict(command,selected=[])).status_code == 400
    with db.cursor() as cursor:
        cursor.execute("UPDATE reviewreplydrafts SET edited_text='Моя правка' WHERE review_id=%s", (item["id"],))
    db.commit()
    assert client.post(today,json=command).status_code == 409
    batch = client.get(today).json["orders"][0]["replies"]
    assert batch["items"][0]["reply"] == "Моя правка"
    command.update(version=batch["version"])
    monkeypatch.setattr(listing_replies, "yandex_cabinet_access_date", lambda url: "2026-12-15")
    assert client.post(today,json=command).status_code == 409
    batch = client.get(chat).json["orders"][0]["replies"]
    assert batch["access"]
    command.update(version=batch["version"])
    response = client.post(chat,json=command).json
    order = next(row for row in response["orders"] if row["offer"].get("publication"))
    assert order["status"] == "ready" and order["approved_replies"] == [batch["items"][0]]
    assert len(client.post(today,json=command).json["orders"]) == 2
    staff_action = dict(action="set_status",kind="review_replies",id=order["id"],revision=1,status="in_progress")
    assert client.post(today,json=staff_action).status_code == 403
    identity.update(user_id="staff",is_superadmin=True)
    assert client.post(today,json=staff_action).status_code == 200
    staff_action.update(revision=2,status="completed")
    assert client.post(today,json=staff_action).status_code == 409
    with db.cursor() as cursor:
        cursor.execute("SELECT response_text FROM externalbusinessreviews WHERE id='r12'")
        assert cursor.fetchone()["response_text"] is None
        cursor.execute("UPDATE externalbusinessreviews SET response_text='Моя правка' WHERE id='r12'")
    db.commit()
    assert client.post(today,json=staff_action).status_code == 409
    with db.cursor() as cursor:
        cursor.execute("UPDATE externalbusinessreviews SET raw_payload=jsonb_build_object('ownerReplyText',response_text),last_seen_at=now() WHERE id='r12'")
        funnel_hints.reconcile_listing_reports(cursor)
        funnel_hints.reconcile_listing_reports(cursor)
        cursor.execute("SELECT count(*) n FROM journey_action_events WHERE command='verify_published' AND actor_type='system'")
        assert cursor.fetchone()["n"] == 1
    db.commit()
    assert next(row for row in client.get(today).json["orders"] if row["offer"].get("publication"))["status"] == "completed"
    assert not any(row["id"] == "r12" for row in client.get(chat).json["orders"][0]["replies"]["items"])


def test_replies_keep_edits_and_skip_changes_during_generation(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    client.post(chat,json=accept)
    cursor = db.cursor()
    cursor.execute("""INSERT INTO reviewreplydrafts (id,business_id,review_id,review_text,rating,edited_text,status)
        SELECT 'manual',business_id,id,text,rating,'Проверенный ответ','edited' FROM externalbusinessreviews WHERE id='r12'""")
    db.commit()
    def generate(rows, *_):
        assert len(rows) == 9 and all(row["id"] != "r12" for row in rows)
        cursor.execute("UPDATE externalbusinessreviews SET text='Изменились детали' WHERE id='r1'")
        cursor.execute("UPDATE externalbusinessreviews SET response_text='Уже ответили' WHERE id='r2'")
        db.commit()
        return _generated(rows)
    listing_replies.prepare_next(db, generate)
    items = client.get(today).json["orders"][0]["replies"]["items"]
    assert len(items) == 8 and items[0]["reply"] == "Проверенный ответ"
    cursor.execute("SELECT count(*) n FROM reviewreplydrafts WHERE review_id IN ('r1','r2')")
    assert cursor.fetchone()["n"] == 0
    cursor.execute("UPDATE cards SET company_location_id='new-location'")
    db.commit()
    assert not client.get(today).json["orders"][0]["replies"]["items"]
    cursor.close()


def test_partial_generation_retries_only_missing_reviews(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    client.post(chat,json=accept)
    listing_replies.prepare_next(db, lambda rows,*_: _generated(rows[:8]))
    listing_replies.prepare_next(db, lambda *_: pytest.fail("must back off"))
    cursor = db.cursor()
    cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{reply_batch,retry_at}','0')""")
    db.commit()
    def finish(rows,*_):
        assert len(rows) == 2
        return _generated(rows)
    listing_replies.prepare_next(db, finish)
    replies = client.get(today).json["orders"][0]["replies"]
    assert replies["state"] == "ready" and len(replies["items"]) == 10
    cursor.close()


def test_listing_prompt_filters_pii_unsafe_and_unmatched_replies(monkeypatch):
    from services import agent_review_reply_analysis
    import json

    def model(prompt, **context):
        assert "user@example.com" not in prompt and context["business_id"] == "point"
        batch = json.loads(prompt.split("INPUT_JSON:\n")[1])["reviews"]
        assert [item["review_id"] for item in batch] == ["R01", "R02"]
        return json.dumps({"reply_drafts":[dict(review_id="R02",reply="Вернем деньги и дадим скидку."),
            dict(review_id="R03",reply="Неверный отзыв."),dict(review_id="R01",reply="Спасибо, что оценили стрижку!")]})
    monkeypatch.setattr(agent_review_reply_analysis, "_default_review_generator", model)
    rows = [dict(id="a",text="Хорошая стрижка user@example.com",rating=5),dict(id="b",text="Не понравилось",rating=2)]
    assert agent_review_reply_analysis.draft_listing_replies(rows,"point","owner","run") == {"a":"Спасибо, что оценили стрижку!"}


def test_partial_legacy_batch_resumes_exact_missing_drafts_once(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    client.post(chat, json=accept)
    listing_replies.prepare_next(db, lambda rows, *_: _generated(rows[:1]))
    cursor = db.cursor()
    with cursor:
        cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{reply_batch}',
            ((payload_json->'reply_batch') - 'prompt_version') || '{"attempts":3,"state":"failed","retry_at":0}'::jsonb)""")
        cursor.execute("UPDATE reviewreplydrafts SET edited_text='Ответ владельца', status='edited'")
    db.commit()

    def finish(rows, *_):
        assert len(rows) == 9
        return _generated(rows)

    listing_replies.prepare_next(db, finish)
    listing_replies.prepare_next(db, lambda *_: pytest.fail("done"))
    batch = client.get(today).json["orders"][0]["replies"]
    assert batch["state"] == "ready" and len(batch["items"]) == 10
    assert any(item["reply"] == "Ответ владельца" for item in batch["items"])


def test_branch_without_open_reviews_can_delegate_current_service_changes(local_funnel, monkeypatch):
    from services import today_map_work
    client, db, identity = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    monkeypatch.setattr(today_map_work, "require_permission", business_permissions.require_permission)
    cursor = db.cursor()
    with cursor:
        cursor.execute("UPDATE externalbusinessreviews SET response_text='Спасибо' WHERE company_location_id='branch'")
    db.commit()
    fresh = client.get(chat).json["offer"]
    assert fresh["remaining"] == 0 and fresh["version"] == accept["version"]
    saved = client.post(chat, json=accept).json
    report = saved["orders"][0]
    assert report["result"]["unanswered"] == 0 and "replies" not in report
    assert not saved["offer"]
    work = saved["map_work"]
    assert len(work["offers"]) == 1 and not work["orders"]
    assert client.get(today).json["map_work"] == work
    assert "map_work" not in client.get(today.replace("today", "reviews")).json
    offer = work["offers"][0]
    assert offer["business_name"] == "Оливер" and offer["changes"][0]["after"] == "Стрижка с укладкой"
    request = dict(business_id="point", kind=offer["kind"], version=offer["version"], action="accept")
    submit = dict(action="report_map_work", report_id=report["id"], request=request)
    assert client.post(chat, json=dict(submit, request=dict(request, business_id="foreign"))).status_code == 400
    assert client.post(chat, json=dict(submit, report_id="different")).status_code == 409
    cursor = db.cursor()
    with cursor:
        cursor.execute("UPDATE externalbusinessreviews SET response_text=NULL WHERE id='recent'")
    db.commit()
    # A new unanswered review does not invalidate unchanged service edits.
    assert client.get(chat).json["map_work"]["offers"][0]["version"] == request["version"]
    cursor = db.cursor()
    with cursor:
        cursor.execute("UPDATE externalbusinessreviews SET response_text='Ответ' WHERE id='recent'")
        cursor.execute("UPDATE initial_business_setups SET data=jsonb_set(data,'{services,0,proposed_description}',to_jsonb('Новая версия'::text))")
    db.commit()
    assert client.post(chat, json=submit).status_code == 409
    request["version"] = client.get(chat).json["map_work"]["offers"][0]["version"]
    prefs = "/api/operator/funnel-hints/preferences?business_id=point"
    assert client.post(prefs, json={"enabled":False}).status_code == 200
    assert "map_work" not in client.get(chat).json
    assert client.post(chat, json=submit).status_code == 409
    client.post(prefs, json={"enabled":True})
    current = client.post(chat, json=submit).json["map_work"]
    assert current == client.post(today, json=submit).json["map_work"]
    assert not current["offers"] and len(current["orders"]) == 1
    order = current["orders"][0]
    assert order["status"] == "ready" and order["offer"]["changes"][0]["after"] == "Новая версия"
    client.post(prefs, json={"enabled":False})
    assert client.get(today).json["map_work"] == current
    step = dict(submit, request=dict(request, action="set_status", id=order["id"], revision=order["revision"], status="in_progress"))
    assert client.post(chat, json=step).status_code == 403
    identity.update(user_id="staff", is_superadmin=True)
    assert client.post(today, json=step).json["map_work"]["orders"][0]["status"] == "in_progress"

def test_after_report_prioritizes_edits_then_only_confirmed_missing_listings(local_funnel, monkeypatch):
    from services import today_map_work
    client, db, identity = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setattr(today_map_work, "require_permission", business_permissions.require_permission)
    cursor = db.cursor()
    with cursor:
        cursor.execute("""
            UPDATE externalbusinessreviews SET response_text='Ответ' WHERE company_location_id='branch';
            ALTER TABLE cards ADD COLUMN updated_at timestamptz DEFAULT now();
            ALTER TABLE businesses ADD COLUMN name text DEFAULT 'Оливер', ADD COLUMN city text DEFAULT 'Санкт-Петербург',
                ADD COLUMN address text DEFAULT 'улица Савушкина, 127', ADD COLUMN phone text DEFAULT '+70000000000',
                ADD COLUMN business_type text DEFAULT 'Салон', ADD COLUMN website text, ADD COLUMN working_hours text,
                ADD COLUMN is_active bool DEFAULT true, ADD COLUMN updated_at timestamptz DEFAULT now();
            CREATE TEMP TABLE agent_runs(id text, business_id text);
            CREATE TEMP TABLE agent_artifacts(id text, run_id text, artifact_type text, payload_json jsonb, created_at timestamptz DEFAULT now());
            INSERT INTO agent_runs VALUES ('audit', 'point');
            INSERT INTO agent_artifacts VALUES
                ('a','audit','map_card_initial_audit','{"provider":"2gis","status":"not_created","method":"owner_confirmation"}'),
                ('b','audit','map_card_initial_audit','{"provider":"google","status":"unknown","method":"owner_confirmation"}');
        """)
    db.commit()
    saved = client.post(chat, json=accept).json
    offers = saved["map_work"]["offers"]
    assert [item["kind"] for item in offers] == ["update_yandex_services"]
    service = offers[0]
    request = dict(action="later", business_id="point", kind=service["kind"], version=service["version"])
    step = dict(action="report_map_work", report_id=saved["orders"][0]["id"], request=request)
    next_offers = client.post(chat, json=step).json["map_work"]["offers"]
    assert [item["kind"] for item in next_offers] == ["create_2gis"]
    assert client.get(today).json["map_work"]["offers"] == next_offers
    cursor = db.cursor()
    with cursor:
        cursor.execute("UPDATE businesses SET address='Другая, 7' WHERE id='point'")
    db.commit()
    request.update(action="accept", kind="create_2gis", version=next_offers[0]["version"])
    assert client.post(today, json=step).status_code == 409
    assert "map_work" not in client.get(chat).json


def test_legacy_automatic_summary_matches_current_edits_without_rewriting_history(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    cursor = db.cursor()
    cursor.execute("""UPDATE externalbusinessreviews SET response_text='Ответ' WHERE company_location_id='branch';
        UPDATE initial_business_setups SET data=jsonb_set(data, '{services}', '[
          {"original":"Тонирование","description":"","proposed_description":"Тонирование — Оливер, Санкт-Петербург."},
          {"original":"Стрижка женская","description":"Цена от 900 ₽.",
           "proposed_description":"Цена от 900 ₽. Стрижка женская — Оливер, Санкт-Петербург.",
           "keywords":[{"text":"женская стрижка","source":"Wordstat","views":12,"dated":"2026-11-01"}]}
        ]'::jsonb)""")
    db.commit()
    accepted = client.post(chat, json=accept).json
    first = accepted['orders'][0]
    assert first['result']['automatic']
    cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(
        payload_json #- '{result,seo_revision}', '{result,changes}', '63'::jsonb) WHERE id=%s
        RETURNING payload_json""", (first['id'],))
    persisted = cursor.fetchone()['payload_json']
    db.commit()
    for path in (today, chat):
        current = client.get(path).json
        result = current['orders'][0]['result']
        assert result['services'] == 2 and result['changes'] == 1
        edit, = current['map_work']['offers'][0]['changes']
        assert edit['proposed'] == 'Женская стрижка' and edit['after'] == 'Цена от 900 ₽.'
        assert result['example']['reason'] == edit['reason']
        assert result['example']['search_query']['views'] == 12
    cursor.execute("SELECT payload_json FROM journey_actions WHERE id=%s", (first['id'],))
    assert cursor.fetchone()['payload_json'] == persisted
    cursor.execute("""UPDATE initial_business_setups SET data=jsonb_set(data,'{services}',(data->'services') - 1)""")
    db.commit()
    no_changes = client.get(today).json
    assert no_changes['orders'][0]['result']['changes'] == 0
    assert not no_changes.get('map_work')
    cursor.close()


def _welcome_schema(db):
    with db.cursor() as c:
        c.execute("""
            ALTER TABLE users ADD COLUMN is_verified boolean DEFAULT TRUE, ADD COLUMN email text,
                ADD COLUMN name text, ADD COLUMN phone text, ADD COLUMN password_hash text,
                ADD COLUMN verification_token text, ADD COLUMN created_at timestamptz, ADD COLUMN updated_at timestamptz;
            ALTER TABLE businesses ADD COLUMN owner_id text DEFAULT 'owner', ADD COLUMN name text DEFAULT 'Оливер',
                ADD COLUMN city text DEFAULT 'Санкт-Петербург', ADD COLUMN address text DEFAULT 'улица Савушкина, 127',
                ADD COLUMN phone text DEFAULT '+70000000000', ADD COLUMN business_type text DEFAULT 'Салон',
                ADD COLUMN website text, ADD COLUMN working_hours text, ADD COLUMN is_active bool DEFAULT true,
                ADD COLUMN updated_at timestamptz DEFAULT now();
            ALTER TABLE userservices ADD COLUMN source text, ADD COLUMN external_id text;
            ALTER TABLE initial_business_setups ADD COLUMN updated_at timestamptz DEFAULT now();
            ALTER TABLE cards ADD COLUMN products jsonb DEFAULT '[]', ADD COLUMN reviews_count int DEFAULT 14,
                ADD COLUMN updated_at timestamptz DEFAULT now(), ADD COLUMN external_profile_id text DEFAULT '10000000-0000-0000-0000-000000000001';
            ALTER TABLE parsequeue ADD COLUMN id text, ADD COLUMN user_id text, ADD COLUMN company_location_id text,
                ADD COLUMN external_profile_id text, ADD COLUMN task_type text, ADD COLUMN source text, ADD COLUMN url text,
                ADD COLUMN created_at timestamptz DEFAULT now(), ADD COLUMN updated_at timestamptz DEFAULT now();
            CREATE TEMP TABLE companies(id text, canonical_name text,status text);
            CREATE TEMP TABLE company_locations(id text, company_id text, city text, address text, display_name text,
                country text,timezone text, latitude numeric,longitude numeric,status text);
            CREATE TEMP TABLE company_external_profiles(id text, company_location_id text, provider text, external_id text, canonical_url text,status text);
            CREATE TEMP TABLE business_company_links(business_id text,company_id text,company_location_id text,relation_role text,is_primary bool);
            CREATE TEMP TABLE businessmaplinks(id text,business_id text,user_id text,map_type text,url text,created_at timestamptz DEFAULT now());
            CREATE TEMP TABLE operator_async_jobs(id text,business_id text,status text,kind text);
            CREATE TEMP TABLE agent_runs(id text,business_id text);
            CREATE TEMP TABLE agent_artifacts(id text,run_id text,artifact_type text,payload_json jsonb,created_at timestamptz DEFAULT now());
            INSERT INTO companies VALUES('org','Оливер','active');
            INSERT INTO company_locations VALUES ('branch','org','Санкт-Петербург','улица Савушкина, 127','Оливер','RU','Europe/Moscow',NULL,NULL,'active');
            INSERT INTO company_external_profiles VALUES ('10000000-0000-0000-0000-000000000001','branch','yandex','123456','https://yandex.ru/maps/org/123456/','active');
        """)
    db.commit()


def _ready_welcome(db, check_id, owner_id):
    with db.cursor() as c:
        c.execute("""UPDATE cards SET created_at=clock_timestamp(), overview=jsonb_set(overview,
              '{registration_check_id}',to_jsonb(%s::text)) WHERE business_id='point';
            UPDATE initial_business_setups SET data=jsonb_set(data,'{registration_check_id}',to_jsonb(%s::text)) ||
              '{"registration_details_enabled":true,"service_ai":{"state":"ready","regional_checked":1},"seo_dirty":false,"completion":{"stages":{"seo":{"processed":1}}},
                "services":[{"key":"cut","original":"Стрижка","proposed":"Стрижка с укладкой","description":"",
                "proposed_description":"В услугу входит укладка.","reason":"Уточнили состав услуги",
                "source_business_id":"point","source_url":"https://yandex.ru/maps/org/123456/"}]}'::jsonb;
            INSERT INTO reviewreplydrafts (id,business_id,review_id,user_id,review_text,rating,generated_text,status,updated_at)
                SELECT 'd'||id,business_id,id,%s,text,rating,'Спасибо за отзыв '||id,'draft',now()
                FROM externalbusinessreviews WHERE company_location_id='branch' AND source='yandex_maps'
                AND is_current AND btrim(text)<>'' AND response_text IS NULL;
            UPDATE parsequeue SET status='completed', updated_at=now() WHERE id=%s""",
                  (check_id,check_id,owner_id,check_id))
    db.commit()


def test_welcome_publication_and_map_work_without_pilot(local_funnel, monkeypatch):
    from services import today_map_work
    client, db, identity = local_funnel
    chat, today, _ = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    monkeypatch.setattr(today_map_work, "require_permission", business_permissions.require_permission)
    _welcome_schema(db)
    with db.cursor() as c:
        c.execute("""INSERT INTO businessmaplinks (business_id,map_type,url)
                     VALUES ('point','yandex','https://yandex.ru/maps/org/123456/');
                     INSERT INTO parsequeue(id,user_id,business_id,status,source,task_type,url,company_location_id,external_profile_id)
                     VALUES('check','owner','point','pending','yandex_maps_native','parse_card','https://yandex.ru/maps/org/123456/',
                          'branch','10000000-0000-0000-0000-000000000001')""")
    _ready_welcome(db, "check", "owner")
    preview = "/api/operator/today/registration-map-check?business_id=point&preview=check"

    def current():
        return client.get(preview).json["registration_map_check"]["result"]["analysis"]

    analysis = current()
    selected = [r["id"] for r in analysis["replies"]]
    assert len(selected) > 10 and "elsewhere" not in selected
    command = dict(action="request_publication",kind="review_replies",registration_id="check",
                   selected=selected, version=analysis["publication"]["version"], confirmation="ready")
    assert client.post(chat, json=dict(command, registration_id="old")).status_code == 409
    assert client.post(chat, json=dict(command, selected=["elsewhere"])).status_code == 409
    with db.cursor() as c:
        c.execute("UPDATE reviewreplydrafts SET edited_text='Правка владельца' WHERE review_id=%s", (selected[0],))
    db.commit()
    assert client.post(chat, json=command).status_code == 409
    command["version"] = current()["publication"]["version"]
    response = client.post(chat, json=command)
    assert response.status_code == 200, response.json
    work = response.json["orders"][0]
    assert work["status"] == "ready" and work["offer"]["confirmation"] == "ready"
    assert current()["publication"]["requested"]
    assert client.post(today, json=command).json["orders"] == [work]
    service = client.get(today).json["map_work"]["offers"][0]
    assert service["kind"] == "update_yandex_services"
    assert len(service["changes"]) == 1
    assert service["pending_access"] == work["id"]
    request = dict(business_id="point",kind=service["kind"],version=service["version"],action="accept")
    result = client.post(chat,json=dict(action="report_map_work",request=request))
    assert result.status_code == 200 and result.json["map_work"]["orders"][0]["status"] == "ready"
    with db.cursor() as c:
        c.execute("UPDATE externalbusinessreviews SET response_text='Чужой текст',raw_payload=jsonb_build_object('ownerReplyText','Чужой текст'),last_seen_at=clock_timestamp()")
        funnel_hints.reconcile_listing_reports(c)
    db.commit()
    assert client.get(today).json["orders"][0]["status"] == "ready"
    with db.cursor() as c:
        c.execute("""UPDATE externalbusinessreviews r SET response_text=coalesce(d.edited_text,d.generated_text),
            raw_payload=jsonb_build_object('ownerReplyText',coalesce(d.edited_text,d.generated_text)),last_seen_at=clock_timestamp()
            FROM reviewreplydrafts d WHERE d.review_id=r.id""")
        funnel_hints.reconcile_listing_reports(c)
    db.commit()
    assert client.get(chat).json["orders"][0]["status"] == "completed"
    assert client.get(today).json["orders"][0]["status"] == "completed"


@pytest.mark.parametrize("stale", [False, True])
def test_welcome_internal_report_respects_pending_seo_and_snoozed_catalog(local_funnel, monkeypatch, stale):
    from services import today_map_work
    client, db, identity = local_funnel
    chat, today, _ = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    monkeypatch.setattr(today_map_work, "require_permission", business_permissions.require_permission)
    _welcome_schema(db)
    with db.cursor() as c:
        c.execute("""INSERT INTO businessmaplinks (business_id,map_type,url)
            VALUES ('point','yandex','https://yandex.ru/maps/org/123456/')""")
    _ready_welcome(db, "check", "owner")
    with db.cursor() as c:
        c.execute("""UPDATE initial_business_setups SET data=data ||
            '{"seo_prepared":false,"service_ai":{"state":"queued"}}'::jsonb""")
    db.commit()
    assert not client.get(chat).json.get("map_work", {}).get("offers")
    with db.cursor() as c:
        c.execute("""UPDATE initial_business_setups SET data=data ||
            '{"seo_prepared":true,"service_ai":{"state":"fallback"}}'::jsonb""")
    db.commit()
    edit, = client.get(chat).json["map_work"]["offers"]
    defer = dict(action="report_map_work", request=dict(kind=edit["kind"], version=edit["version"],
                                                       business_id="point", action="later"))
    offer = client.post(chat, json=defer).json["offer"]
    assert offer["kind"] == "review_first_results" and offer["remaining"] > 10
    if stale:
        with db.cursor() as c:
            c.execute("UPDATE reviewreplydrafts SET review_text='Предыдущая версия' WHERE review_id='r12'")
        db.commit()
    request = dict(action="accept", kind=offer["kind"], version=offer["version"])
    response = client.post(chat, json=request)
    assert response.status_code == 200, response.json
    order, = response.json["orders"]
    assert order["status"] == "completed" and order["result"]["automatic"]
    assert order["result"]["unanswered"] == offer["remaining"]
    if stale:
        assert order["replies"] == {"state": "pending", "items": []}
    else:
        assert order["replies"]["state"] == "ready"
        items = order["replies"]["items"]
        assert len(items) == 10 and items[0]["id"] == "r12"
        assert all(item["reply"] == "Спасибо за отзыв " + item["id"] for item in items)
        listing_replies.prepare_next(db, lambda *_: pytest.fail("must reuse existing drafts"))
    assert not response.json.get("map_work", {}).get("offers")
    assert client.post(chat, json=request).json["orders"] == [order]
    assert client.get(today).json["orders"] == [order]
    with db.cursor() as c:
        c.execute("SELECT payload_json->>'result_proof' proof FROM journey_actions WHERE id=%s", (order["id"],))
        assert len(c.fetchone()["proof"]) == 64


def test_approved_price_and_replies_follow_verified_branch_without_pilot(local_funnel, monkeypatch):
    from psycopg2.extras import Json
    from services import today_map_work
    from tests.test_service_price_plan import draft

    client, db, actor = local_funnel
    chat, today, accept = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    monkeypatch.setattr(today_map_work, "require_permission", business_permissions.require_permission)
    _welcome_schema(db)
    _ready_welcome(db, "check", "owner")
    items, answers = draft()
    cur = db.cursor()
    # The production cards table stores a UTC timestamp without a zone.
    cur.execute("SET TIME ZONE 'UTC'")
    cur.execute("ALTER TABLE pg_temp.cards ALTER COLUMN created_at TYPE timestamp without time zone")
    cur.execute("""UPDATE initial_business_setups SET data=data || %s WHERE business_id='point'""",
                (Json(dict(services=items, price_review={})),))
    db.commit()
    response = client.post(chat, json=accept)
    assert response.status_code == 200, response.json
    result = response.json
    original, = result['map_work']['offers']
    assert original['price_plan']['pending'] == 3
    request = dict(action='accept', kind=original['kind'], business_id='point', version=original['version'])
    command = dict(action='report_map_work', request=request, report_id=result['orders'][0]['id'])
    assert client.post(today, json=command).status_code == 409
    cur.execute("UPDATE initial_business_setups SET data=data || %s", (Json(dict(price_review=answers)),))
    db.commit()
    assert client.post(chat, json=command).status_code == 409
    offer, = client.get(today).json['map_work']['offers']
    assert offer['price_plan']['total'] == 4 and offer['price_plan']['pending'] == 0
    request['version'] = offer['version']
    approved = client.post(chat, json=command)
    assert approved.status_code == 200, approved.json
    order, = approved.json['map_work']['orders']
    assert order['offer'] == offer and order['status'] == 'ready'
    assert client.post(today, json=command).json['map_work']['orders'] == [order]
    request.update(action='set_status', status='in_progress', id=order['id'], revision=1)
    assert client.post(chat, json=command).status_code == 403
    actor.update(user_id='staff', is_superadmin=True)
    assert client.post(today, json=command).status_code == 200
    request.update(status='completed', result_url=offer['listing_url'], verified=True, revision=2)
    assert client.post(chat, json=command).status_code == 409
    request.update(status='waiting')
    assert client.post(chat, json=command).status_code == 200
    actual = [dict(name=item['proposed'], description=item['after'], price=item['price_after'])
              for item in offer['changes']]
    cur.execute("""UPDATE cards SET is_latest=false;
        INSERT INTO cards(id,business_id,title,address,url,products,is_latest,created_at,company_location_id)
        SELECT 'updated',business_id,title,address,url,%s,true,clock_timestamp(),'other' FROM cards WHERE id='card'""",
                (Json(actual),))
    today_map_work.reconcile_map_work(cur, '*')
    cur.execute("SELECT status FROM journey_actions WHERE id=%s", (order['id'],))
    assert cur.fetchone()['status'] == 'waiting'
    cur.execute("UPDATE cards SET company_location_id='branch',products=%s WHERE id='updated'",
                (Json([actual[0], dict(actual[1], price='2500'), *actual[2:]]),))
    today_map_work.reconcile_map_work(cur, '*')
    cur.execute("SELECT status FROM journey_actions WHERE id=%s", (order['id'],))
    assert cur.fetchone()['status'] == 'waiting'
    cur.execute("UPDATE cards SET products=%s WHERE id='updated'", (Json(actual),))
    for _ in range(2):
        funnel_hints.reconcile_listing_reports(cur)
    db.commit()
    actor.update(user_id='owner', is_superadmin=False)
    for page in (chat, today):
        body = client.get(page).json
        done, = body['map_work']['orders']
        assert done['status'] == 'completed' and done['verified_at'].endswith('+00:00') and not body['map_work']['offers']
        assert len(body['orders'][0]['replies']['items']) == 10
    cur.execute("SELECT COUNT(*) n FROM journey_action_events WHERE action_id=%s AND command='verify_map'", (order['id'],))
    assert cur.fetchone()['n'] == 1
    cur.execute("""UPDATE cards SET is_latest=false;
        INSERT INTO cards(id,business_id,title,address,url,products,is_latest,created_at,company_location_id)
        SELECT 'refreshed',business_id,title,address,url,products,true,clock_timestamp(),company_location_id
        FROM cards WHERE id='updated'""")
    db.commit()
    assert len(client.get(chat).json['orders'][0]['replies']['items']) == 10
    cur.execute("UPDATE cards SET company_location_id='other' WHERE id='refreshed'")
    db.commit()
    assert client.get(today).json['orders'][0]['replies']['items'] == []


@pytest.mark.parametrize("existing_sync", [False, True])
def test_review_path_from_ten_to_regular_drafts(local_funnel, monkeypatch, existing_sync):
    client, db, _ = local_funnel
    chat, today, _ = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    c = db.cursor()
    c.execute("""
        CREATE TEMP TABLE company_locations(id text PRIMARY KEY, timezone text, city text);
        ALTER TABLE businesses ADD COLUMN subscription_status text DEFAULT 'active',
          ADD COLUMN subscription_tier text DEFAULT 'starter', ADD COLUMN subscription_ends_at timestamptz,
          ADD COLUMN is_active boolean DEFAULT true;
        CREATE TEMP TABLE businessmaplinks (business_id text,url text,map_type text,created_at timestamptz DEFAULT now());
        INSERT INTO businessmaplinks SELECT id,yandex_url,'yandex' FROM businesses WHERE id='point';
        ALTER TABLE businesscardautomationsettings ADD PRIMARY KEY (business_id),
          ALTER COLUMN review_sync_enabled SET DEFAULT false, ADD COLUMN review_reply_enabled boolean DEFAULT false,
          ADD COLUMN review_sync_interval_hours int DEFAULT 24, ADD COLUMN review_sync_schedule_mode text DEFAULT 'interval',
          ADD COLUMN review_reply_trigger text, ADD COLUMN review_sync_next_run_at timestamptz,
          ADD COLUMN review_reply_next_run_at timestamptz, ADD COLUMN news_enabled boolean DEFAULT false,
          ADD COLUMN updated_by text, ADD COLUMN created_by text, ADD COLUMN updated_at timestamptz DEFAULT now();
        INSERT INTO externalbusinessreviews(id,business_id,source,text,rating,company_location_id,is_current,created_at)
          SELECT 'more'||n,'point','yandex','Ещё отзыв '||n,5,'branch',TRUE,NOW()-n*interval '1 day'
          FROM generate_series(1,22) n;
        INSERT INTO reviewreplydrafts(id,business_id,review_id,user_id,review_text,rating,generated_text,status)
          SELECT 'draft-'||id,business_id,id,'owner',text,rating,'Ответ к '||id,'draft' FROM externalbusinessreviews;
    """)
    if existing_sync:
        c.execute("""INSERT INTO businesscardautomationsettings
            (business_id,news_enabled,review_sync_enabled,review_sync_interval_hours) VALUES ('point',true,true,72)""")
    db.commit()
    offer = client.get(chat).json["offer"]
    report = client.post(chat, json=dict(action="accept", kind=offer["kind"], version=offer["version"])).json
    batch = report["orders"][0]["replies"]
    assert len(batch["items"]) == 10

    def approve(batch, remaining=False):
        return dict(action="request_publication", kind="review_replies", version=batch["version"],
                    remaining=remaining, selected=[item["id"] for item in batch["items"]])

    def sync(items):
        for item in items:
            c.execute("""UPDATE externalbusinessreviews SET response_text=%s, last_seen_at=clock_timestamp(),
                raw_payload=jsonb_build_object('ownerReplyText',%s::text) WHERE business_id='point' AND id=%s""",
                (item["reply"], item["reply"], item["id"]))
            assert c.rowcount == 1
        funnel_hints.reconcile_listing_reports(c)
        funnel_hints.reconcile_listing_reports(c)
        db.commit()

    assert client.post(chat, json=approve(batch, True)).status_code == 409
    assert client.post(today, json=approve(batch)).status_code == 200
    items = batch["items"]
    sync(items[:7] + [dict(items[7], reply="Другой ответ")])
    c.execute("UPDATE externalbusinessreviews SET last_seen_at=now()-interval '1 day' WHERE id=%s", (items[0]["id"],))
    db.commit()
    progress = client.get(chat).json
    assert "review_followup" not in progress and not progress["offer"]
    assert next(o for o in progress["orders"] if o["offer"].get("publication"))["verified_count"] == 6
    sync(items)
    step = client.get(today).json["review_followup"]
    assert step == client.get(chat).json["review_followup"]
    assert (step["confirmed"], step["remaining"], len(step["batch"]["items"])) == (10, 25, 25)
    assert set(approve(step["batch"])["selected"]).isdisjoint(approve(batch)["selected"])
    command = approve(step["batch"], True)
    assert client.post(chat, json=dict(command, selected=["elsewhere"])).status_code == 409
    c.execute("UPDATE reviewreplydrafts SET edited_text='Исправили ответ' WHERE review_id=%s", (command["selected"][0],))
    db.commit()
    assert client.post(today, json=command).status_code == 409
    batch = client.get(chat).json["review_followup"]["batch"]
    assert client.post(chat, json=approve(batch, True)).status_code == 200
    assert "review_followup" not in client.get(today).json
    sync(batch["items"])
    step = client.get(chat).json["review_followup"]
    assert (step["confirmed"], step["remaining"], step["monitoring"], step["sync"]) == (35, 0, "available", existing_sync)
    enable = dict(kind="review_monitoring", followup=True, action="enable_monitoring", version=step["version"])
    assert client.post(today, json=enable).status_code == 409
    enable["confirmed"] = True
    assert client.post(chat, json=dict(enable, action="later")).status_code == 200
    assert "monitoring" not in client.get(today).json["review_followup"]
    assert client.post(today, json=enable).status_code == 409
    assert client.post(today, json=dict(enable, action="restore")).status_code == 200
    c.execute("UPDATE businesses SET subscription_status='inactive'")
    db.commit()
    assert client.get(chat).json["review_followup"]["monitoring"] == "plan"
    assert client.post(today, json=enable).status_code == 409
    c.execute("UPDATE businesses SET subscription_status='active'")
    c.execute("UPDATE businessmaplinks SET url='https://yandex.ru/maps/org/998899/'")
    db.commit()
    assert client.post(today, json=enable).status_code == 409
    c.execute("UPDATE businessmaplinks SET url='https://yandex.ru/maps/org/123456/'")
    c.execute("UPDATE externalbusinessreviews SET is_current=false WHERE id=%s", (items[0]["id"],))
    db.commit()
    assert client.get(chat).json["review_followup"]["incomplete"]
    assert client.post(today, json=enable).status_code == 409
    c.execute("UPDATE externalbusinessreviews SET is_current=true WHERE id=%s", (items[0]["id"],))
    db.commit()
    for endpoint in (chat, today):
        receipt = client.post(endpoint, json=enable).json
        assert receipt["review_followup"]["monitoring"] == "enabled" and receipt["offer"] is None
    c.execute("SELECT * FROM businesscardautomationsettings")
    settings, = c.fetchall()
    assert settings["review_sync_enabled"] and settings["review_reply_enabled"]
    assert settings["review_reply_trigger"] == "after_review_sync" and settings["news_enabled"] == existing_sync
    assert settings["review_sync_interval_hours"] == (72 if existing_sync else 24)
    assert existing_sync or settings["review_sync_next_run_at"]
    c.execute("SELECT COUNT(*) n FROM journey_action_events WHERE command='enable_monitoring'")
    assert c.fetchone()["n"] == 1
    c.execute("""INSERT INTO externalbusinessreviews(id,business_id,source,text,rating,company_location_id,is_current,created_at)
        VALUES ('new','point','yandex','Новый отзыв',5,'branch',true,now())""")
    db.commit()
    fresh = client.get(today).json["review_followup"]
    assert fresh["remaining"] == 1 and not fresh["batch"] and "monitoring" not in fresh and fresh["recurring"]
    c.execute("""INSERT INTO reviewreplydrafts(id,business_id,review_id,user_id,review_text,rating,generated_text,status)
        VALUES ('newdraft','point','new','owner','Новый отзыв',5,'Новый ответ','draft')""")
    db.commit()
    fresh = client.get(chat).json["review_followup"]
    assert [item["id"] for item in fresh["batch"]["items"]] == ["new"]
    assert fresh["recurring"] and fresh == client.get(today).json["review_followup"]


def _news_input(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, _ = _pilot_input(local_funnel, monkeypatch)
    monkeypatch.setenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "*")
    monkeypatch.delenv("LOCALOS_MAP_WORK_PILOT", raising=False)
    c = db.cursor()
    c.execute("""
        CREATE TEMP TABLE company_locations(id text PRIMARY KEY, timezone text, city text);
        INSERT INTO company_locations VALUES ('branch','Europe/Moscow','Санкт-Петербург'),
            ('elsewhere','Asia/Vladivostok','Владивосток');
        ALTER TABLE businesses ADD COLUMN owner_id text DEFAULT 'owner', ADD COLUMN is_active boolean DEFAULT true;
        ALTER TABLE cards ADD COLUMN products jsonb, ADD COLUMN news jsonb;
        CREATE TEMP TABLE contentplans(id text PRIMARY KEY, business_id text, scope_type text, scope_target_id text,
            title text,period_days int,period_start date,period_end date,plan_status text,generation_mode text,
            input_snapshot_json jsonb,generated_plan_json jsonb,created_by text,updated_at timestamptz DEFAULT NOW());
        CREATE TEMP TABLE contentplanitems(id text PRIMARY KEY,plan_id text REFERENCES contentplans(id),
            business_id text,scheduled_for date,content_type text,theme text,goal text,source_kind text,
            source_ref text,status text,metadata_json jsonb,draft_text text,usernews_id text,updated_at timestamp DEFAULT NOW());
        CREATE TEMP TABLE content_voice_profiles(business_id text,preferences_json jsonb);
        ALTER TABLE social_posts ADD COLUMN content_plan_item_id text;
        UPDATE cards SET products='[{"name":"Детская стрижка"},{"name":"Педикюр"},{"name":"Мужская стрижка"},
            {"name":"Укладка волос"},{"name":"Массаж головы"}]';
        UPDATE externalbusinessreviews SET created_at=now()-interval '2 days',response_text='Спасибо'
           WHERE company_location_id='branch' AND business_id='point';
        UPDATE externalbusinessreviews SET text='Стрижка понравилась, звоните +7 (999) 123-45-67'
           WHERE id='answered';
        ALTER TABLE businesscardautomationsettings ADD COLUMN review_reply_enabled boolean DEFAULT true,
          ADD COLUMN updated_at timestamptz DEFAULT now(), ADD COLUMN review_sync_next_run_at timestamptz;
        INSERT INTO businesscardautomationsettings(business_id,review_sync_enabled) VALUES ('point',true);
        CREATE TEMP TABLE businessmaplinks(business_id text,url text,map_type text,created_at timestamptz DEFAULT now());
        INSERT INTO businessmaplinks SELECT id,yandex_url,'yandex' FROM businesses WHERE id='point';
        CREATE TEMP TABLE businesscardautomationevents(id text,business_id text,action_type text,
            status text,triggered_by text,payload_json jsonb,created_at timestamptz DEFAULT clock_timestamp());
        CREATE TEMP TABLE usernews(id text PRIMARY KEY,business_id text,user_id text,service_id text,
            source_text text,generated_text text,original_generated_text text,edited_before_approve boolean,
            prompt_key text,prompt_version text,approved int,created_at timestamptz,updated_at timestamptz);
        DELETE FROM social_posts WHERE business_id='point';
        INSERT INTO usernews(id,business_id,prompt_key,generated_text,approved)
          VALUES ('foreign','foreign','first_listing_news','Чужая новость',0);
        INSERT INTO businesscardautomationevents VALUES
          ('start','point','review_sync','success','scheduler',
          '{"task_id":"job","source_url":"https://yandex.ru/maps/org/123456/"}',NOW()-interval '1 hour');
    """)
    db.commit()

    def event(key, trigger="reviews_delta", status="success"):
        c.execute("""INSERT INTO businesscardautomationevents VALUES
            (%s,'point','review_sync',%s,%s,'{"business_id":"point"}')""", (key, status, trigger))
        db.commit()

    def run_worker():
        funnel_hints.reconcile_listing_reports(c)
        db.commit()

    def overview(route=today):
        response = client.get(route)
        assert response.status_code == 200
        return response.json

    return chat, today, event, run_worker, overview


def test_recurring_checks_to_first_news_without_onboarding_or_pilot(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    c = db.cursor()
    chat, today, event, run_worker, overview = _news_input(local_funnel, monkeypatch)
    run_worker()
    queued = overview()
    assert queued["review_followup"]["checks"][0]["state"] == "queued" and not queued["offer"]
    event("google", "google_business")
    run_worker()
    assert overview()["review_followup"]["checks"][0]["state"] == "queued"
    event("done")
    assert not overview()["offer"]  # reads do not write drafts
    run_worker()
    run_worker()
    ready = overview()
    assert ready["review_followup"]["checks"][0]["new"] == 0
    post = ready["offer"]
    assert post and post == overview(chat)["offer"] and post["matched"]
    assert "Детская стрижка" in post["preview"] and "Савушкина" in post["preview"]
    assert "999" not in post["preview"] and "Чужая" not in post["preview"]
    c.execute("SELECT id,user_id,approved FROM usernews WHERE business_id='point'")
    assert [dict(row) for row in c.fetchall()] == [dict(id=post["draft_id"], user_id="owner", approved=0)]
    command = dict(kind="prepare_publication", action="later", followup=True, version=post["version"])
    assert client.post(chat, json=command).status_code == 200 and not overview()["offer"]
    assert client.post(today, json=dict(command, action="restore")).json["offer"] == post
    assert client.post(today, json=dict(command, action="accept")).status_code == 400
    event("failed", "parser", "error")
    result = overview()
    assert not result["offer"]
    assert [row["state"] for row in result["review_followup"]["checks"]] == ["failed", "completed"]
    event("retry")
    assert overview()["offer"] == post
    c.execute("""UPDATE usernews SET generated_text='Правки владельца' WHERE id=%s""", (post["draft_id"],))
    db.commit()
    assert client.post(chat, json=command).status_code == 409
    assert overview()["offer"]["preview"] == "Правки владельца"
    c.execute("""UPDATE users SET map_hint_preferences='{"enabled":false}' WHERE id='owner'""")
    db.commit()
    assert not overview()["offer"] and overview(chat)["review_followup"]["checks"]
    c.execute("""UPDATE users SET map_hint_preferences='{}';
        INSERT INTO externalbusinessreviews(id,business_id,source,text,company_location_id,is_current,created_at)
          VALUES ('fresh','point','yandex','Новый отзыв','branch',true,clock_timestamp()),
                 ('wrong','point','yandex','Другая точка','elsewhere',true,clock_timestamp())""")
    event("again")
    fresh = overview()
    assert fresh["review_followup"]["checks"][0]["new"] == 1 and not fresh["offer"]
    c.execute("UPDATE externalbusinessreviews SET response_text='Ответ' WHERE id='fresh'")
    c.execute("UPDATE usernews SET approved=1 WHERE id=%s", (post["draft_id"],))
    run_worker()
    assert not overview()["offer"]
    c.execute("SELECT count(*) n FROM usernews WHERE business_id='point'")
    assert c.fetchone()["n"] == 1
    c.execute("SELECT count(*) n FROM social_posts WHERE business_id='point'")
    assert c.fetchone()["n"] == 0
    c.execute("""ALTER TABLE social_posts ADD COLUMN metadata_json jsonb;
        INSERT INTO social_posts(id,business_id,status,platform,platform_text,metadata_json) VALUES
            ('another','point','draft','yandex_maps','Другая точка','{"company_location_id":"elsewhere"}'),
            ('prepared','point','needs_review','yandex_maps','Готовый материал','{"company_location_id":"branch"}')""")
    db.commit()
    existing = overview()["offer"]
    assert existing["preview"] == "Готовый материал" and existing == overview(chat)["offer"]
    c.execute("UPDATE social_posts SET status='queued' WHERE id='prepared'")
    db.commit()
    assert not overview()["offer"]


def test_news_uses_only_eligible_catalog_text():
    from services.first_listing_news import compose
    assert not compose("Студия", "Центр", [], ["Очень нравится массаж"])
    assert not compose("Студия", "Центр", [{"name": "Позвоните +7 999 123-45-67"}], [])
    post = compose("Мастерская", "Лесная, 5", {"Ремонт": [
        {"name": "Ремонт велосипедов", "description": "Настройка тормозов и переключателей."},
        {"name": "Установка багажника", "description": "Установим багажник на ваш велосипед."},
    ]}, ["Спасибо за установку багажника. Мой телефон 1234567890"])
    assert post["matched"] and "Установка багажника" in post["text"] and "123456" not in post["text"]


def _snapshot(db, text, card="fresh", location="branch", url="https://yandex.ru/maps/org/123456/"):
    from psycopg2.extras import Json
    with db.cursor() as cursor:
        cursor.execute("UPDATE cards SET is_latest=false WHERE business_id='point'")
        cursor.execute("""INSERT INTO cards(id,business_id,url,title,address,is_latest,created_at,
            company_location_id,overview,products,news)
            SELECT %s,business_id,%s,title,address,true,clock_timestamp(),%s,overview,products,%s
            FROM cards WHERE id='card'""", (card, url, location, Json([{"text": text}])))
    db.commit()


def _grant_test_access(db):
    with db.cursor() as cursor:
        cursor.execute("""ALTER TABLE businesses ADD COLUMN name text DEFAULT 'Оливер',
            ADD COLUMN city text DEFAULT 'Санкт-Петербург',ADD COLUMN address text DEFAULT 'Савушкина, 127';
            CREATE TEMP TABLE externalbusinessaccounts(id text,business_id text,source text,
            is_active boolean,external_id text,auth_data_encrypted text,last_error text,last_sync_at timestamptz,updated_at timestamptz,created_at timestamptz);
            INSERT INTO externalbusinessaccounts VALUES
                ('test','point','yandex_business',true,'123456','test',NULL,NOW())""")
    db.commit()


def test_first_publication_consent_exact_branch_proof_and_calendar(local_funnel, monkeypatch):
    client, db, identity = local_funnel
    c = db.cursor()
    chat, today, event, run_worker, overview = _news_input(local_funnel, monkeypatch)
    event("success")
    run_worker()
    offer = overview()["offer"]
    assert offer["access"] is False
    text = offer["preview"].replace("заранее", "накануне")
    command = dict(kind="prepare_publication", action="request_publication", version=offer["version"],
                   followup=True, text=text, confirmation="self")
    assert client.post(chat, json=command).status_code == 400
    command["confirmed"] = True
    assert client.post(today, json=dict(command, text=" ")).status_code == 400
    assert client.post(chat, json=dict(command, version="outdated")).status_code == 409
    assert client.post(today.replace("point", "foreign"), json=command).status_code == 403
    c.execute("UPDATE cards SET news=jsonb_build_array(jsonb_build_object('text',%s::text))", (text,))
    db.commit()
    assert client.post(chat, json=command).status_code == 400
    c.execute("UPDATE cards SET news='[]'")
    db.commit()
    result = client.post(chat, json=command)
    assert result.status_code == 200, result.json
    job = result.json["publication"]
    assert job["text"] == text and job["status"] == "ready" and not job["access"] and job["confirmation"] == "self"
    assert not overview()["offer"] and overview()["publication"] == job
    assert client.post(today, json=command).json["publication"] == job
    assert client.post(chat, json=dict(command, text="Другой текст")).status_code == 409
    c.execute("SELECT approved,generated_text,edited_before_approve FROM usernews WHERE business_id='point'")
    assert dict(c.fetchone()) == dict(approved=1, generated_text=text, edited_before_approve=True)
    c.execute("SELECT id::text FROM journey_actions WHERE action_type='prepare_publication'")
    action, = c.fetchall()
    identity["is_superadmin"] = True
    update = dict(kind="prepare_publication", action="set_status", id=action["id"], revision=1, status="in_progress")
    assert client.post(today, json=update).status_code == 200
    assert client.post(today, json=dict(update, revision=2, status="completed")).status_code == 409
    identity.pop("is_superadmin")
    _grant_test_access(db)
    assert overview(chat)["publication"]["access"] is True
    c.execute("""UPDATE users SET map_hint_preferences='{"enabled":false}'""")
    db.commit()
    for index, (content, location, url) in enumerate([
        (text, "elsewhere", "123456"), (text, "branch", "654321"), (offer["preview"], "branch", "123456"),
    ]):
        _snapshot(db, content, "wrong" + str(index), location, "https://yandex.ru/maps/org/" + url + "/")
        run_worker()
        c.execute("SELECT COUNT(*) n FROM contentplans")
        assert not c.fetchone()["n"]
    assert overview()["publication"]["status"] == "in_progress"
    _snapshot(db, text, "stale")
    c.execute("UPDATE cards SET created_at=NOW()-interval '2 days' WHERE id='stale'")
    db.commit()
    run_worker()
    assert overview()["publication"]["status"] == "in_progress"
    _snapshot(db, text.replace("\n", " "))
    run_worker()
    run_worker()
    done = overview()["publication"]
    assert done == overview(chat)["publication"] and done["verified_at"] and done["status"] == "completed"
    assert done["verified_at"].endswith("+00:00") and done["timezone"] == "Europe/Moscow"
    # Existing actions have the UTC timestamp of a TIMESTAMP WITHOUT TIME ZONE card.
    c.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,
        '{publication_proof,checked_at}', '"2026-12-18T12:20:56.595181"')
        WHERE action_type='prepare_publication'""")
    db.commit()
    assert overview(chat)["publication"]["verified_at"] == "2026-12-18T12:20:56.595181+00:00"
    assert len(done["plan"]["items"]) == 4 and not done["plan"]["existing"]
    c.execute("SELECT plan_status,period_end-period_start days FROM contentplans")
    assert c.fetchall() == [dict(plan_status="draft", days=13)]
    c.execute("SELECT DISTINCT theme FROM contentplanitems")
    themes = [r["theme"] for r in c.fetchall()]
    assert len(themes) == 4 and all("Детская стрижка" not in theme and "999" not in theme for theme in themes)
    c.execute("SELECT count(*) n FROM social_posts WHERE business_id='point'")
    assert not c.fetchone()["n"]
    c.execute("UPDATE contentplanitems SET theme='Правка владельца'")
    db.commit()
    assert overview(chat)["publication"]["plan"]["items"][0]["theme"] == "Правка владельца"


def test_first_publication_rechecks_access_and_keeps_existing_plan(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, event, run_worker, overview = _news_input(local_funnel, monkeypatch)
    event("success")
    run_worker()
    offer = overview()["offer"]
    command = dict(kind="prepare_publication", action="request_publication", version=offer["version"],
                   followup=True, text=offer["preview"], confirmed=True)
    _grant_test_access(db)
    assert client.post(chat, json=command).status_code == 409
    command["version"] = overview(chat)["offer"]["version"]
    pending = client.post(today, json=command).json["publication"]
    assert pending["access"] and not pending["confirmation"]
    c = db.cursor()
    c.execute("""INSERT INTO contentplans(id,business_id,plan_status,period_start,period_end,period_days)
        VALUES ('previous','point','generated',CURRENT_DATE,CURRENT_DATE+29,30)""")
    _snapshot(db, command["text"])
    run_worker()
    assert overview()["publication"]["plan"]["existing"]
    c.execute("SELECT id FROM contentplans")
    assert c.fetchall() == [dict(id="previous")]


def _listing_plan(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, event, run_worker, overview = _news_input(local_funnel, monkeypatch)
    _grant_test_access(db)
    event("done")
    run_worker()
    offer = overview()["offer"]
    request = dict(kind="prepare_publication", action="request_publication", confirmed=True,
                   version=offer["version"], followup=True, text=offer["preview"])
    assert client.post(chat, json=request).status_code == 200
    assert "plan" not in overview()["publication"]
    _snapshot(db, offer["preview"])
    run_worker()
    publication = overview()["publication"]
    plan = publication["plan"]
    assert plan == overview(chat)["publication"]["plan"]
    first = plan["items"][0]
    assert first["status"] == "draft_generated" and first["primary"] and "Педикюр" in first["text"]
    assert "999" not in first["text"] and "Чужая" not in first["text"]
    assert not plan["remaining"] and not any(item.get("text") for item in plan["items"][1:])
    command = dict(kind="listing_plan", action="approve_draft", id=publication["id"], confirmed=True,
                   item_id=first["id"], version=plan["version"], text=first["text"], followup=True)
    return chat, today, command, overview, run_worker


def test_listing_plan_text_review_and_batch_without_dispatch(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, command, overview, run_worker = _listing_plan(local_funnel, monkeypatch)
    c = db.cursor()
    c.execute("SELECT status,draft_text FROM contentplanitems ORDER BY scheduled_for")
    assert [r["status"] for r in c.fetchall()] == ["draft_generated", "planned", "planned", "planned"]
    for patch in [dict(confirmed=False), dict(text="Замена без просмотра"), dict(action="save_draft", text=" "),
                  dict(action="save_draft", text=overview()["publication"]["text"]),
                  dict(action="save_draft", text="а"*3001), dict(action="prepare_remaining", items=[])]:
        assert client.post(chat, json=dict(command, **patch)).status_code == 400
    assert client.post(today.replace("point", "foreign"), json=command).status_code == 403
    assert client.post(today.replace("today", "content"), json=command).status_code == 400
    assert client.post(today, json=dict(command, id="other")).status_code == 409
    edited = command["text"].replace("С покрытием или без?", "Как выбрать покрытие?")
    saved = client.post(chat, json=dict(command, action="save_draft", text=edited)).json["publication"]["plan"]
    assert saved["items"][0]["status"] == "edited" and saved == overview()["publication"]["plan"]
    assert client.post(today, json=command).status_code == 409
    command.update(text=edited, version=saved["version"])
    approved = client.post(today, json=command).json["publication"]["plan"]
    assert approved == overview(chat)["publication"]["plan"] and approved["items"][0]["status"] == "approved"
    assert approved["remaining"] == [i["id"] for i in approved["items"][1:]]
    prepare = dict(kind="listing_plan", id=command["id"], version=approved["version"],
                   action="prepare_remaining", confirmed=True, items=approved["remaining"])
    assert client.post(chat, json=dict(prepare, items=prepare["items"][:1])).status_code == 400
    assert client.post(chat, json=dict(prepare, confirmed=False)).status_code == 400
    done = client.post(chat, json=prepare).json["publication"]["plan"]
    assert not done["remaining"] and done["items"][0] == approved["items"][0]
    assert all(i["status"] == "draft_generated" and i["theme"] == i["text"].splitlines()[0] for i in done["items"][1:])
    assert len({i["text"] for i in done["items"]}) == 4
    assert client.post(today, json=prepare).status_code == 409
    run_worker()
    assert done == overview()["publication"]["plan"]
    c.execute("SELECT status,draft_text FROM contentplanitems ORDER BY scheduled_for")
    assert [dict(r) for r in c.fetchall()] == [dict(status=i["status"], draft_text=i["text"]) for i in done["items"]]
    c.execute("SELECT count(*) n FROM social_posts WHERE business_id='point'")
    assert not c.fetchone()["n"]
    c.execute("SELECT count(*) n FROM usernews WHERE business_id='point'")
    assert c.fetchone()["n"] == 1


def test_listing_plan_preserves_calendar_work_and_requires_current_branch(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, command, overview, _ = _listing_plan(local_funnel, monkeypatch)
    c = db.cursor()
    approved = client.post(chat, json=command).json["publication"]["plan"]
    ids = approved["remaining"]
    batch = dict(kind="listing_plan", id=command["id"], version=approved["version"],
                 action="prepare_remaining", confirmed=True, items=ids)
    c.execute("UPDATE contentplanitems SET draft_text='Своя новость',status='edited' WHERE id=%s", (ids[0],))
    c.execute("INSERT INTO social_posts(id,business_id,content_plan_item_id,status) VALUES ('s','point',%s,'draft')", (ids[1],))
    db.commit()
    assert client.post(today, json=batch).status_code == 409
    current = overview()["publication"]["plan"]
    assert current["remaining"] == ids[2:]
    batch.update(items=current["remaining"], version=current["version"])
    after = client.post(today, json=batch).json["publication"]["plan"]
    assert after["items"][1]["text"] == "Своя новость" and "text" not in after["items"][2]
    assert after["items"][3]["text"] and not after["remaining"]
    c.execute("UPDATE cards SET company_location_id='elsewhere' WHERE is_latest")
    db.commit()
    assert client.post(today, json=command).status_code == 409
    assert not overview().get("publication")
    c.execute("UPDATE cards SET company_location_id='branch' WHERE is_latest")
    c.execute("UPDATE contentplans SET plan_status='archived'")
    db.commit()
    assert "plan" not in overview()["publication"]
    assert client.post(today, json=command).status_code == 409


def test_listing_plan_legacy_preview_is_read_only_and_respects_rules(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, command, overview, _ = _listing_plan(local_funnel, monkeypatch)
    c = db.cursor()
    c.execute("""UPDATE contentplanitems SET draft_text=NULL,status='planned',
        metadata_json=metadata_json-'generation_source',updated_at=clock_timestamp()""")
    db.commit()
    plan = overview(chat)["publication"]["plan"]
    assert plan["items"][0]["text"] == command["text"]
    c.execute("SELECT count(*) n FROM contentplanitems WHERE draft_text IS NOT NULL")
    assert not c.fetchone()["n"]
    c.execute("""INSERT INTO content_voice_profiles VALUES
        ('point','{"content_rules":[{"status":"active","text":"Проверить условия"}]}')""")
    db.commit()
    assert overview()["publication"]["plan"]["needs_rules_check"]
    assert client.post(today, json=dict(command, version=plan["version"])).status_code == 409
    c.execute("DELETE FROM content_voice_profiles")
    db.commit()
    assert len(client.post(today, json=dict(command, version=plan["version"])).json["publication"]["plan"]["remaining"]) == 3


def test_listing_plan_uses_branch_catalog_without_repeating_personal_data_or_prices():
    from services import first_listing_news, listing_plan_drafts

    offer = dict(branch="Мастерская", address="Лесная, 5")
    products = first_listing_news.catalog([
        dict(name="Ремонт велосипедов", description="Настройка тормозов и переключателей."),
        dict(name="Установка багажника", description="Запишите мой телефон +7 (999) 123-45-67"),
        dict(name="Замена шин", description="Стоимость по прошлому прайсу 500 ₽"),
    ])
    texts = []
    for index, name in enumerate(products):
        theme, _ = listing_plan_drafts.service_topic(name, products)
        text = listing_plan_drafts.compose(offer, products, theme, index)
        assert text.startswith(theme) and "Мастерская" in text and "Лесная, 5" in text
        texts.append(text)
    assert "Настройка тормозов" in texts[0] and "999" not in texts[1] and "500" not in texts[2]
    assert not listing_plan_drafts.compose(offer, products, "Изменённая тема", 0)


def test_listing_clock_follows_current_location_then_business(local_funnel, monkeypatch):
    _, db, _ = local_funnel
    chat, today, event, run_worker, overview = _news_input(local_funnel, monkeypatch)
    event("success")
    run_worker()
    c = db.cursor()
    c.execute("""ALTER TABLE businesses ADD COLUMN timezone text DEFAULT 'Asia/Yekaterinburg';
        UPDATE company_locations SET timezone='Asia/Kathmandu' WHERE id='branch'""")
    db.commit()
    assert overview(chat)["review_followup"]["timezone"] == "Asia/Kathmandu"
    c.execute("UPDATE company_locations SET timezone='invalid/zone' WHERE id='branch'")
    db.commit()
    assert overview(today)["review_followup"]["timezone"] == "Asia/Yekaterinburg"
    c.execute("UPDATE businesses SET timezone=NULL WHERE id='point'")
    db.commit()
    assert overview()["review_followup"]["timezone"] == "Europe/Moscow"
    c.execute("DELETE FROM company_locations WHERE id='branch'")
    db.commit()
    assert overview()["review_followup"]["timezone"] == "UTC"


def test_news_publication_requires_visible_full_text_and_rejects_older_dates():
    from services.listing_publication import _matches
    text = "Детская стрижка. Перед визитом"
    since = "2026-12-18T06:00:00+00:00"
    assert _matches([dict(title="Детская стрижка.", text="Перед визитом")], text, since)
    assert not _matches([dict(text=text, status="pending")], text, since)
    assert not _matches([dict(text=text, published_at="2026-12-18T05:35:00+00:00")], text, since)
    assert not _matches([dict(text=text, date="2026-12-10")], text, since)
    assert not _matches([dict(text=text + " в другой филиал")], text, since)


def test_existing_social_draft_does_not_arm_a_post_or_create_a_second_offer(local_funnel, monkeypatch):
    client, db, _ = local_funnel
    chat, today, event, run_worker, overview = _news_input(local_funnel, monkeypatch)
    c = db.cursor()
    c.execute("""ALTER TABLE social_posts ADD COLUMN media_json jsonb DEFAULT '[]';
        INSERT INTO social_posts(id,business_id,status,platform,platform_text)
            VALUES ('post','point','needs_review','yandex_maps','Первый визит в Оливер')""")
    event("success")
    run_worker()
    offer = overview(chat)["offer"]
    assert offer["draft_id"] == "post"
    text = "Первый визит в Оливер. Как нас найти?"
    result = client.post(today, json=dict(kind="prepare_publication", followup=True, action="request_publication",
                         confirmed=True, version=offer["version"], text=text, confirmation="arrange"))
    assert result.status_code == 200 and result.json["publication"]["text"] == text
    c.execute("SELECT platform_text,status,published_at FROM social_posts WHERE id='post'")
    assert dict(c.fetchone()) == dict(platform_text=text, status="needs_review", published_at=None)
    c.execute("""INSERT INTO contentplans(id,business_id,plan_status,period_start,period_end,period_days,input_snapshot_json)
        VALUES ('elsewhere','point','draft',CURRENT_DATE,CURRENT_DATE+13,14,'{"company_location_id":"other"}')""")
    _snapshot(db, text)
    run_worker()
    content = overview(today.replace("today", "content"))
    assert not content["offer"] and not content.get("publication")
    plan = overview(chat)["publication"]["plan"]
    assert plan["days"] == 14 and plan["id"] != "elsewhere"


def test_listing_history_reads_saved_headline_without_changing_the_plan(local_funnel, monkeypatch):
    from datetime import datetime, timezone
    from urllib.parse import parse_qs
    from services import operator_mobile_today, today_workspace

    client, db, _ = local_funnel
    chat, today, command, overview, _ = _listing_plan(local_funnel, monkeypatch)
    scope = dict(kind="business", business_ids=["point"])
    c = db.cursor()
    c.execute("ALTER TABLE contentplans ADD COLUMN created_at timestamptz DEFAULT NOW()")
    c.execute("ALTER TABLE initial_business_setups ADD COLUMN IF NOT EXISTS updated_at timestamptz")
    db.commit()
    monkeypatch.setattr(operator_mobile_today, "_table_exists", lambda _, table: table in {"contentplans", "contentplanitems"})
    plan = overview()["publication"]["plan"]
    article = plan["items"][0]
    title = "Педикюр. Как выбрать покрытие к отпуску?"
    text = title + "\n\nНовый текст владельца."
    for route, action, status in [(today, "save_draft", "Пост подготовлен"), (chat, "approve_draft", "Пост согласован")]:
        request = dict(command, action=action, text=text, version=plan["version"])
        response = client.post(route, json=request)
        assert response.status_code == 200, response.json
        plan = response.json["publication"]["plan"]
        assert plan == overview()["publication"]["plan"]
        assert plan["items"][0]["theme"] == article["theme"] != title
        history = operator_mobile_today.list_mobile_result_history(c, scope, None)
        post, = [entry for entry in history if entry["kind"] == "post_result"]
        assert post["title"] == title and post["description"] == status
        assert parse_qs(urlsplit(post["action"]["url"]).query) == dict(
            business_id=["point"], plan_id=[plan["id"]], item_id=[article["id"]])
        work = today_workspace.content_work(c, scope, datetime.now(timezone.utc))
        assert next(i for i in work if i["entity_id"] == article["id"])["title"] == title
        assert not any(item["kind"] == "post_result" for item in operator_mobile_today.list_mobile_result_history(
            c, dict(kind="business", business_ids=["foreign"]), None))


def test_listing_legacy_batch_never_repeats_an_article_with_a_new_title(local_funnel, monkeypatch):
    from psycopg2.extras import Json

    client, db, _ = local_funnel
    chat, _, command, overview, _ = _listing_plan(local_funnel, monkeypatch)
    c = db.cursor()
    plan = overview()["publication"]["plan"]
    for index, name in enumerate(("Массаж ног", "Массаж стоп"), 1):
        theme = name + ". Как подготовиться к визиту?"
        c.execute("UPDATE contentplanitems SET theme=%s WHERE id=%s", (theme, plan["items"][index]["id"]))
        c.execute("UPDATE contentplans SET generated_plan_json=jsonb_set(generated_plan_json,%s,%s)",
                  (["items", str(index), "theme"], Json(theme)))
        c.execute("UPDATE cards SET products=products || %s WHERE is_latest AND business_id='point'", (Json([dict(name=name)]),))
    db.commit()
    command.update(version=overview()["publication"]["plan"]["version"])
    approved = client.post(chat, json=command).json["publication"]["plan"]
    assert approved["remaining"] == [plan["items"][1]["id"], plan["items"][3]["id"]]
