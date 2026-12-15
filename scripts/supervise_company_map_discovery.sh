#!/usr/bin/env bash
cd /opt/seo-app || exit 1
set -euo pipefail
umask 077
batch=${1:?batch name}
[[ "$batch" =~ ^maps-native-[a-z0-9-]+$ ]] || exit 2
dir="debug_data/$batch"
exec 9>"$dir/supervisor.lock"
flock -n 9 || exit 3
last=-1
while [[ ! -e "$dir/PAUSE" ]]; do
    live=0
    for lane in run websites; do
        if tmux has-session -t "=mapsnative$lane" 2>/dev/null; then live=1; fi
    done
    count=$(find "$dir" -maxdepth 1 -name '[0-9][0-9][0-9][0-9].json' | wc -l)
    if (( last < 0 || count >= last+25 || live == 0 )); then
        docker compose exec -T app python "/app/$dir/scripts/apply_company_map_discovery.py" "/app/$dir" --apply >> "$dir/apply.log" 2>&1
        last=$count
    fi
    if (( ! live )); then break; fi
    sleep 45
done
