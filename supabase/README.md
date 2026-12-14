# Supabase

This directory holds the local configuration for your Supabase project, along with the migrations, functions, and seed data you add over time. Commit it to version control, but leave out local CLI state such as `.temp/` and any file with secrets, like `functions/.env`.

Run `supabase --help` to see what the CLI can do, or read the [local development guide](https://supabase.com/docs/guides/local-development).

## Production migration history

Supabase Preview compares the files in `supabase/migrations` with
`supabase_migrations.schema_migrations`. If a project was provisioned by
running the SQL manually, baseline the already-applied versions before enabling
Preview. Otherwise Preview retries from `0001_foundation.sql` and fails on
objects that already exist.

Only baseline versions whose schema has been confirmed present. Do not run
`supabase/fixtures` or `supabase/tests` against production.

[Supabase](https://supabase.com) is an open source Postgres development platform.
