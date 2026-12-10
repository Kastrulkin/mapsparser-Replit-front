set -u
cd /opt/seo-app
for attempt in $(seq 1 10); do
  docker compose exec -T operator-worker python - < /tmp/outreach-complete-all-connections-v4.py
  result=$?
  if [ "$result" -eq 0 ]; then exit 0; fi
  if ! docker compose ps --status running --services | rg -q '^operator-worker$'; then sleep 15; continue; fi
  if [ "$result" -eq 137 ] || [ "$result" -eq 143 ]; then sleep 15; continue; fi
  exit "$result"
done
exit 1
