# Repository notes

`00_FOUNDATION.pdf` is binding. The Platforms phase (`PAGE_03_PLATFORMS.pdf`)
and the CPMS admin app are implemented; do not invent content, categories,
platforms, capabilities or relationships. Public pages render only rows that RLS exposes
(published, visible, non-archived, non-demo).

## Commands

```bash
npm run dev                 # public web app, port 3000
npm run dev:admin           # CPMS at /admin, port 3001
npm run preview             # build, clear the ISR cache, serve both apps on 3000/3001
npm run preview -- --no-build  # restart only, against the current build
npm run lint
npm run typecheck
npm test                    # Vitest
supabase db reset           # migrations + structure-only seed (all draft)
supabase test db            # pgTAP
npm run test:e2e            # Playwright; load apps/web/.env.local first
npm run lighthouse          # production build + Lighthouse CI (needs the local stack)
npm run lighthouse:static   # same audits for routes that need no database
```

Local e2e needs the fixture applied after reset:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/e2e_publish.sql
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/research_e2e.sql
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/media_e2e.sql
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
`npm run lint -w @innovasci/admin`, `npm run typecheck -w @innovasci/admin`,
`npm run build`, `npm run build:admin`, `supabase test db`, `npm run test:e2e`,
and `npm run lighthouse` against a production build. The root lint and typecheck
scripts only cover `apps/web`. Check `node scripts/check-no-service-role.mjs
apps/web/.next/static apps/admin/.next/static` if the build changed.

## Vercel services

Root `vercel.json` deploys `web` (`apps/web`) at `/` and `admin` (`apps/admin`)
at `/admin`. The admin app sets `basePath` from `apps/admin/lib/base-path.ts`,
so its routes and links live under `/admin`. It declares a `web` service binding
injected as `WEB_URL`; server actions use `revalidateWeb()` from
`apps/admin/lib/web-service.ts` to reach `/api/revalidate`. Bindings resolve at
runtime in functions only, never in middleware or during builds. Both services
set explicit `installCommand` (`cd ../.. && npm ci --include=dev`) and
`buildCommand` (`cd ../.. && npm run build -w @innovasci/web` or
`@innovasci/admin`) so the root lockfile and workspace scripts are used.

Supabase keys: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is client-safe and falls
back to the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`. `SUPABASE_SECRET_KEY` is
server-only and falls back to the legacy `SUPABASE_SERVICE_ROLE_KEY`. Edge
functions read `SUPABASE_PUBLISHABLE_KEYS` / `SUPABASE_SECRET_KEYS` with the
legacy names as fallbacks through `supabase/functions/_shared/http.ts`.
Supabase Edge Functions use the `SITE_URL` secret for the public web origin; they
cannot read Vercel service bindings.

## CPMS

`apps/admin` is a separate Next.js app with password auth plus mandatory TOTP
MFA, `X-Robots-Tag: noindex`, and database-enforced role rules. Sign-in and MFA
verification use the service-role-only `consume_rate_limit` RPC and fail closed
if the check cannot run. Create an Auth user, then set `profiles.role`. The media
library uploads to the `public-media` bucket and the profile editor selects
logo/thumbnail assets from it.

`requireAdmin()` is React-`cache`d, so the dashboard layout and the page inside
it share one session lookup and one profile read per request. Admin links use
`app/link.tsx` (prefetch off) and `app/(dashboard)/nav-links.tsx` for pending
feedback; a `loading.tsx` under `(dashboard)` breaks every `redirect("...?ok=")`
notice because the action response becomes a tree patch instead of a root render.
Server actions report delivery, not just the write: `revalidateWeb()` returns a
result and the page shows a warning when the public cache was not refreshed.

Super Admin also has `/team` (Team & Access) to create an Auth user with a
temporary password or invite one by email, assign `system_admin` or
`content_admin`, change roles and revoke access. All three roles use the same
CPMS `/login`; there are no separate role subdomains. The overview page shows
the signed-in role's workspace links, and the team page includes the capability
matrix. Super Admin already has full override and does not need another account
to perform System Admin or Content Admin work.

## Pipelines

PAGE_04 is implemented. Public routes live under `apps/web/app/pipelines`, with
an RSS feed at `/pipelines/rss.xml` and its alternate link in page metadata.
Landing and menu sections are grouped by platform display order. Program publish
requires a `system_admin` sign-off on the transition to `published`; stage
templates support add, edit, delete and atomic reorder (drag-and-drop plus
keyboard controls) through `reorder_pipeline_stages`. The PMS program editor
includes typed per-pipeline domain metadata fields and detail-section controls.
The Home teaser reads `public_pipeline_summary()`.

## Research Hub

PAGE_06 is implemented. `/research` renders the locked sections from RMS read
views, with aggregate routes under `/research/<section>` and the IIR&D entry at
`/research/iird`. The hub owns only `research_hub_content`,
`laboratory_platforms` and `laboratories.platform_id`. Public reads use
`security_invoker` views; the impact materialized view refreshes every 15
minutes via pg_cron and on demand. Admin editing lives at `/research` in CPMS.
Revalidate with tags `research` and `nav` through
`supabase/functions/revalidate-research`. Test fixtures are
`supabase/fixtures/research_e2e.sql`; database rules are covered by
`supabase/tests/0600_research_hub_test.sql` and the browser flow by
`apps/web/e2e/research.spec.ts`.

## Media & Insights

PAGE_07 is implemented. `/media-insights` and `/media-insights/[section]`
render published media content, publications (RMS records plus a presentation
overlay), external coverage, events, and press/design resources. Platform detail
pages render their filtered media list. The Media & Insights Management System
(MMS) editor is `/media-insights`; publishing requires the approval matrix.
Newsletter double opt-in, signed press bundles, aggregate view tracking, and
`revalidate-media` live under `apps/web/app/api` and `supabase/functions`.
`revalidate-media` derives `media:<type>` and `media:platform:<slug>` tags and
revalidates affected detail and canonical platform/pipeline pages.
Database rules are covered by `supabase/tests/0700_media_insights_test.sql` and
the browser flow by `apps/web/e2e/media-insights.spec.ts`. Details are in
`docs/media-insights.md`.

## Branches

PAGE_05 is implemented. `/branches` renders published branch categories and
entities from `v_public_branches`, grouped in `display_order`; the mega menu
uses the same view. Launch links derive from `destination_type` and
`launch_behavior`, with external cards using `↗`, `rel="noopener noreferrer"`,
and an announced new-tab label. `seo_meta` feeds the page metadata and the
`CollectionPage` / `ItemList` JSON-LD. Admin CRUD lives at `/branches` in BPMS;
category, routing, URL, ordering and publish columns are Super-Admin-gated by
`branch_columns_guard`. External publication requires an HTTPS URL plus a
successful link check or an explicit audited confirmation. Unregistered internal
routes require a Super Admin override recorded in `audit_log`. ISCF and
LabSynape are rejected as branches by `branch_guard`. Revalidate with tags
`branches` and `nav` through `supabase/functions/revalidate-branches`; URL checks
use `supabase/functions/check-external-url`. Test fixture:
`supabase/fixtures/branches_e2e.sql`; database rules:
`supabase/tests/0800_branches_test.sql`; browser flow:
`apps/web/e2e/branches.spec.ts`.

## Branch sub-sites

BRANCH_01..04 public sites are implemented on top of the branch registry.
`/research/iird`, `/pharmaceuticals`,
`/technology/smart-agriculture-food-safety` and
`/technology/ai-scientific-technologies` render published CMS pages through the
shared `BranchPageFrame`/`BranchNav` components. Catch-all section routes read
`pages` + `page_sections`; typed records come from `pharma_*`, `safs_*` and
`iaist_*` tables and their `v_public_*` views. Missing records render honest
empty states, never placeholder copy.

- External branches default to `launch_status='launching_soon'`; internal
  branches are live. A live external branch needs an HTTPS URL. The branch card
  renders "Launching soon" as a disabled label with no href.
- `branch_nav_items` drives sub-site navigation. `pages` remains the route
  source of truth. A trigger rejects pharma/SAFS/IAIST routes that model labs as
  sub-units.
- Structured taxonomy is seeded as draft labels only. No assets, products,
  partners, claims or milestones are seeded.
- Admin content management lives at `/branches/[id]/content` in BPMS.
- `getBranchSitemapRows()` feeds `/sitemap.xml`; `/branches` emits
  `CollectionPage`/`ItemList` JSON-LD, and branch sub-site pages emit
  `WebPage`/`BreadcrumbList` JSON-LD via `buildBranchPageJsonLd()`.
- Test fixture: `supabase/fixtures/branches_e2e.sql`. Database rules:
  `supabase/tests/0800_branches_test.sql`,
  `supabase/tests/0802_branch_sites_test.sql` and
  `supabase/tests/0803_iird_records_test.sql`. Browser flow:
  `apps/web/e2e/branch-sites.spec.ts`.

### IIR&D records and branch structured content
Migration `0803_iird_and_branch_records.sql` adds research teams and members,
project/program links, shared facilities, IIR&D posts and positions, technology
transfer routes and records, and lifecycle nodes/edges. It also adds public
views for those records and for Pharma partners, milestones, handoffs, SAFS
handoffs and IAI&ST handoffs.

- Public IIR&D routes: `/research/iird/teams`, `/teams/[slug]`,
  `/news-events`, `/news-events/[slug]`, `/careers`, `/facilities`,
  `/technology/transfer`, `/lifecycle` and `/explore`. The explorer filters
  published programs, projects, publications, resources and teams with a
  no-JavaScript form.
- BPMS structured records live at `/branches/[id]/records`. The page selects the
  module set from the branch slug and writes the typed tables directly.
  Content Admin policies allow `draft` and `in_review` only; Super Admin can
  publish, approve and delete. Technology transfers need a different approver,
  enforced by `transfer_approval_guard`.
- New records are never fabricated by the seed. Public pages show empty states
  until a confirmed record is published.

## About

The About module is implemented at `/about` plus nine sub-pages. The landing
renders 18 locked section types in order; missing data renders an honest empty
state. Organization output comes from branches, science and technology output
comes from platforms, research teasers from RMS and news from Media Insights.
ModelForge and ModelGateway remain standalone platform entries.

The mega menu has four database groups in `about_menu_items`. Public reads use
the anon client and cache tags `about` and `nav`. Admin CRUD lives at `/about` in
CPMS; Content Admin drafts and submits, System Admin is read-only, and Super
Admin owns publishing, navigation, SEO, settings, revisions and deletes. Custom
embeds require an allow-listed host. `about_publish_validation()` blocks
incomplete publishing, and pg_cron promotes scheduled approved sections while
RLS still applies the publish window.

Content validation lives in `packages/db/src/about-content.ts`
(`validateAboutContent`), used by the admin save action; the same module exports
per-section field guides and examples shown in the admin content editor. Section
bodies render a quiet `SectionNote` when empty, so locked sections stay on the page
without placeholder copy. `docs/about-content/*.json` holds the draft content pack,
`0821_about_content_seed.sql` fills only empty fields, and
`docs/about-review.md` records the upgrade decisions.

Revalidate with tags `about` and `nav` through
`supabase/functions/revalidate-about`; admin server actions also call
`/api/revalidate` directly. Database rules:
`supabase/tests/0804_about_test.sql`. Browser flow:
`apps/web/e2e/about.spec.ts`. Details are in `docs/about.md`.

## Benchmarks

PAGE_08 is implemented at `/benchmarks`, `/benchmarks/explorer`,
`/benchmarks/leaderboard`, `/benchmarks/methodology` and `/benchmarks/submit`.
Public reads come from `v_public_benchmarks`, `v_public_results` and
`v_public_leaderboard`; results expose only public visibility under a public
benchmark, and leaderboards stay per-dimension. Publishing requires the
Researcher -> Scientific -> Technical -> Super Admin approval chain,
`benchmark_publish_guard()` and `benchmark_approval_guard()`; internal results
need a confidential reviewer scope. Evaluation is dispatched to ISCF only.
The BMS editor is `/benchmarks` in CPMS, including taxonomy, datasets,
protocols, results, approvals, reviewer scopes and dataset kinds. Database rules
are covered by `supabase/tests/0805_benchmarks_test.sql`; browser sections and
axe checks by `apps/web/e2e/benchmarks-collaborations.spec.ts`.

## Collaborations

PAGE_10 is implemented at `/collaborations` and its partner, area, project,
case-study and partner-with-us routes. Partners, collaborations and projects
are separate tables; branch/platform/research/pipeline/publication/media links
are foreign keys. Public reads use `v_public_*` views and RLS; unlisted records
are fetched server-side by slug and rendered `noindex`. Partnership documents
default to `internal_only`, are served through the public document Route
Handler only when public and clean, and have no anon/authenticated storage
policy under `partnerships/`. The CoMS editor is `/collaborations` in CPMS.
Applications use Turnstile, honeypot, rate limiting, scanned uploads, a
`PARTNER-APP-YYYY-NNNNNN` reference and `contact_routes` recipients. Database
rules are covered by `supabase/tests/0806_collaborations_test.sql`.

## Next phase

Implement the remaining public pages: Careers, Investors and PAGE_12.

## Careers, Investors and Contact (PAGE_09/11/12)

`/careers`, `/investors` and `/contact` are implemented with DB-backed content,
public read views and RLS-gated admin modules.

- Careers: `/careers` plus jobs, talent community, research, life, people,
  internships/fellowships, platforms, branches, apply and confirmation routes.
  Applications require a scanned PDF/DOCX CV, use `JOB-APP-YYYY-NNNNNN`
  references, and notify `contact_routes.recruitment` plus assigned
  `job_reviewers`. `advance_application()` and reviewer RLS are the only status
  path; candidates/applications are invisible to System Admin. CV signed URLs
  are issued only for `scan_status = 'clean'`.
- Investors: `/investors` and sub-routes read `investor_content`; the data room
  is never a hidden URL. Requests are authenticated, approved, tier-scoped,
  NDA/expiry checked and logged in `data_room_access_log`. Unpublished or
  unscanned documents return 404. Admin decisions also write access-log rows.
- Contact: `/contact` renders published `page_sections` in `position` order, so
  sections can be reordered or disabled without a deploy. Categories and field
  configuration come from `contact_categories`/`contact_form_fields`; no email,
  phone, office or routing destination is hard-coded. Restricted categories
  require `function_grants`, including for Super Admin, and the same rule now
  covers inquiry attachments and timeline events via `inquiry_required_fn()`.
  Inquiries use `INQ-YYYY-NNNNNN` references, rate limits, scanned attachments,
  templated auto-responses and a staff reply action.
- Database rules: `supabase/tests/0807_investors_test.sql`,
  `0808_careers_test.sql` and `0809_contact_test.sql`. Browser flows:
  `apps/web/e2e/investors.spec.ts`, `careers.spec.ts` and `contact.spec.ts`.

## Home

PAGE_01 is implemented. `/` renders the locked thirteen sections in
`apps/web/app/page.tsx` from `page_sections`; `apps/web/lib/home.ts` aggregates
published sources with `Promise.allSettled` and caches tags `home`, `nav` and
`footer`. Navigation is seeded in `nav_items` with the twelve locked labels and
order; a trigger blocks label/route/position changes and deletion, while a
Super Admin may hide an item. Footer groups/links, teasers and featured pointers
are Home-owned; `home_featured_items` is validated against published owning
rows. Home never stores scientific facts or fabricated fallbacks. Admin editing
is at `/home` in CPMS (Content Admin drafts, Super Admin publishes, System Admin
is read-only for copy). Revalidate with tags `home`, `nav`, `footer` through
`supabase/functions/revalidate-home`. Tests:
`supabase/tests/0819_home_test.sql` and `apps/web/e2e/home.spec.ts`; details in
`docs/home.md`.

Verification for PAGE_01: `./scripts/db/run_local.sh` (830 pgTAP assertions),
`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`,
`npm run build:admin` with placeholder Supabase env, the client service-role
scan, a production `next start` curl (13 sections, HTTP 200), axe (0 violations,
0 console errors) and Lighthouse (performance 100, accessibility 100). The
Playwright Home spec is discoverable but needs the Supabase local stack, which
is unavailable in this container (no Docker/Supabase CLI).

## Design system and interaction feedback

`packages/ui` owns the visual language for both apps: `tokens.css` (colour,
type scale, spacing, radii, shadows, control heights, layout width, motion),
`typography.css` (`.type-*` composition classes, `.btn`, `.field*`, `.alert*`,
`.page-shell`, `.surface-card`, `.spinner`, `.route-progress`) and
`tailwind-preset.cjs`, which maps theme keys onto those tokens so `text-sm`,
`rounded-md`, `shadow-sm` and `max-w-layout` resolve identically in web and
admin. Both apps import the two CSS files at the top of `globals.css`.

- Headings use the `.type-h1`/`.type-h2`/`.type-display` classes. The `@layer
  base` heading rules set weight, tracking and line-height but **never colour**;
  a colour there beats inheritance and renders ink on ink inside the navy hero
  sections. Colour comes from the surface or an explicit `text-*` utility.
- Body copy caps at `max-w-measure` (66ch) rather than a pixel width.
- `RouteProgress`/`FormPending`/`PrefetchOnIntent`/`RouteAnnouncer` live in
  `packages/ui/src/client` and are mounted once per app (`RouteAnnouncer` also in
  the CPMS root layout so login and MFA announce route changes). Feedback must
  start on the click, not on the response: server-rendered routes cannot paint
  until the RSC payload arrives.
- Forms mark themselves `data-pending-managed="true"` when they render their own
  pending state, which opts them out of the generic `FormPending` handler.

### Local pitfalls

- `next dev` loads `tailwind.config.ts` as ESM. Use `import preset from
  "../../packages/ui/tailwind-preset.cjs"`, not `require()`; the build tolerates
  `require`, the dev server crashes with `require is not defined`.
- Pages with `export const revalidate` keep their rendered HTML in
  `.next/cache` across `next build`. After a rebuild, run
  `rm -rf apps/web/.next/cache` before verifying in a browser, otherwise the old
  build's HTML (and its CSS hash) is served until the entry expires.
- Kill stale dev/prod servers by PID from `pgrep -af next-server`; `pkill -f
  "next start"` leaves the `next-server (v15.5.x)` child alive and the new server
  silently fails with `EADDRINUSE`, so you keep hitting the previous build.
