#!/usr/bin/env bash
# Run the RLS tests against a scratch database.
#   PGHOST/PGPORT/PGUSER/PGPASSWORD  connection to a Postgres 14+ server (superuser)
#   UP_TO=20260412120001             optionally apply migrations only up to this version
#                                    (used to prove the tests FAIL on the pre-hardening schema)
set -euo pipefail
cd "$(dirname "$0")"
DB="${DEALFLOW_TEST_DB:-dealflow_rls_test}"
PSQL=(psql -v ON_ERROR_STOP=1 -X -q)

"${PSQL[@]}" -d postgres -c "drop database if exists ${DB} with (force)" -c "create database ${DB}"
run() { "${PSQL[@]}" -d "$DB" -f "$1" >/dev/null; }

run 00_supabase_shim.sql
for m in ../migrations/*.sql; do
  v="$(basename "$m" | cut -d_ -f1)"
  if [[ -n "${UP_TO:-}" && "$v" > "$UP_TO" ]]; then continue; fi
  run "$m"
done
run 01_helpers.sql

fail=0; pass=0
for t in *.test.sql; do
  if out=$({ echo "begin;"; cat 02_fixtures.sql "$t"; echo "rollback;"; } | "${PSQL[@]}" -d "$DB" -f - 2>&1 >/dev/null); then
    echo "ok   $t"; pass=$((pass+1))
  else
    echo "FAIL $t"; echo "$out" | sed 's/^/     /'; fail=$((fail+1))
  fi
done
echo "$pass passed, $fail failed"
[[ $fail -eq 0 ]]
