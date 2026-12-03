"""Verify the observer journal against an isolated PostgreSQL schema."""

import importlib.util
from pathlib import Path

import pytest
from flask import Flask

from services.business_activity import RIDERRA_BUSINESS_ID, list_activity
from tests.test_operator_voice_pg import pg


@pytest.fixture
def activity_db(pg):
    conn, cursor = pg
    for name in (
        '20260523_add_agent_blueprint_layer.py',
        '20260430_add_content_plans.py',
        '20260619_add_social_posts.py',
        '20260914_riderra_systematic_outreach.py',
    ):
        path = Path(__file__).parents[1] / 'alembic_migrations' / 'versions' / name
        spec = importlib.util.spec_from_file_location('activity_migration', path)
        migration = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(migration)
        migration.upgrade()

    cursor.execute("""
        ALTER TABLE businesses ADD COLUMN owner_id TEXT, ADD COLUMN network_id TEXT,
            ADD COLUMN is_active BOOLEAN DEFAULT TRUE;
        UPDATE businesses SET owner_id='u';
        INSERT INTO businesses (id, owner_id) VALUES ('foreign', 'u');
        CREATE TABLE networks(id TEXT PRIMARY KEY, owner_id TEXT);
        CREATE TABLE business_members(business_id TEXT, user_id TEXT, role TEXT, status TEXT);
        CREATE TABLE network_members(network_id TEXT, user_id TEXT, role TEXT, status TEXT);
        INSERT INTO business_members VALUES ('b', 'observer', 'viewer', 'active');
        CREATE TABLE agent_action_ledger(
            id TEXT, business_id TEXT, action_type TEXT, input_summary TEXT,
            output_summary TEXT, status TEXT, reason_code TEXT, metadata_json JSONB,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE TABLE outreach_campaigns(
            id UUID PRIMARY KEY, business_id TEXT, scope_type TEXT, status TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(), updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE TABLE outreach_campaign_touches(id UUID PRIMARY KEY, campaign_id UUID);
        CREATE TABLE outreachsendqueue(
            campaign_touch_id UUID, delivery_status TEXT, provider_message_id TEXT, error_text TEXT
        );
        CREATE TABLE outreach_inbound_events(campaign_id UUID, is_human BOOLEAN, classification TEXT);
        INSERT INTO agent_action_ledger (id,business_id,action_type,input_summary,output_summary,status)
            VALUES ('request','b','operator_request_received','PRIVATE COMMAND','PRIVATE RESPONSE','completed'),
                   ('foreign-request','foreign','operator_request_received','OTHER BUSINESS','','completed');
        INSERT INTO outreach_campaigns (id,business_id,scope_type,status)
            VALUES ('00000000-0000-0000-0000-000000000001','b','business','active'),
                   ('00000000-0000-0000-0000-000000000002','foreign','business','active');
        INSERT INTO outreach_campaign_touches VALUES
            ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001');
        INSERT INTO outreachsendqueue VALUES
            ('10000000-0000-0000-0000-000000000001','queued',NULL,NULL),
            ('10000000-0000-0000-0000-000000000001','sent','provider-receipt',NULL),
            ('10000000-0000-0000-0000-000000000001','sent',NULL,NULL),
            ('10000000-0000-0000-0000-000000000001','failed',NULL,'PRIVATE ERROR');
        INSERT INTO outreach_inbound_events VALUES
            ('00000000-0000-0000-0000-000000000001',TRUE,'interested'),
            ('00000000-0000-0000-0000-000000000001',FALSE,'interested');
        INSERT INTO riderra_outreach_runs (id,local_date,status,fingerprint,queued_count)
            VALUES ('20000000-0000-0000-0000-000000000001',current_date,'ready','fixture',2);
    """)
    conn.commit()
    return conn, cursor


def test_observer_reads_only_their_business_and_receipt_counts(activity_db, monkeypatch):
    from api import operator_api
    from core.auth_helpers import verify_business_access

    conn, cursor = activity_db
    actor = {'user_id': 'observer'}

    class TestDatabase:
        def __init__(self):
            self.conn = conn

        def rollback_and_close(self):
            conn.rollback()

    monkeypatch.setattr(operator_api, 'DatabaseManager', TestDatabase)
    monkeypatch.setattr(operator_api, 'require_auth_from_request', lambda: actor)
    app = Flask(__name__)
    app.register_blueprint(operator_api.operator_bp)
    client = app.test_client()

    assert client.get('/api/operator/activity?business_id=foreign').status_code == 403
    response = client.get('/api/operator/activity?business_id=b')
    assert response.status_code == 200
    payload = response.get_json()
    assert payload['can_operate'] is False
    assert {item['kind'] for item in payload['items']} == {'command', 'campaign'}
    campaign = next(item for item in payload['items'] if item['kind'] == 'campaign')
    assert campaign['counts'] == {'queued': 1, 'confirmed_sent': 1, 'uncertain': 1, 'failed': 1, 'replies': 1, 'interested': 1}
    assert 'PRIVATE' not in response.get_data(as_text=True)
    assert 'provider-receipt' not in response.get_data(as_text=True)
    assert 'foreign-request' not in response.get_data(as_text=True)
    assert client.post('/api/operator/activity?business_id=b').status_code == 405
    with app.test_request_context('/api/partnership/continuations', method='POST'):
        assert verify_business_access(cursor, 'b', actor)[0] is False
    conn.rollback()


def test_systematic_outreach_is_only_read_in_riderra_scope(activity_db):
    _, cursor = activity_db
    assert [item['kind'] for item in list_activity(cursor, 'b', 'outreach', 0)['items']] == ['campaign']
    riderra = list_activity(cursor, RIDERRA_BUSINESS_ID, 'outreach', 0)['items']
    assert [item['kind'] for item in riderra] == ['systematic_run']
    assert riderra[0]['counts']['queued'] == 2
