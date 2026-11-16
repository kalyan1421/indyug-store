#!/usr/bin/env bash
# Copy the INDYUG store database from the old Supabase project to the new one.
#
#   1. Schema: applies every file in supabase/migrations to the NEW database.
#   2. Data:   copies the rows of every table in the public schema, plus the sign-in accounts
#              (auth.users, auth.identities) so customers, orders and profiles stay linked.
#   3. Check:  prints row counts from both sides so you can compare them.
#
# The two connection strings are secrets, so they are read from your shell, never typed on the command line or in chat:
#
#   export OLD_DB_URL='postgresql://postgres.<old-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres'
#   export NEW_DB_URL='postgresql://postgres.<new-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres'
#   bash scripts/copy-db.sh
#
# Use the "Session pooler" string (port 5432) or the direct string from Supabase → Connect.
# Safe to re-run: existing rows are skipped (ON CONFLICT DO NOTHING). Storage files (product photos uploaded in the
# admin) are not in the database and are not copied by this script.
set -euo pipefail

: "${OLD_DB_URL:?Set OLD_DB_URL first (see the header of this file)}"
: "${NEW_DB_URL:?Set NEW_DB_URL first (see the header of this file)}"
COPY_AUTH="${COPY_AUTH:-1}"

here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$here"

echo "== New database: $(psql "$NEW_DB_URL" -Atc "select current_database() || ' on ' || split_part(version(), ' ', 2)") =="
existing="$(psql "$NEW_DB_URL" -Atc "select count(*) from information_schema.tables where table_schema='public'")"
echo "Tables already in the new public schema: $existing"

echo "== 1/3 Schema: applying migrations to the new database =="
supabase db push --db-url "$NEW_DB_URL" --include-all --yes

echo "== 2/3 Data: copying rows =="
dump_args=(--data-only --inserts --on-conflict-do-nothing --no-owner --no-privileges --schema=public)
if [ "$COPY_AUTH" = "1" ]; then dump_args+=(--table=auth.users --table=auth.identities); fi
{
  echo "SET session_replication_role = replica;"   # load in any order; foreign keys are not checked during the copy
  pg_dump "${dump_args[@]}" "$OLD_DB_URL"
  echo "SET session_replication_role = DEFAULT;"
} | psql "$NEW_DB_URL" -v ON_ERROR_STOP=1 -q

echo "== 3/3 Row counts (old | new) =="
tables="$(psql "$OLD_DB_URL" -Atc "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1")"
printf '%-32s %10s %10s\n' table old new
while read -r t; do
  [ -z "$t" ] && continue
  o="$(psql "$OLD_DB_URL" -Atc "select count(*) from public.\"$t\"")"
  n="$(psql "$NEW_DB_URL" -Atc "select count(*) from public.\"$t\"" 2>/dev/null || echo missing)"
  flag=""; [ "$o" != "$n" ] && flag="  <-- differs"
  printf '%-32s %10s %10s%s\n' "$t" "$o" "$n" "$flag"
done <<< "$tables"
if [ "$COPY_AUTH" = "1" ]; then
  printf '%-32s %10s %10s\n' auth.users "$(psql "$OLD_DB_URL" -Atc 'select count(*) from auth.users')" "$(psql "$NEW_DB_URL" -Atc 'select count(*) from auth.users')"
fi
echo "Done. Next: set the new Supabase URL and keys on Vercel and Render."
