"""Scoped Gmail history; no new leads, delivery queue or approval system."""
from alembic import op

revision = '20261210_outreach_mail_history'
down_revision = '20261203_business_access_invite'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('''CREATE TABLE IF NOT EXISTS outreach_mail_connections (
        sender_account_id UUID PRIMARY KEY REFERENCES outreach_sender_accounts(id),
        mailbox_key TEXT UNIQUE, token_encrypted TEXT, read_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        auto_sync_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        version INTEGER NOT NULL DEFAULT 1, checkpoint_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        last_attempt_at TIMESTAMPTZ, last_success_at TIMESTAMPTZ, completed_version INTEGER,
        error_code TEXT, result_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )''')
    op.execute('''CREATE TABLE IF NOT EXISTS outreach_mail_oauth_states (
        state_hash TEXT PRIMARY KEY, sender_account_id UUID NOT NULL REFERENCES outreach_sender_accounts(id),
        user_id TEXT NOT NULL REFERENCES users(id), expires_at TIMESTAMPTZ NOT NULL, used_at TIMESTAMPTZ
    )''')
    op.execute('''CREATE TABLE IF NOT EXISTS outreach_mail_routes (
        id UUID PRIMARY KEY, sender_account_id UUID NOT NULL REFERENCES outreach_mail_connections(sender_account_id),
        label_id TEXT NOT NULL, label_name TEXT NOT NULL, scope_type TEXT NOT NULL CHECK(scope_type IN ('business','platform')),
        business_id TEXT REFERENCES businesses(id), active BOOLEAN NOT NULL DEFAULT TRUE,
        import_enabled BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(sender_account_id,label_id), CHECK((scope_type='business' AND business_id IS NOT NULL) OR (scope_type='platform' AND business_id IS NULL))
    )''')
    op.execute('''CREATE TABLE IF NOT EXISTS outreach_mail_threads (
        id UUID PRIMARY KEY, sender_account_id UUID NOT NULL REFERENCES outreach_mail_connections(sender_account_id),
        provider_thread_id TEXT NOT NULL, scope_type TEXT CHECK(scope_type IN ('business','platform')),
        business_id TEXT REFERENCES businesses(id), lead_id TEXT REFERENCES prospectingleads(id),
        workstream_id UUID REFERENCES lead_workstreams(id), status TEXT NOT NULL DEFAULT 'unlinked'
            CHECK(status IN ('unlinked','active','conflict','paused')),
        subject TEXT, labels_json JSONB NOT NULL DEFAULT '[]'::jsonb, conflict_reason TEXT,
        manual_scope BOOLEAN NOT NULL DEFAULT FALSE, history_complete BOOLEAN NOT NULL DEFAULT FALSE,
        last_inbound_at TIMESTAMPTZ, last_inbound_classification TEXT, last_outbound_at TIMESTAMPTZ, last_message_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(sender_account_id,provider_thread_id)
    )''')
    op.execute('''CREATE TABLE IF NOT EXISTS outreach_mail_messages (
        id UUID PRIMARY KEY, thread_id UUID NOT NULL REFERENCES outreach_mail_threads(id),
        sender_account_id UUID NOT NULL REFERENCES outreach_mail_connections(sender_account_id),
        provider_message_id TEXT NOT NULL, rfc_message_id TEXT, direction TEXT NOT NULL CHECK(direction IN ('inbound','outbound')),
        occurred_at TIMESTAMPTZ NOT NULL, from_email TEXT NOT NULL, to_emails JSONB NOT NULL DEFAULT '[]'::jsonb,
        subject TEXT, body_text TEXT NOT NULL, classification TEXT, is_human BOOLEAN NOT NULL DEFAULT FALSE,
        has_attachments BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE(sender_account_id,provider_message_id)
    )''')
    op.execute('CREATE INDEX IF NOT EXISTS idx_outreach_mail_scope ON outreach_mail_threads(scope_type,business_id,last_message_at DESC)')
    op.execute('CREATE INDEX IF NOT EXISTS idx_outreach_mail_workstream ON outreach_mail_threads(workstream_id)')
    op.execute('CREATE INDEX IF NOT EXISTS idx_outreach_mail_message_time ON outreach_mail_messages(thread_id,occurred_at,provider_message_id)')


def downgrade():
    for name in ['outreach_mail_messages','outreach_mail_threads','outreach_mail_routes','outreach_mail_oauth_states','outreach_mail_connections']:
        op.execute('DROP TABLE IF EXISTS '+name)
