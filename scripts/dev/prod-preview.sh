#!/usr/bin/env bash
# Serve both apps in production mode for local verification.
#
# Usage: scripts/dev/prod-preview.sh [--no-build]
#
# Two traps make local verification lie about what is deployed:
#  * `next build` leaves rendered pages in `.next/cache`, so a browser keeps
#    receiving the previous build's HTML and CSS hash until those entries expire;
#  * a stale `next-server` child still holds the port, the new server exits with
#    EADDRINUSE, and every request silently reaches the old build.
# This clears the cache and stops only the servers that belong to this checkout.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT" || exit 1

BUILD=1
if [ "${1:-}" = "--no-build" ]; then BUILD=0; fi

export NEXT_PUBLIC_SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-https://placeholder.supabase.co}"
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="${NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-placeholder}"
export SUPABASE_SECRET_KEY="${SUPABASE_SECRET_KEY:-placeholder}"
export NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-http://127.0.0.1:3000}"

port_busy() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

stop_app() {
  local dir="$1" port="$2" pid
  for pid in $(pgrep -f "next-server" || true); do
    case "$(readlink "/proc/${pid}/cwd" 2>/dev/null)" in
      "${ROOT}/${dir}"*) kill -9 "${pid}" 2>/dev/null || true ;;
    esac
  done
  for _ in $(seq 1 40); do
    port_busy "${port}" || return 0
    sleep 0.5
  done
  echo "port ${port} is still in use; stop the owner and retry" >&2
  return 1
}

start_app() {
  local dir="$1" port="$2" name
  name="$(basename "${dir}")-${port}"
  ( cd "${dir}" && nohup npx next start -p "${port}" > "/tmp/${name}.log" 2>&1 & )
  for _ in $(seq 1 60); do
    if [ "$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:${port}/" 2>/dev/null)" != "000" ]; then
      echo "${dir} ready on http://127.0.0.1:${port} (log /tmp/${name}.log)"
      return 0
    fi
    sleep 1
  done
  echo "${dir} did not start; see /tmp/${name}.log" >&2
  return 1
}

if [ "${BUILD}" = "1" ]; then
  npm run build || exit 1
  npm run build:admin || exit 1
fi

rm -rf apps/web/.next/cache apps/admin/.next/cache
stop_app apps/web 3000 || exit 1
stop_app apps/admin 3001 || exit 1
start_app apps/web 3000 || exit 1
start_app apps/admin 3001 || exit 1
