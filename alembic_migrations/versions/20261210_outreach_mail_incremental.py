"""Incremental Gmail verification and scoped OAuth return."""
from alembic import op

revision = '20261210_mail_incremental'
down_revision = '20261210_outreach_mail_history'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE outreach_mail_threads ADD COLUMN IF NOT EXISTS last_checked_at TIMESTAMPTZ')
    op.execute('ALTER TABLE outreach_mail_threads ADD COLUMN IF NOT EXISTS checked_version INTEGER')
    op.execute('ALTER TABLE outreach_mail_oauth_states ADD COLUMN IF NOT EXISTS return_scope_type TEXT')
    op.execute('ALTER TABLE outreach_mail_oauth_states ADD COLUMN IF NOT EXISTS return_business_id TEXT')


def downgrade():
    op.execute('ALTER TABLE outreach_mail_oauth_states DROP COLUMN IF EXISTS return_business_id')
    op.execute('ALTER TABLE outreach_mail_oauth_states DROP COLUMN IF EXISTS return_scope_type')
    op.execute('ALTER TABLE outreach_mail_threads DROP COLUMN IF EXISTS checked_version')
    op.execute('ALTER TABLE outreach_mail_threads DROP COLUMN IF EXISTS last_checked_at')
