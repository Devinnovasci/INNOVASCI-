# Research Hub (PAGE 06)

The public research hub is `/research`. It reads the IIR&D Research Management System (RMS) and owns only the thin hub layer.

## Routes

| Route | Purpose |
| --- | --- |
| `/research` | Locked hub sections 01–16 |
| `/research/departments` | Published departments with live counts |
| `/research/laboratories` | Laboratories grouped by domain, each with `Uses <platform>` links |
| `/research/programs` | Research programs |
| `/research/projects` | Research projects with state filters |
| `/research/researchers` | Consented researcher profiles |
| `/research/publications` | Full-text and faceted publication search |
| `/research/resources` | Scientific resources |
| `/research/technologies` | Technology and innovation |
| `/research/ip` | Published IP |
| `/research/partnerships` | Published partnerships |
| `/research/opportunities` | Opportunities configured in the hub navigation section |
| `/research/impact` | Live impact counters |
| `/research/iird`, `/research/iird/about` | IIR&D sub-site entry pages |

## Data and schema

- `supabase/migrations/0520_rms_core.sql` — RMS tables, enums, RLS and grants.
- `supabase/migrations/0600_research_hub.sql` — `laboratories.platform_id`, `laboratory_platforms`, `research_hub_content`, guards, read views, `mv_research_impact`, `refresh_research_impact()` and pg_cron.
- `supabase/seed.sql` — structural hub rows only (no research records).
- `supabase/fixtures/research_e2e.sql` — test-only fixture; never loaded by reset or production seed.

Public pages read `v_research_*` views and `mv_research_impact`. Views are `security_invoker`, so RMS RLS applies. Draft, archived and demo rows are excluded.

## Permissions

- Anonymous: published hub sections and published RMS rows only.
- Content Admin: edits hub sections and SEO as draft or in review.
- Super Admin: publishes hub sections, sets featured records, manages laboratory platform links and SEO.
- System Admin: read-only content access, impact refresh and cache/index health.

## Revalidation

The Next.js caches use tags `research` and `nav`. `POST /api/revalidate` accepts those tags. The `supabase/functions/revalidate-research` Edge Function is the database-webhook target for hub, RMS and laboratory-platform changes.

## Verification

```bash
# database structure and RLS
supabase db reset
supabase test db

# load e2e fixtures, then run browser tests
docker exec -i supabase_db_innovasci psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/fixtures/e2e_publish.sql
docker exec -i supabase_db_innovasci psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/fixtures/research_e2e.sql
cd apps/web && npx playwright test e2e/research.spec.ts

# production quality gates
npm run typecheck
npm run lint
npm run build
npm run build:admin
npm run lighthouse
```
