# Media & Insights

PAGE_07 implements the public Media & Insights hub, its Media & Insights Management System (MMS) editing surface, and
the database rules that keep media content separate from canonical records.

## Public routes

- `/media-insights` — hub with hero, featured, news, insights, publications,
  platform and pipeline updates, events, external coverage, press resources,
  newsletter, and media contact. Global search and filters work without
  JavaScript; filtered results replace the editorial sections.
- `/media-insights/[section]` — `news`, `insights`, `blog`, `publications`,
  `coverage`, `events`, `press`, and `design-kit`. Publication records are read
  from the Research Management System (RMS); Media & Insights owns only the
  media-facing presentation overlay.
- `/media-insights/[section]/[slug]` — canonical detail page with JSON-LD.
  External coverage keeps the original URL and a visible external-source
  disclaimer. Events expose upcoming, live, past, and recording states.

The navigation mega menu reads published categories from `content_categories`.
Sitemap entries come from `getMediaSitemapRows`.

## Data and schema

`supabase/migrations/0700_media_insights.sql` adds the presentation model:

- `content_categories`, `authors`, `content_items`, `content_item_authors`
- `content_relations` for links to platforms, branches, departments, programs,
  projects, pipelines, and technologies
- `media_coverage_items`, `event_items`, `press_resource_files`
- `publication_media_presentation` (metadata overlay only; never a duplicate
  publication record)
- `approval_scopes`, `approval_matrix`, `publish_approvals` workflow
- `newsletter_subscribers` and aggregate-only `content_views`

Public reads use `security_invoker` views (`v_media_content`,
`v_media_publications`, `v_media_events`, `v_media_coverage`,
`v_media_press_resources`, `v_media_relations`). `search_media` is the
parameterised search RPC. RLS exposes published, non-archived, non-demo rows
only.

Publishing is approval-gated. The database trigger checks the matrix and
requires distinct approvers; Content Admin cannot publish, System Admin cannot
edit content, and Super Admin publishes only after approvals. The MMS server
actions repeat the approval check so a Super Admin cannot skip the workflow.

## Newsletter

- `POST /api/newsletter/subscribe` validates consent and rate limits, then stores
  a pending subscriber.
- `GET /api/newsletter/confirm?token=` confirms the double opt-in.
- `GET /api/newsletter/unsubscribe?token=` records the opt-out.
- `subscribe-newsletter` Edge Function mirrors the flow for server-side callers
  and sends the confirmation email when `RESEND_API_KEY`, `NEWSLETTER_FROM`, and
  `SITE_URL` are configured.
- `purge_newsletter_subscribers()` removes unconfirmed rows after 30 days and
  unsubscribed rows after two years via pg_cron.

## Press and design kits

`/media-insights/press` and `/media-insights/design-kit` list approved files
attached through `press_resource_files`. `/api/media/press-bundle?kit=press`
returns short-lived signed URLs. The `build-press-bundle` Edge Function provides
the same response for server-to-server use. No storage credentials reach the
browser.

## View tracking and revalidation

`/api/track-view` stores only `(content_item_id, day, views)` using the salted
rate-limit bucket; no IP, user id, or personal data is stored. The
`revalidate-media` Edge Function derives tags `media`, `media:<type>`, and
`media:platform:<slug>` (plus pipeline tags) from the webhook row, revalidates
the affected detail and canonical platform/pipeline pages, and falls back to the
public media paths.

## MMS

`/media-insights` in `apps/admin` manages content drafts, status transitions,
approval requests and decisions, approval scopes, categories, authors, event and
coverage details, publication overlays, and press/design attachments. Sensitive
publishing stays Super Admin-only.

## Tests and fixtures

```bash
supabase db reset
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/e2e_publish.sql
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/research_e2e.sql
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/media_e2e.sql
supabase test db
npm run test:e2e --workspace @innovasci/web -- e2e/media-insights.spec.ts
```

Database rules are covered by `supabase/tests/0700_media_insights_test.sql`,
including every approval matrix gate, dual-scope pipeline updates, scope
separation, author self-approval, Content Admin publishing, and publication
metadata verification. Browser coverage is
`apps/web/e2e/media-insights.spec.ts`: locked sections, no-JavaScript search and
filters, canonical detail data, separate blog and insight routes, event
JSON-LD, RMS publication edits after revalidation, platform media lists, draft
invisibility, double opt-in, unsubscribe, and accessibility.

`supabase/fixtures/media_e2e.sql` is test data only. Never load fixtures in
production.
