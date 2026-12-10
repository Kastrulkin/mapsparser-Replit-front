"""Allow platform task bindings without borrowing a client tenant."""
from alembic import op

revision = '20261210_outreach_task_scope'
down_revision = '20261210_mail_incremental'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('ALTER TABLE outreach_external_task_bindings ALTER COLUMN business_id DROP NOT NULL')


def downgrade():
    # Platform rows cannot be safely assigned to an arbitrary business.
    op.execute("""DO $$ BEGIN
        IF NOT EXISTS(SELECT 1 FROM outreach_external_task_bindings WHERE business_id IS NULL) THEN
            ALTER TABLE outreach_external_task_bindings ALTER COLUMN business_id SET NOT NULL;
        ELSE
            RAISE EXCEPTION 'Platform task bindings must be reconciled before downgrade';
        END IF;
    END $$""")
