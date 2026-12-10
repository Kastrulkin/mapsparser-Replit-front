set -euo pipefail
cd /opt/seo-app
release=/opt/seo-app/backups/outreach-unified-20261210
test -f "$release/preflight.ok"
tar -xzf /tmp/outreach-release-20261210.tar.gz -C "$release/package"
python3 - <<'PY'
import json,hashlib,tarfile
from pathlib import Path
root=Path('/opt/seo-app');release=root/'backups/outreach-unified-20261210';items=json.loads((release/'package/release-manifest.json').read_text())
for item in items:
 p=root/item['path'];actual=hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None
 assert actual==item['before'],'Concurrent source change: '+item['path']
with tarfile.open(release/'before-source.tar.gz','w:gz') as tar:
 for item in items:
  if (root/item['path']).exists():tar.add(root/item['path'],arcname=item['path'])
print('Release source guarded and archived')
PY
docker compose exec -T app python - <<'PYCODE'
import sys
sys.path.insert(0,'/app/src')
from pg_db_utils import get_db_connection
from alembic.config import Config
from alembic.script import ScriptDirectory
conn=get_db_connection();cur=conn.cursor();cur.execute('SELECT version_num FROM alembic_version')
assert [row['version_num'] for row in cur.fetchall()]==['20261203_business_access_invite'],'Database revision changed'
config=Config();config.set_main_option('script_location','/app/alembic_migrations')
assert ScriptDirectory.from_config(config).get_heads()==['20261203_business_access_invite'],'Migration source changed'
conn.close();print('Exact migration parent verified')
PYCODE
cp frontend/dist/index.html "$release/frontend-before-index.html"
sha256sum frontend/dist/public-seo-index.html frontend/dist/public-page-fallbacks.json frontend/public-dist/public-audit/index.html > "$release/public-before.sha256"
cp "$release/package/alembic_migrations/versions/20261210_outreach_mail_history.py" alembic_migrations/versions/
docker compose exec -T app sh -lc 'cd /app && PYTHONPATH=/app/src FLASK_APP=src.main:app flask db upgrade 20261210_outreach_mail_history'
python3 - <<'PY'
import json,shutil,hashlib
from pathlib import Path
root=Path('/opt/seo-app');stage=root/'backups/outreach-unified-20261210/package'
for item in json.loads((stage/'release-manifest.json').read_text()):
 src=stage/item['path'];assert hashlib.sha256(src.read_bytes()).hexdigest()==item['after']
 dst=root/item['path'];dst.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dst)
print('Applied exact release manifest')
PY
# All current application services mount canonical src; no broad rsync or PII changes.
docker compose restart app worker operator-worker outreach-worker
docker compose ps
printf '%s\n' 'backend applied' > "$release/backend.ok"
