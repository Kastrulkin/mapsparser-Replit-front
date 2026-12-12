"""Shared Pollo service, isolated video drafts and per-business limits."""
from alembic import op

revision = '20261211_pollo_studio'
down_revision = '20261211_pollo_mcp'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('''CREATE TABLE IF NOT EXISTS pollo_platform_connection (
        id TEXT PRIMARY KEY CHECK(id='shared'),status TEXT NOT NULL DEFAULT 'disconnected',
        connected_by TEXT REFERENCES users(id),credentials_encrypted TEXT,
        version INTEGER NOT NULL DEFAULT 0,catalog_json JSONB NOT NULL DEFAULT '{}',
        pricing_json JSONB NOT NULL DEFAULT '{}',pricing_version INTEGER NOT NULL DEFAULT 0,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())''')
    op.execute("INSERT INTO pollo_platform_connection(id) VALUES ('shared') ON CONFLICT DO NOTHING")
    op.execute('''CREATE TABLE IF NOT EXISTS pollo_platform_oauth_states (
        state_hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),
        binding_hash TEXT NOT NULL,pkce_encrypted TEXT,connection_version INTEGER NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,used_at TIMESTAMPTZ)''')
    op.execute('''CREATE TABLE IF NOT EXISTS video_client_limits (
        business_id TEXT PRIMARY KEY REFERENCES businesses(id),enabled BOOLEAN NOT NULL DEFAULT FALSE,
        monthly_credits INTEGER NOT NULL DEFAULT 0 CHECK(monthly_credits>=0),
        parallel_limit INTEGER NOT NULL DEFAULT 1 CHECK(parallel_limit BETWEEN 1 AND 10),
        draft_limit INTEGER NOT NULL DEFAULT 50 CHECK(draft_limit BETWEEN 1 AND 500),
        version INTEGER NOT NULL DEFAULT 1,updated_by TEXT REFERENCES users(id),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())''')
    op.execute("CREATE INDEX IF NOT EXISTS video_pollo_projects ON video_generations(business_id,updated_at DESC) WHERE payload_json->>'pipeline'='pollo-studio-v1'")


def downgrade():
    # Preserve credentials, drafts and quota history. Disable feature admission.
    pass
