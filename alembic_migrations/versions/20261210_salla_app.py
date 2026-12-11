"""Salla installation bindings and versioned source snapshots; no customer imports."""
from alembic import op

revision = '20261210_salla_app'
down_revision = '20261210_mail_incremental'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('''CREATE TABLE IF NOT EXISTS salla_installations (
        merchant_id TEXT PRIMARY KEY,
        business_id TEXT UNIQUE REFERENCES businesses(id),
        principal_id TEXT REFERENCES users(id),
        installer_id TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active','uninstalled')),
        credentials_encrypted TEXT,
        credential_version INTEGER NOT NULL DEFAULT 0,
        lifecycle_at TIMESTAMPTZ,
        snapshot JSONB NOT NULL DEFAULT '{}',
        snapshot_version TEXT,
        synced_at TIMESTAMPTZ,
        language TEXT NOT NULL DEFAULT 'ar' CHECK(language IN ('ar','en')),
        plan_id TEXT REFERENCES contentplans(id),
        last_error TEXT,
        google_nonce_hash TEXT,
        google_nonce_expires_at TIMESTAMPTZ,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )''')
    op.execute('ALTER TABLE salla_installations ADD COLUMN IF NOT EXISTS google_nonce_hash TEXT')
    op.execute('ALTER TABLE salla_installations ADD COLUMN IF NOT EXISTS google_nonce_expires_at TIMESTAMPTZ')
    op.execute('''CREATE TABLE IF NOT EXISTS salla_webhook_receipts (
        digest TEXT PRIMARY KEY,
        merchant_id TEXT NOT NULL REFERENCES salla_installations(merchant_id),
        event TEXT NOT NULL,
        received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )''')


def downgrade():
    op.execute('DROP TABLE IF EXISTS salla_webhook_receipts')
    op.execute('DROP TABLE IF EXISTS salla_installations')
