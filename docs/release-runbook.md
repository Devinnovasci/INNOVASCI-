# About release runbook

Every step is run by the owner. Each step ends with a read-only check that the
agent verifies before the next step starts.

Production facts recorded on 19 December 2026:

| Item | Value |
| --- | --- |
| Vercel project | `innovasci/innovasci-` |
| Public URL | https://innovasci.vercel.app |
| Current production deployment | `dpl_6zT3SauMZ85LkZNV12idduLMCLUT`, created 16 December 2026 |
| Branch to release | `feat/about-upgrade` (5 commits ahead of `main`) |

## Step 1. Back up the database

Run in the Supabase dashboard SQL editor, or with `psql` and the connection
string from the dashboard. Never commit the output.

```bash
pg_dump "$DATABASE_URL" \
  --data-only --column-inserts \
  -t 'public.about_*' -t 'public.pages' -t 'public.seo_meta' \
  -t 'public.media_assets' -t 'public.audit_log' \
  -f about-backup-$(date +%F).sql
```

Check the file has rows for `about_sections`, `about_menu_items` and `seo_meta`.
Keep it outside the repository.

## Step 2. Run the migrations, one at a time

Run them in order. Do not run them all in one transaction.

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/0821_about_content_seed.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/0822_about_content_followup.sql
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/0823_about_content_ensure.sql
```

Or paste each file into the SQL editor.

Check after each one:

```sql
-- after 0821
select section_type, status, content = '{}'::jsonb as empty, title
from public.about_sections order by display_order;

-- after 0822
select content->'items'->2->>'platform' as clean_technology_card
from public.about_sections where section_type = 'what_we_build';

select name, country, category, status from public.about_presence;

-- after 0823
select count(*) as sections, count(*) filter (where title is null) as untitled
from public.about_sections;
```

Expected: 18 sections, no untitled rows, six sections with content, every section
still `draft`, and one draft presence row.

## Step 3. Deploy the code

```bash
git push -u origin feat/about-upgrade      # if not already pushed
# open a pull request and merge it into main with a normal merge
```

Vercel builds both services from `vercel.json`. Wait for both to report Ready,
then confirm the deployment commit matches the merge commit.

If the project deploys from the CLI instead of GitHub:

```bash
vercel --prod
```

## Step 4. Publish the approved sections

Only in CPMS at `/admin/about`, as Super Admin, one section at a time, in position
order. See `docs/about-editing-guide.md`.

## Step 5. Verify the live page

- `/about` returns 200 and shows only published sections.
- Empty sections show no heading and no placeholder.
- Metadata, Open Graph and JSON-LD contain the legal name INNOVASCI LIMITED.
- Lighthouse mobile still scores 90 or more for performance.
