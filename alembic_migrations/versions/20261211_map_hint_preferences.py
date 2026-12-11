"""Personal visibility preferences for the map-work pilot."""

from alembic import op

revision = "20261211_map_hint_preferences"
down_revision = "20261210_salla_app"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS map_hint_preferences JSONB NOT NULL DEFAULT '{}'::jsonb")


def downgrade():
    op.execute("ALTER TABLE users DROP COLUMN IF EXISTS map_hint_preferences")
