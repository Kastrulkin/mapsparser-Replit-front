import os
from types import SimpleNamespace
from urllib.parse import urlsplit

import psycopg2
import pytest
from psycopg2.extras import RealDictCursor
from flask import Flask

from api import operator_api
from services import business_permissions, funnel_hints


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
                    from_status TEXT,to_status TEXT,actor_id TEXT,idempotency_key TEXT,UNIQUE(action_id,idempotency_key));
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
        monkeypatch.setattr(operator_api, "DatabaseManager", lambda: SimpleNamespace(conn=db, close=lambda: None))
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
