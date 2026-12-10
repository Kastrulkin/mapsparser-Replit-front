#!/usr/bin/env bash
# Manual code rollback only: retain additive tables, history and migration source.
set -euo pipefail
cd /opt/seo-app
release=/opt/seo-app/backups/outreach-unified-20261210
test -s "$release/before-source.tar.gz"
# Refuse to overwrite later patches or another chat's deployed source.
python3 - <<'PYCODE'
import json,hashlib
from pathlib import Path
root=Path('/opt/seo-app');items=json.loads((root/'backups/outreach-unified-20261210/package/release-manifest.json').read_text())
for item in items:
 path=root/item['path']
 if not path.exists() or hashlib.sha256(path.read_bytes()).hexdigest()!=item['after']:
  raise SystemExit('Rollback requires a scoped reverse patch; a later release changed '+item['path'])
PYCODE
tar -xzf "$release/before-source.tar.gz" -C /opt/seo-app
cp "$release/frontend-before-index.html" frontend/dist/index.html
docker compose exec -T app sh -lc 'cp /app/frontend/dist/index.html /app/dist/index.html'
docker compose restart app worker operator-worker outreach-worker
docker compose ps
