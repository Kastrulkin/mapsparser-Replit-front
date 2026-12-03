"""One-time business access lifecycle in an isolated local PostgreSQL database."""
import importlib
import os
from urllib.parse import parse_qs, urlsplit

import psycopg2
from psycopg2.extras import RealDictCursor
import pytest

from services.business_access_invites import issue, redeem, revoke
from services.max_webapp_auth import load_localos_user_for_max
from services.telegram_webapp_auth import load_localos_user_for_telegram


@pytest.fixture()
def db(monkeypatch):
    dsn = os.getenv("BUSINESS_ACCESS_INVITE_TEST_DSN")
    if not dsn:
        pytest.skip("Requires the isolated invitational test cluster.")
    if not dsn.startswith("postgresql://invite_test@127.0.0.1:55683/"):
        pytest.fail("Only the isolated local test cluster may be used.")
    monkeypatch.setenv("MAX_ENABLED", "true")
    monkeypatch.setenv("MAX_BOT_USERNAME", "FixtureBot")
    monkeypatch.setenv("TELEGRAM_BOT_USERNAME", "FixtureBot")
    with psycopg2.connect(dsn, cursor_factory=RealDictCursor) as connection:
        with connection.cursor() as cursor:
            cursor.execute("""
                CREATE TEMP TABLE users (
                    id text PRIMARY KEY, name text, email text UNIQUE, telegram_id text UNIQUE,
                    is_active boolean NOT NULL DEFAULT true, is_superadmin boolean NOT NULL DEFAULT false,
                    is_verified boolean NOT NULL DEFAULT false, password_hash text, verification_token text,
                    created_at timestamptz, updated_at timestamptz, personal_data_consent_at timestamptz,
                    personal_data_consent_version text, privacy_accepted_at timestamptz, terms_accepted_at timestamptz
                );
                CREATE TEMP TABLE businesses (
                    id text PRIMARY KEY, name text, owner_id text NOT NULL, is_active boolean, network_id text
                );
                CREATE TEMP TABLE business_members (
                    id text PRIMARY KEY, business_id text NOT NULL, user_id text NOT NULL, role text,
                    status text, created_by_user_id text, updated_at timestamptz, UNIQUE(business_id,user_id)
                );
                CREATE TEMP TABLE networks(id text,name text,owner_id text,is_active boolean);
                CREATE TEMP TABLE network_members(network_id text,user_id text,role text,status text);
                CREATE TEMP TABLE max_identities (
                    max_id text PRIMARY KEY, user_id text UNIQUE, revoked_at timestamptz,
                    linked_at timestamptz DEFAULT NOW()
                );
                CREATE TEMP TABLE business_change_receipts (
                    action_id text PRIMARY KEY, actor_user_id text, anchor_business_id text,
                    payload_hash text, result_json jsonb
                );
                INSERT INTO users (id,name,is_superadmin) VALUES ('admin','Operator',true),('outsider','Other',false);
                INSERT INTO businesses VALUES ('garage','Test garage','admin',true,NULL), ('other','Other business','admin',true,NULL);
            """)
        from alembic import op
        migration = importlib.import_module("alembic_migrations.versions.20261203_business_access_invites")
        with connection.cursor() as cursor:
            def create_temp(sql):
                # The production migration is executed in a separate schema and is rolled back by this test fixture.
                cursor.execute(sql.replace('CREATE TABLE', 'CREATE TEMP TABLE').replace(' ON DELETE CASCADE', ''))
            monkeypatch.setattr(op, "execute", create_temp)
            migration.upgrade()
        yield connection


@pytest.mark.parametrize("channel,parameter,read_user", [
    ("max", "startapp", load_localos_user_for_max),
    ("telegram", "start", load_localos_user_for_telegram),
])
def test_one_account_and_one_business_per_invitation(db, channel, parameter, read_user):
    with db.cursor() as cursor:
        result = issue(cursor, business_id="garage", actor_id="admin", data={"channel": channel, "name": "Client", "role": "viewer"})
        token = parse_qs(urlsplit(result["url"]).query)[parameter][0]
        with pytest.raises(ValueError):
            redeem(cursor, channel="telegram" if channel == "max" else "max", start=token, external_id="701")
        claim = redeem(cursor, channel=channel, start=token, external_id="701")
        assert claim["business_id"] == "garage"
        assert read_user(cursor, "701")["id"] == claim["user_id"]
        repeated = redeem(cursor, channel=channel, start=token, external_id="701")
        assert repeated == claim
        with pytest.raises(ValueError):
            redeem(cursor, channel=channel, start=token, external_id="702")
        cursor.execute("SELECT business_id,role,status FROM business_members WHERE user_id=%s", (claim["user_id"],))
        assert cursor.fetchall() == [{"business_id": "garage", "role": "viewer", "status": "active"}]
        cursor.execute("SELECT email,personal_data_consent_at FROM users WHERE id=%s", (claim["user_id"],))
        assert cursor.fetchone()["personal_data_consent_at"] is not None
        cursor.execute("UPDATE business_members SET status='revoked' WHERE user_id=%s", (claim["user_id"],))
        with pytest.raises(ValueError):
            redeem(cursor, channel=channel, start=token, external_id="701")


def test_only_authorized_issuer_and_unused_link_can_be_revoked(db):
    with db.cursor() as cursor:
        fields = {"channel": "max", "name": "Client", "role": "manager"}
        with pytest.raises(PermissionError):
            issue(cursor, business_id="garage", actor_id="outsider", data=fields)
        invitation = issue(cursor, business_id="garage", actor_id="admin", data=fields)
        token = parse_qs(urlsplit(invitation["url"]).query)["startapp"][0]
        assert not revoke(cursor, business_id="other", actor_id="admin", invite_id=invitation["id"])
        assert revoke(cursor, business_id="garage", actor_id="admin", invite_id=invitation["id"])
        with pytest.raises(ValueError):
            redeem(cursor, channel="max", start=token, external_id="701")


def test_email_prepares_a_password_link_without_sending(db):
    with db.cursor() as cursor:
        result = issue(cursor, business_id="garage", actor_id="admin", data={
            "channel":"email", "name":"Client", "role":"viewer", "email":"client@example.test",
        })
        fragment = parse_qs(urlsplit(result["url"]).fragment)
        assert fragment["email"] == ["client@example.test"]
        cursor.execute("SELECT id,verification_token FROM users WHERE email='client@example.test'")
        account = cursor.fetchone()
        assert fragment["token"] == [account["verification_token"]]
        cursor.execute("SELECT role,status FROM business_members WHERE business_id='garage' AND user_id=%s", (account["id"],))
        assert cursor.fetchone() == {"role":"viewer", "status":"active"}
