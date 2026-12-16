#!/usr/bin/env bash
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
export PYTHONPATH="${LOCALOS_SOURCE:-$root/src}"
export PYTHONDONTWRITEBYTECODE=1 LOCALOS_INITIAL_SETUP_ENABLED=true
python_bin="${PYTHON:-python3}"
"$python_bin" -m pytest -p no:cacheprovider -q --confcutdir="$here" "$here"
export PGHOST=/tmp PGDATABASE=setup56test_$$
unset PGSERVICE PGHOSTADDR
createdb --host=/tmp "$PGDATABASE"
trap 'dropdb --host=/tmp "$PGDATABASE"' EXIT
"$python_bin" -m pytest -p no:cacheprovider -q --confcutdir="$here" "$here/pg_auto.py"
