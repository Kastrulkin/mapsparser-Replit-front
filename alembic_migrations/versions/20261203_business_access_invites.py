"""One-time business access using a verified messenger identity."""
from alembic import op

revision = "20261203_business_access_invite"
down_revision = "20261122_cloudru_vectors"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE IF NOT EXISTS business_access_invites (
            id TEXT PRIMARY KEY,
            business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
            created_by_user_id TEXT NOT NULL REFERENCES users(id),
            token_hash TEXT NOT NULL UNIQUE,
            channel TEXT NOT NULL CHECK (channel IN ('max', 'telegram')),
            role TEXT NOT NULL CHECK (role IN ('viewer', 'manager')),
            recipient_name TEXT NOT NULL,
            expires_at TIMESTAMPTZ NOT NULL,
            redeemed_at TIMESTAMPTZ,
            redeemed_user_id TEXT REFERENCES users(id),
            revoked_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    """)


def downgrade():
    op.execute("DROP TABLE IF EXISTS business_access_invites")
