#!/usr/bin/env bash
# Local pgTAP harness. Requires PostgreSQL 17 + pgTAP and passwordless sudo to
# the postgres OS user. CI uses `supabase test db` instead.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
DB="${DB:-innovasci_test}"
PSQL=(sudo -u postgres psql -v ON_ERROR_STOP=1)

"${PSQL[@]}" -d postgres -c "drop database if exists ${DB}" >/dev/null
"${PSQL[@]}" -d postgres -c "create database ${DB}" >/dev/null
"${PSQL[@]}" -d "${DB}" -f "${ROOT}/scripts/db/bootstrap_auth.sql" >/dev/null
"${PSQL[@]}" -d "${DB}" -c "create extension if not exists pgtap" >/dev/null

for migration in "${ROOT}"/supabase/migrations/*.sql; do
  echo "applying $(basename "${migration}")"
  "${PSQL[@]}" -d "${DB}" -f "${migration}" >/dev/null
done

"${PSQL[@]}" -d "${DB}" -f "${ROOT}/supabase/seed.sql" >/dev/null

cd "${ROOT}"
sudo -u postgres pg_prove --dbname "${DB}" supabase/tests/*_test.sql
