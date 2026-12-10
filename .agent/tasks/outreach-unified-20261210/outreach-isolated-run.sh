set -u
chunks=0
for attempt in $(seq 1 600); do
 state=$(python /tmp/backfill/status.py) || exit 1
 if [ "$state" = completed ]; then exit 0; fi
 if [ "$state" = failed ]; then exit 2; fi
 python /tmp/backfill/step.py
 result=$?
 if [ "$result" -eq 4 ]; then sleep 5; continue; fi
 if [ "$result" -ne 0 ]; then exit "$result"; fi
 chunks=$((chunks+1))
 if [ "$chunks" -ge 120 ]; then exit 1; fi
 sleep 1
done
exit 1
