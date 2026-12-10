#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
frontend_dir="${repo_root}/frontend"
dist_dir="${frontend_dir}/dist"
public_dist_dir="${frontend_dir}/public-dist"
snapshot_root=""

server_host="${DEPLOY_HOST:-root@80.78.242.105}"
ssh_options=(
  -i "${HOME}/.ssh/localos_prod"
  -o ConnectTimeout=15
  -o ServerAliveInterval=15
  -o ServerAliveCountMax=6
)
server_ssh_prefix=(ssh "${ssh_options[@]}" "${server_host}")
server_scp_prefix=(scp "${ssh_options[@]}")
server_project_dir="/opt/seo-app"
app_container_name="${APP_CONTAINER_NAME:-seo-app-app-1}"
public_domain="${PUBLIC_DOMAIN:-https://localos.pro}"
expected_entry="${DEPLOY_EXPECTED_ENTRY:-}"
entry_guard=""
if [[ -n "${expected_entry}" ]]; then
  if [[ ! "${expected_entry}" =~ ^index-[A-Za-z0-9_-]+\.js$ ]]; then
    echo "Invalid expected frontend entry" >&2
    exit 1
  fi
  entry_guard="grep -Fq '/assets/${expected_entry}' frontend/dist/index.html && "
fi
remote_tmp="/tmp/localos_frontend_dist_deploy_$(date +%s)_$$"

build_dist=0
skip_remote=0
app_only=0
shell_args=""
retry_count="${DEPLOY_RETRY_COUNT:-3}"
retry_delay_seconds="${DEPLOY_RETRY_DELAY_SECONDS:-5}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --build)
      build_dist=1
      ;;
    --app-only)
      app_only=1
      shell_args="--dashboard-only"
      ;;
    --skip-remote)
      skip_remote=1
      ;;
    --host)
      shift
      server_host="$1"
      server_ssh_prefix=(ssh "${ssh_options[@]}" "${server_host}")
      server_scp_prefix=(scp "${ssh_options[@]}")
      ;;
    *)
      echo "Unknown argument: $1"
      echo "Usage: $0 [--build] [--app-only] [--skip-remote] [--host user@host]"
      exit 1
      ;;
  esac
  shift
done

cd "${repo_root}"

cleanup_snapshot() {
  if [[ -n "${snapshot_root}" && -d "${snapshot_root}" ]]; then
    rm -rf "${snapshot_root}"
  fi
}

trap cleanup_snapshot EXIT

remote_exec() {
  "${server_ssh_prefix[@]}" "cd ${server_project_dir} && $1"
}

read -r -d '' remote_revision_command <<'BASH' || true
(
  for file in frontend/dist/index.html frontend/dist/public-seo-index.html frontend/dist/public-page-fallbacks.json frontend/public-dist/public-audit/index.html; do
    if [ -f "$file" ]; then
      sha256sum "$file" || exit 1
    else
      printf 'missing %s\n' "$file"
    fi
  done
) | sha256sum | cut -d' ' -f1
BASH

if [[ "${skip_remote}" -eq 0 ]]; then
  live_revision="$(remote_exec "set -o pipefail; ${remote_revision_command}")"
  if [[ ! "${live_revision}" =~ ^[0-9a-f]{64}$ ]]; then
    echo "Could not determine the live frontend revision" >&2
    exit 1
  fi
fi

if [[ "${build_dist}" -eq 1 ]]; then
  (
    cd "${frontend_dir}"
    if [[ "${app_only}" -eq 1 ]]; then npm run build; else npm run build:all; fi
  )
fi

snapshot_root="$(mktemp -d "${TMPDIR:-/tmp}/localos_frontend_snapshot.XXXXXX")"
snapshot_dist_dir="${snapshot_root}/dist"
snapshot_public_dist_dir="${snapshot_root}/public-dist"
mkdir -p "${snapshot_dist_dir}" "${snapshot_public_dist_dir}"
snapshot_copy=(-R)
if [[ "$(uname -s)" == Darwin ]]; then
  snapshot_copy=(-cR)
fi
cp "${snapshot_copy[@]}" "${dist_dir}/." "${snapshot_dist_dir}/"
if [[ "${app_only}" -eq 0 ]]; then cp "${snapshot_copy[@]}" "${public_dist_dir}/." "${snapshot_public_dist_dir}/"; fi
upload_dist_dir="${snapshot_dist_dir}"
if [[ "${app_only}" -eq 1 ]]; then
  upload_dist_dir="${snapshot_root}/app-upload"
  mkdir -p "${upload_dist_dir}"
  cp "${snapshot_dist_dir}/index.html" "${upload_dist_dir}/index.html"
  cp "${snapshot_copy[@]}" "${snapshot_dist_dir}/assets" "${upload_dist_dir}/assets"
fi

"${repo_root}/scripts/verify_frontend_dist_integrity.sh" "${snapshot_dist_dir}"
python3 "${repo_root}/scripts/check_frontend_shell_release.py" "${snapshot_dist_dir}" ${shell_args}
python3 "${repo_root}/scripts/check_outreach_navigation_release.py" "${snapshot_dist_dir}"
if [[ "${app_only}" -eq 0 ]]; then "${repo_root}/scripts/verify_frontend_dist_integrity.sh" "${snapshot_public_dist_dir}" "${snapshot_public_dist_dir}/public-audit/index.html"; fi

if [[ "${skip_remote}" -eq 1 ]]; then
  echo "Local integrity check passed. Remote deploy skipped."
  exit 0
fi

remote_ensure_app_running() {
  remote_exec "\
    docker compose up -d --no-recreate app >/dev/null && \
    attempts=0 && \
    until docker compose ps --status running app | grep -q '${app_container_name}'; do \
      attempts=\$((attempts + 1)); \
      if [ \"\$attempts\" -ge 24 ]; then \
        echo 'app service did not reach running state in time' >&2; \
        docker compose ps; \
        exit 1; \
      fi; \
      sleep 5; \
    done"
}

retry_command() {
  local label="$1"
  shift
  local attempt=1
  while true; do
    if "$@"; then
      return 0
    fi
    if [[ "${attempt}" -ge "${retry_count}" ]]; then
      echo "${label} failed after ${attempt} attempts" >&2
      return 1
    fi
    echo "${label} failed on attempt ${attempt}/${retry_count}. Retrying in ${retry_delay_seconds}s..." >&2
    sleep "${retry_delay_seconds}"
    attempt=$((attempt + 1))
  done
}

upload_dist() {
  COPYFILE_DISABLE=1 tar -C "$1" -czf - . | remote_exec "tar -xzf - -C $2"
}

echo "Deploying frontend dist to ${server_host}:${server_project_dir}"
echo "Keeping previous asset files in place to avoid breaking open tabs that still reference older lazy chunks."

retry_command "remote temp dir prepare" remote_exec "mkdir -p ${remote_tmp} ${remote_tmp}-public"
retry_command "upload frontend dist" upload_dist "${upload_dist_dir}" "${remote_tmp}"
if [[ "${app_only}" -eq 0 ]]; then retry_command "upload public dist" upload_dist "${snapshot_public_dist_dir}" "${remote_tmp}-public"; fi
retry_command "upload integrity verifier" "${server_scp_prefix[@]}" "${repo_root}/scripts/verify_frontend_dist_integrity.sh" "${server_host}:${remote_tmp}/verify_frontend_dist_integrity.sh"
retry_command "upload frontend shell verifier" "${server_scp_prefix[@]}" "${repo_root}/scripts/check_frontend_shell_release.py" "${server_host}:${remote_tmp}/check_frontend_shell_release.py"
retry_command "ensure app service is running" remote_ensure_app_running
if [[ "${app_only}" -eq 0 && "${public_domain}" == "https://localos.pro" ]]; then
  retry_command "upload IndexNow notifier" "${server_scp_prefix[@]}" "${repo_root}/scripts/notify_indexnow_articles.py" "${server_host}:${remote_tmp}/notify_indexnow_articles.py"
  retry_command "save previous sitemap" remote_exec "if [ -f frontend/dist/sitemap.xml ]; then cp frontend/dist/sitemap.xml ${remote_tmp}/previous-sitemap.xml; fi"
fi


remote_exec "\
  set -o pipefail && \
  exec 9>/tmp/localos-frontend-deploy.lock && \
  flock -w 30 9 && \
  current_revision=\$( ${remote_revision_command} ) && \
  { if [ \"\$current_revision\" != '${live_revision}' ]; then
      echo 'Another frontend release went live. Rebuild from the current source before deploying.' >&2
      exit 1
    fi; } && \
  python3 ${remote_tmp}/check_frontend_shell_release.py ${remote_tmp} ${shell_args} && \
  ${entry_guard}mkdir -p frontend/dist && \
  mkdir -p frontend/public-dist && \
  cp -R ${remote_tmp}/. frontend/dist/ && \
  { if [ '${app_only}' -eq 0 ]; then cp -R ${remote_tmp}-public/. frontend/public-dist/; fi; } && \
  runtime_mounts=\$(docker inspect '${app_container_name}' --format '{{range .Mounts}}{{println .Source .Destination}}{{end}}') && \
  { if ! grep -Fxq '${server_project_dir}/frontend/dist /app/frontend/dist' <<< \"\$runtime_mounts\"; then
    tar -C ${remote_tmp} -cf - . | docker compose exec -T app sh -lc 'mkdir -p /app/frontend/dist && tar -xf - -C /app/frontend/dist'
  fi; } && \
  tar -C ${remote_tmp} -cf - . | docker compose exec -T app sh -lc 'mkdir -p /app/dist && tar -xf - -C /app/dist' && \
  { if [ '${app_only}' -eq 0 ] && ! grep -Fxq '${server_project_dir}/frontend/public-dist /app/frontend/public-dist' <<< \"\$runtime_mounts\"; then
    tar -C ${remote_tmp}-public -cf - . | docker compose exec -T app sh -lc 'mkdir -p /app/frontend/public-dist && tar -xf - -C /app/frontend/public-dist'
  fi; }"

echo "Verification:"
echo "1) docker compose ps"
retry_command "docker compose ps" remote_exec "docker compose ps"
echo "2) docker compose logs --since 10m app"
retry_command "docker compose logs" remote_exec "docker compose logs --since 10m app | tail -n 120"
echo "3) curl -I http://localhost:8000"
retry_command "localhost health check" remote_exec "curl -I http://localhost:8000"
echo "4) targeted frontend checks"
retry_command "runtime index check" remote_exec "docker compose exec -T app sh -lc 'grep -n \"/assets/index-\" /app/frontend/dist/index.html'"
if [[ "${app_only}" -eq 0 ]]; then retry_command "public-audit index check" remote_exec "docker compose exec -T app sh -lc 'grep -n \"/public-audit/assets/index-\" /app/frontend/public-dist/public-audit/index.html'"; fi
retry_command "deployed runtime asset integrity" remote_exec "bash ${remote_tmp}/verify_frontend_dist_integrity.sh frontend/dist"
retry_command "deployed frontend shell check" remote_exec "python3 ${remote_tmp}/check_frontend_shell_release.py frontend/dist ${shell_args}"
if [[ "${app_only}" -eq 0 ]]; then retry_command "deployed public asset integrity" remote_exec "bash ${remote_tmp}/verify_frontend_dist_integrity.sh frontend/public-dist frontend/public-dist/public-audit/index.html"; fi
retry_command "live html check" remote_exec "curl -s ${public_domain}/ | grep -n \"/assets/index-\" | head -n 1"

if [[ "${app_only}" -eq 0 && "${public_domain}" == "https://localos.pro" ]]; then
  if ! remote_exec "python3 ${remote_tmp}/notify_indexnow_articles.py ${remote_tmp}/previous-sitemap.xml frontend/dist"; then
    echo "IndexNow submission failed. The verified site deployment remains live." >&2
  fi
fi

if [[ "${app_only}" -eq 1 ]]; then
  echo "Dashboard dist deployed; public files preserved."
else
  echo "Frontend dist deployed to ${server_project_dir}/frontend/dist and ${server_project_dir}/frontend/public-dist"
fi
