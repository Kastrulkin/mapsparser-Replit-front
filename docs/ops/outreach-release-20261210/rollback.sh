#!/usr/bin/env bash
# Manual code rollback only: retain additive tables, history and migration source.
set -euo pipefail
cd /opt/seo-app
release=/opt/seo-app/backups/outreach-unified-20261210
test -s "$release/before-source.tar.gz"
tar -xzf "$release/before-source.tar.gz" -C /opt/seo-app
cp "$release/frontend-before-index.html" frontend/dist/index.html
docker compose exec -T app sh -lc 'cp /app/frontend/dist/index.html /app/dist/index.html'
docker compose restart app worker operator-worker outreach-worker
docker compose ps
