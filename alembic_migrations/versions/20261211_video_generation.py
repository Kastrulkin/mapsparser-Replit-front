"""Disabled-by-default video preparation using existing credits and jobs."""
from alembic import op

revision = '20261211_video_generation'
down_revision = '20261211_map_hint_preferences'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('''CREATE TABLE IF NOT EXISTS video_generation_settings (
        id TEXT PRIMARY KEY CHECK(id='vaideo'), config JSONB NOT NULL DEFAULT '{}',
        api_key_encrypted TEXT NOT NULL DEFAULT '', webhook_secret_encrypted TEXT NOT NULL DEFAULT '',
        version INTEGER NOT NULL DEFAULT 1, updated_by TEXT REFERENCES users(id),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )''')
    op.execute('''CREATE TABLE IF NOT EXISTS video_generations (
        id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id),
        user_id TEXT NOT NULL REFERENCES users(id), payer_id TEXT NOT NULL REFERENCES users(id),
        scenario TEXT NOT NULL, source_json JSONB NOT NULL, snapshot_json JSONB NOT NULL,
        payload_json JSONB NOT NULL, payload_hash TEXT NOT NULL, price_json JSONB NOT NULL,
        settings_version INTEGER NOT NULL, expires_at TIMESTAMPTZ NOT NULL,
        status TEXT NOT NULL DEFAULT 'draft', billing_status TEXT NOT NULL DEFAULT 'none',
        review_status TEXT NOT NULL DEFAULT 'not_ready', reservation_id TEXT,
        provider_id TEXT UNIQUE, provider_json JSONB NOT NULL DEFAULT '{}',
        confirmed_at TIMESTAMPTZ, submitted_at TIMESTAMPTZ, reviewed_at TIMESTAMPTZ,
        reviewed_by TEXT REFERENCES users(id), review_context_hash TEXT, job_id TEXT, error_code TEXT,
        storage_json JSONB NOT NULL DEFAULT '{}', attempt_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CHECK(status IN ('draft','queued','submitting','processing','saving','ready','retry_wait','reconciling','failed')),
        CHECK(billing_status IN ('none','reserved','charged','released')),
        CHECK(review_status IN ('not_ready','needs_review','approved','rejected'))
    )''')
    op.execute('CREATE INDEX IF NOT EXISTS video_generation_business ON video_generations(business_id,created_at DESC)')
    op.execute('''CREATE TABLE IF NOT EXISTS content_generated_video_usage (
        id TEXT PRIMARY KEY, business_id TEXT NOT NULL REFERENCES businesses(id),
        item_id TEXT NOT NULL REFERENCES contentplanitems(id), video_id TEXT NOT NULL REFERENCES video_generations(id),
        selected_by TEXT NOT NULL REFERENCES users(id), active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )''')
    op.execute('CREATE UNIQUE INDEX IF NOT EXISTS content_generated_video_active ON content_generated_video_usage(item_id) WHERE active')
    op.execute('''CREATE TABLE IF NOT EXISTS video_generation_events (
        id TEXT PRIMARY KEY, video_id TEXT REFERENCES video_generations(id), actor_id TEXT REFERENCES users(id),
        event_type TEXT NOT NULL, data_json JSONB NOT NULL DEFAULT '{}',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )''')


def downgrade():
    # Disable admission; preserve paid-order, review and financial evidence.
    pass
