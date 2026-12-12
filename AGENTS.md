# Repository notes

`00_FOUNDATION.pdf` is binding. The Platforms phase (`PAGE_03_PLATFORMS.pdf`)
and the CPMS admin app are implemented; do not invent content, categories,
platforms, capabilities or relationships. Public pages render only rows that RLS exposes
(published, visible, non-archived, non-demo).

## Commands

```bash
npm run dev                 # public web app, port 3000
npm run dev:admin           # private CPMS, port 3001
npm run lint
npm run typecheck
npm test                    # Vitest
supabase db reset           # migrations + structure-only seed (all draft)
supabase test db            # pgTAP
npm run test:e2e            # Playwright; load apps/web/.env.local first
npm run lighthouse          # production build + Lighthouse CI
```

Local e2e needs the fixture applied after reset:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/e2e_publish.sql
```

`supabase/fixtures` is test data only. Never apply it to production.

## Architecture

- `apps/web/lib/data.ts` is the public read surface. It uses the anon client and
  `unstable_cache` tags `platforms`, `nav`, `platform:<slug>`.
- `packages/db/src/service.ts` is server-only. Never import it from a client
  component or a public render path.
- `/api/revalidate` requires `x-revalidate-secret`; the Edge Function
  `revalidate-platforms` forwards Database Webhook payloads.
- `/api/track-view` stores only `(platform_id, day, views)` and rate-limits a
  salted hash; no IP or user id.
- Category names, platform records and relationships come from the database.
  Components must not hard-code them.
- Role rules are database triggers/policies: Content Admin cannot set categories,
  routing, visibility or publish; System Admin cannot edit content; publishing
  and sensitive relationship sign-off are Super Admin/approval-gated.

## Testing expectations

Before claiming completion run `npm run lint`, `npm run typecheck`, `npm test`,
`supabase test db`, `npm run test:e2e`, and `npm run lighthouse` against a
production build. Check `node scripts/check-no-service-role.mjs
apps/web/.next/static` if the build changed.

## CPMS

`apps/admin` is a separate Next.js app with password auth plus mandatory TOTP
MFA, `X-Robots-Tag: noindex`, and database-enforced role rules. Create an Auth user, then set
`profiles.role`. The media library uploads to the `public-media` bucket and the
profile editor selects logo/thumbnail assets from it.

## Pipelines

PAGE_04 is implemented. Public routes live under `apps/web/app/pipelines`, with
an RSS feed at `/pipelines/rss.xml` and its alternate link in page metadata.
Landing and menu sections are grouped by platform display order. Program publish
requires a `system_admin` sign-off on the transition to `published`; stage
templates support add, edit, delete and atomic reorder (drag-and-drop plus
keyboard controls) through `reorder_pipeline_stages`. The PMS program editor
includes typed per-pipeline domain metadata fields and detail-section controls.
The Home teaser reads `public_pipeline_summary()`.

## Next phase

Implement the remaining public pages: Research, Branches, About, Media,
Benchmarks, Collaborations, Careers, Investors and PAGE_12.
