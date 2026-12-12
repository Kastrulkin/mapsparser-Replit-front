"""Business-scoped OAuth tokens and one-use PKCE states for read-only Pollo."""
from alembic import op

revision = '20261211_pollo_mcp'
down_revision = '20261211_video_speechkit'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('''CREATE TABLE IF NOT EXISTS business_pollo_connections (
        business_id TEXT PRIMARY KEY REFERENCES businesses(id),
        connected_by TEXT NOT NULL REFERENCES users(id),
        status TEXT NOT NULL CHECK(status IN ('connected','disconnected','needs_reconnect')),
        credentials_encrypted TEXT,version INTEGER NOT NULL DEFAULT 1,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )''')
    op.execute('''CREATE TABLE IF NOT EXISTS business_pollo_oauth_states (
        state_hash TEXT PRIMARY KEY,business_id TEXT NOT NULL REFERENCES businesses(id),
        user_id TEXT NOT NULL REFERENCES users(id),binding_hash TEXT NOT NULL,
        pkce_encrypted TEXT,connection_version INTEGER NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,used_at TIMESTAMPTZ
    )''')
    op.execute('CREATE INDEX IF NOT EXISTS business_pollo_oauth_expiry ON business_pollo_oauth_states(expires_at)')


def downgrade():
    # Disable admission; do not discard OAuth history/credentials implicitly.
    pass
