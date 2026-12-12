"""Durable per-caption SpeechKit receipts; existing order/credit/job boundaries."""
from alembic import op

revision = '20261211_video_speechkit'
down_revision = '20261211_video_generation'
branch_labels = None
depends_on = None


def upgrade():
    op.execute('''CREATE TABLE IF NOT EXISTS video_speech_chunks (
        id TEXT PRIMARY KEY, video_id TEXT NOT NULL REFERENCES video_generations(id),
        chunk_index INTEGER NOT NULL, scene_index INTEGER NOT NULL, text TEXT NOT NULL,
        input_hash TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending',
        audio_json JSONB NOT NULL DEFAULT '{}',started_at TIMESTAMPTZ,completed_at TIMESTAMPTZ,
        CHECK(status IN ('pending','submitting','ready')), UNIQUE(video_id,chunk_index)
    )''')


def downgrade():
    # Keep receipts for previously paid TTS; disable new admission instead.
    pass
