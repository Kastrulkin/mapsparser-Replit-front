set -u
cd /opt/seo-app
for waiting in $(seq 1 240); do
 job=$(docker compose exec -T operator-worker python - < /tmp/outreach-find-own-sync-job.py) || exit 1
 if [[ "$job" =~ ^[0-9a-f-]{36}$ ]]; then break; fi
 sleep 5
done
if ! [[ "$job" =~ ^[0-9a-f-]{36}$ ]]; then exit 1; fi
chunks=0
for attempt in $(seq 1 600); do
 docker compose exec -T -e OUTREACH_MAIL_JOB_ID="$job" operator-worker python - < /tmp/outreach-native-import-step.py
 result=$?
 if [ "$result" -eq 4 ]; then
  state=$(docker compose exec -T -e OUTREACH_MAIL_JOB_ID="$job" operator-worker python -c 'import sys,os;sys.path.insert(0,"/app/src");from pg_db_utils import get_db_connection;c=get_db_connection();q=c.cursor();q.execute("SELECT status FROM operator_async_jobs WHERE id=%s",(os.environ["OUTREACH_MAIL_JOB_ID"],));print(q.fetchone()["status"]);c.close()') || state=unavailable
  if [ "$state" = completed ]; then exit 0; fi
  if [ "$state" = failed ]; then exit 2; fi
  sleep 5; continue
 fi
 if [ "$result" -eq 137 ] || [ "$result" -eq 143 ]; then sleep 15; continue; fi
 if ! docker compose ps --status running --services | grep -q '^operator-worker$'; then sleep 15; continue; fi
 if [ "$result" -ne 0 ]; then exit "$result"; fi
 chunks=$((chunks+1))
 complete=$(docker compose exec -T -e OUTREACH_MAIL_JOB_ID="$job" operator-worker python -c 'import sys,os;sys.path.insert(0,"/app/src");from pg_db_utils import get_db_connection;c=get_db_connection();q=c.cursor();q.execute("SELECT status FROM operator_async_jobs WHERE id=%s",(os.environ["OUTREACH_MAIL_JOB_ID"],));print(q.fetchone()["status"]);c.close()') || exit 1
 if [ "$complete" = completed ]; then exit 0; fi
 if [ "$complete" = failed ]; then exit 2; fi
 if [ "$chunks" -ge 120 ]; then exit 1; fi
 sleep 1
done
exit 1
