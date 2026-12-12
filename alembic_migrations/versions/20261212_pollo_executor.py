"""Durable Pollo operations and shared admission limits."""
from alembic import op
revision='20261212_pollo_executor'
down_revision='20261211_pollo_studio'
branch_labels=None
depends_on=None


def upgrade():
    op.execute('''ALTER TABLE pollo_platform_connection ADD COLUMN IF NOT EXISTS grant_revision INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE pollo_platform_connection ADD COLUMN IF NOT EXISTS execution_limits_json JSONB NOT NULL DEFAULT '{}';
        UPDATE pollo_platform_connection SET grant_revision=1 WHERE status='connected' AND grant_revision=0;''')
    op.execute('''CREATE TABLE IF NOT EXISTS video_pollo_steps (
        id TEXT PRIMARY KEY,video_id TEXT NOT NULL REFERENCES video_generations(id),ordinal INTEGER NOT NULL,
        kind TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',input_json JSONB NOT NULL,
        receipt_json JSONB NOT NULL DEFAULT '{}',started_at TIMESTAMPTZ,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(video_id,ordinal),CHECK(status IN ('pending','submitting','processing','ready','failed','uncertain')))''')
    op.execute('CREATE INDEX IF NOT EXISTS video_pollo_pending ON video_pollo_steps(video_id,ordinal)')


def downgrade():
    pass  # Preserve receipts and financial history.
