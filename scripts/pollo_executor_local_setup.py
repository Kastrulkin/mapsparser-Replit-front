"""Local-only schema/fixtures for execution tests. Does not load production configuration."""
import importlib.util
import json
import os
from pathlib import Path
from types import SimpleNamespace


def setup(config):
    import psycopg2
    from psycopg2.extras import RealDictCursor
    import pollo_studio_local
    root=pollo_studio_local.ROOT
    conn=psycopg2.connect(pollo_studio_local.DATABASE,cursor_factory=RealDictCursor);c=conn.cursor()
    # Extend only the dedicated harness' minimal stand-in tables to the existing
    # queue/credit contracts; application migrations remain Alembic-owned.
    c.execute('''ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS subscription_tier TEXT DEFAULT 'elite';
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS subscription_status TEXT DEFAULT 'active';
        ALTER TABLE businesses ADD COLUMN IF NOT EXISTS subscription_ends_at TIMESTAMP;
        CREATE TABLE IF NOT EXISTS operatoractions(id TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS credit_ledger(id TEXT PRIMARY KEY,user_id TEXT,subscription_id TEXT,delta INTEGER,
            reason TEXT,period_start TIMESTAMP,period_end TIMESTAMP,external_id TEXT,created_at TIMESTAMP);
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS action_key TEXT;
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS estimated_credits INTEGER DEFAULT 0;
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS credit_ledger_id TEXT;
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS metadata JSONB;
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW();
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();
        ALTER TABLE operatorcreditreservations ADD COLUMN IF NOT EXISTS finalized_at TIMESTAMP;
        CREATE UNIQUE INDEX IF NOT EXISTS local_credit_reservation_idempotency ON operatorcreditreservations(business_id,action_key,idempotency_key);''')
    for file in ['20260727_add_operator_async_jobs.py','20261212_pollo_executor.py']:
        spec=importlib.util.spec_from_file_location('local_executor_schema',root/'alembic_migrations/versions'/file)
        module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);module.op=SimpleNamespace(execute=c.execute);module.upgrade()
    c.execute('ALTER TABLE operator_async_jobs ADD COLUMN IF NOT EXISTS lease_token TEXT')
    # Add explicit offline models alongside the real catalog; never mislabel a
    # fixture estimate/output as a response from the actual Pollo account.
    c.execute("SELECT catalog_json FROM pollo_platform_connection WHERE id='shared'");catalog=c.fetchone()['catalog_json']
    fixtures=[{'brand':'local-fixture','model':'fixture-video','type':'text2video'},
              {'brand':'local-fixture','model':'fixture-photo','type':'image2video'},
              {'brand':'local-fixture','model':'fixture-voice','type':'text2speech'}]
    catalog['models']=[v for v in catalog.get('models',[]) if v['brand']!='local-fixture']+fixtures
    catalog['voices']=[{'voiceId':'fixture-ru','voiceName':'Локальный тестовый голос · не Pollo'}]
    c.execute("UPDATE pollo_platform_connection SET catalog_json=%s::jsonb,execution_limits_json=CASE WHEN execution_limits_json='{}' THEN %s::jsonb ELSE execution_limits_json END WHERE id='shared'",(json.dumps(catalog),json.dumps({'enabled':True,'monthly_provider_credits':1000,'parallel_limit':2,'version':1})))
    conn.commit();conn.close()
    os.environ['POLLO_EXECUTION_ENABLED']='true';os.environ['POLLO_PAID_REQUESTS_ENABLED']='false'
    import pollo_execution_fixture
    pollo_execution_fixture.install()
