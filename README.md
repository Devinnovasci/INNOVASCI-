# INNOVASCI — Platforms, Pipelines and Branch Sub-sites

This repository contains the first implementation phases of the INNOVASCI
website: the public **Platforms**, **Pipelines** and **Branch sub-site** modules,
the private **CPMS**, **PMS** and branch content admin app in `apps/admin`, its
Supabase schema/RLS/seed, and the automated checks around it. `00_FOUNDATION.pdf` is the binding specification.

## What is implemented

- Next.js App Router + TypeScript web app in `apps/web`.
- `/platforms` landing page with the locked section order:
  hero, search/filter, category cards, one section per published category,
  ecosystem tree, relationship flows, relationship graph, CTA.
- `/platforms/[slug]` detail page driven only by the Platform record:
  tagline, descriptions, logo, capabilities, sub-components, related platforms,
  related branches, related technologies and a published Pipelines link.
- Mega menu and footer categories read from `platform_categories`; nothing is
  retyped in components.
- Server-side search and filters through `public.search_platforms(...)`, with a
  no-JavaScript fallback.
- Deterministic SVG relationship graph with keyboard-focusable nodes and a
  “View as table” text alternative.
- SEO: per-record metadata, `CollectionPage`/`ItemList`, `SoftwareApplication`
  and `BreadcrumbList` JSON-LD, sitemap entries for published slugs only,
  `robots.txt`.
- Privacy-safe analytics route (`/api/track-view`) with a hashed, salted,
  rate-limited client bucket. No IP or user id is stored.
- Revalidation route (`/api/revalidate`) and a Supabase Edge Function
  (`revalidate-platforms`) for Database Webhooks.
- Supabase migrations, RLS, guards, audit triggers, seed and pgTAP tests.
- Private CPMS in `apps/admin`: password auth plus mandatory TOTP MFA, noindex
  headers, platform registry and editor, capabilities, sub-components,
  logo/thumbnail selection, media library upload, categories, relationships,
  approval queue, revisions, audit and aggregate analytics.
- Super Admin-only `/team` page for creating or inviting System Admins and
  Content Admins, assigning roles, and revoking administrator access. All three
  roles use the same CPMS login; the role changes the navigation and the
  server-side guards.
- `/pipelines` landing with database-driven platform sections, stage progress,
  active and featured programs, ecosystem and partnership CTAs.
- Pipeline hub, domain and program routes with per-platform stage templates,
  data-driven filters, RSS and reviewed JSON-LD.
- PMS pipeline, program and stage-template management, including drag-and-drop
  stage reordering backed by an atomic database function.
- Home pipeline teaser driven by `public_pipeline_summary()`.
- Branch sub-sites for `/research/iird`, `/pharmaceuticals`,
  `/technology/smart-agriculture-food-safety` and
  `/technology/ai-scientific-technologies`, built from published CMS pages,
  branch navigation and typed branch records. External branches that are not
  live render an honest "Launching soon" state with no fabricated URL.
- Branch content management in BPMS at `/branches/[id]/content`, plus typed
  structured-record modules at `/branches/[id]/records` for pipeline assets,
  products, partners, milestones, handoffs, portfolio categories, product lines,
  research teams, posts, positions, shared facilities, transfers and lifecycles.
  Content Admin can save drafts and submit for review; publishing and approval
  stay with Super Admin.
- IIR&D public records for teams, news and events, careers, shared facilities,
  technology transfer routes, lifecycle transitions and a server-rendered
  research explorer. Empty states are shown when nothing is confirmed.
- Branch sitemap and JSON-LD integration.
- `/about` hub and nine sub-pages (`mission`, `story`, `values`, `organization`,
  `leadership`, `team`, `science`, `presence`, `impact`) with the 18 locked
  landing sections, a database-driven four-group mega menu, branch-backed
  organization tree, platform-backed science graph, consented people, confirmed
  presence and sourced impact metrics.
- About CMS in `apps/admin`: section editor, values, milestones, people,
  leadership, presence, impact metrics, navigation, SEO, embed allow-list and
  section revisions. Content Admin drafts and submits for review; publishing,
  navigation, settings and SEO stay with Super Admin.
- About sitemap, JSON-LD and a `revalidate-about` Edge Function for Database
  Webhooks.
- Playwright end-to-end, axe accessibility, Vitest unit tests and Lighthouse CI.

CPMS role rules are enforced in the database, not only in the UI: Content Admin
cannot change categories, routing, visibility or publish; System Admin cannot
edit platform content; sensitive data/compute relationships need System Admin
sign-off. CPMS has no public route and is never linked from `apps/web`.

## Stack

- Next.js 15.5 (App Router, TypeScript) on Vercel.
- Supabase: Postgres, Auth, RLS, Storage, Edge Functions. No custom API server.
- Tailwind CSS with brand tokens from `packages/ui/src/tokens.css`.

## Repository layout

```
apps/web                 Public Next.js app
apps/admin               Private CPMS (Next.js App Router)
packages/db              Generated Database types + public/server clients
packages/ui              Brand tokens and shared class helper
supabase/migrations      Schema, RLS, guards, storage, rate limits
supabase/seed.sql        Structure-only seed (all content draft)
supabase/fixtures        Test-only publish fixture (never production)
supabase/tests           pgTAP
scripts                  Local DB helper and client-bundle secret check
```

## Quick start

Prerequisites: Node.js 20+, Docker, and the Supabase CLI.

```bash
npm install
supabase start
supabase db reset
```

Create `apps/web/.env.local` and copy it to `apps/admin/.env.local`:

```bash
eval "$(supabase status -o env)"
cat > apps/web/.env.local <<ENV
NEXT_PUBLIC_SUPABASE_URL=$API_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${PUBLISHABLE_KEY:-$ANON_KEY}
NEXT_PUBLIC_SITE_URL=http://localhost:3000
SUPABASE_SECRET_KEY=${SECRET_KEY:-$SERVICE_ROLE_KEY}
REVALIDATE_SECRET=local-revalidate-secret
TRACK_VIEW_SALT=local-view-salt
RATE_LIMIT_SALT=local-rate-limit-salt
ENV
cp apps/web/.env.local apps/admin/.env.local
npm run dev
```

Open http://localhost:3000/platforms.

### Environment variables

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public | RLS-bound publishable key (`sb_publishable_...`); legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is still read as a fallback |
| `NEXT_PUBLIC_SITE_URL` | public | Canonical site origin |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | public | Cloudflare Turnstile site key |
| `SUPABASE_SECRET_KEY` | server only | Secret key (`sb_secret_...`) for analytics, revalidation and privileged operations; legacy `SUPABASE_SERVICE_ROLE_KEY` is still read as a fallback |
| `WEB_URL` | server only | Injected by the Vercel `web` service binding on `admin`; do not set it manually |
| `REVALIDATE_SECRET` | server only | shared secret for `/api/revalidate` |
| `TRACK_VIEW_SALT` | server only | salt for hashed analytics buckets |
| `TURNSTILE_SECRET` | server only | Cloudflare Turnstile secret |
| `SCAN_UPLOAD_URL` | server only | Supabase `scan-upload` function URL used by public submission routes |
| `SCAN_UPLOAD_TOKEN` | server only | bearer token for `scan-upload`; must equal `SUPABASE_SECRET_KEY` |
| `SUBMISSION_SALT` | server only | salt for public submission rate limits |
| `RATE_LIMIT_SALT` | server only | salt for public and CPMS rate-limit buckets |
| `RESEND_API_KEY` | server only | Resend API key for transactional email |
| `RESEND_FROM` | server only | verified Resend sender address |

`DATABASE_URL` is intentionally not part of the app environment. The Next.js
apps use Supabase's HTTP API with the URL and keys above. Migrations, fixtures
and the CI database job connect directly through the Supabase CLI or `psql`
using their own local or CI connection settings.

`SUPABASE_SECRET_KEY` must hold the same secret key value that Supabase exposes
to Edge Functions as `SUPABASE_SECRET_KEYS.default`; the apps and functions share
it for privileged calls. Never prefix `SUPABASE_SECRET_KEY`, `WEB_URL` or
`REVALIDATE_SECRET` with `NEXT_PUBLIC_`. `scripts/check-no-service-role.mjs` fails
CI if either secret key value, the secret variable names, `REVALIDATE_SECRET`, or
`WEB_URL` reach `.next/static`.

## Database and content

The seed creates four categories and seven platform shells, all `draft`, with
only the taglines from the binding prompt. Publish records through CPMS or, for
local testing, apply the fixture:

```bash
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -v ON_ERROR_STOP=1 -f supabase/fixtures/e2e_publish.sql
```

The fixture is test data. It is not loaded by `supabase db reset` and must never
be applied to production.

Public visibility is entirely RLS-driven: `published`, `is_visible`,
`archived_at is null`, `not is_demo`, with published parents for child rows.
A category with no published platforms is hidden from the menu, landing page and
footer.

## CPMS access

Start the admin app with `npm run dev:admin` and open
http://localhost:3001/admin (port 3001; the app uses `/admin` as its base path).
Create the first user in Supabase Auth, then assign `profiles.role` in the SQL
editor:

```sql
update public.profiles set role = 'super_admin' where id = '<auth-user-id>';
```

A null role has no admin access. On first sign-in the app creates a TOTP factor
and shows a QR code; every later sign-in requires the 6-digit code. The app is
auth-gated and sends `noindex` headers; in the Vercel project it is served under
`/admin`. Sign-in and TOTP verification are rate-limited through the
service-role-only `consume_rate_limit` RPC (per IP, per email, per IP+email and
per user) and by Supabase Auth's own limits. Keep `RATE_LIMIT_SALT` set on the
admin service.

## Tests

```bash
npm test                       # Vitest unit tests (filters, graph, JSON-LD)
supabase test db               # pgTAP: 470 assertions
npm run test:e2e               # Playwright + axe
npm run lighthouse             # Lighthouse CI assertions
npm run lint -w @innovasci/admin
npm run typecheck -w @innovasci/admin
npm run build:admin
```

The e2e suite needs the fixture applied and these environment variables loaded
(the same values as `apps/web/.env.local`): `NEXT_PUBLIC_SUPABASE_URL`,
`SUPABASE_SECRET_KEY`, `REVALIDATE_SECRET`.

Current results:

- pgTAP: 470/470 passing.
- Vitest: 18/18 passing.
- Playwright: 77/77 passing, including no-JavaScript filters, dynamic platform
  pipelines with revalidation, cross-template stage isolation, branch sub-site
  routes, launching-soon states, About section order and publishing, unpublished
  exclusion and axe checks.
- Lighthouse (desktop, production build): performance 100, accessibility 100,
  best practices 96, SEO 92–100.

## Revalidation

`/api/revalidate` accepts `POST` with header `x-revalidate-secret` and a JSON
body of `{ "tags": [...], "paths": [...] }`. The Edge Function
`supabase/functions/revalidate-platforms` forwards Database Webhook payloads to
it, adding `platforms`, `nav` and `platform:<slug>` tags.

Deploy the function and create Database Webhooks on `platforms`,
`platform_categories`, `platform_relationships` and the child tables. Set
`REVALIDATE_SECRET` and `SITE_URL` as Edge Function secrets. The Next.js project
must use the same `REVALIDATE_SECRET`.

`supabase/functions/revalidate-about` forwards About CMS changes with the
`about` and `nav` tags and the ten About paths. Create Database Webhooks on
`about_sections`, `about_values`, `about_milestones`, `about_people`,
`about_leadership`, `about_person_publications`, `about_presence`,
`about_impact_metrics`, `about_menu_items` and `about_settings`. The admin
server actions also call `/api/revalidate` directly after each save so the public
site updates without waiting for a webhook.

## Deployment

The root `vercel.json` deploys both apps as services in one Vercel project:

| Service | Root | Public path |
| --- | --- | --- |
| `web` | `apps/web` | `/` (catch-all) |
| `admin` | `apps/admin` | `/admin` and `/admin/*` |

`admin` is mounted under `/admin` with Next.js `basePath`, and it declares a
service binding to `web` that injects `WEB_URL`. Server actions use that bound
URL for `/api/revalidate`; they never use a hard-coded hostname. The binding is
only available at runtime in functions, not during builds or in middleware.

Both services use the root npm lockfile and their own workspace build script:
`installCommand` is `cd ../.. && npm ci --include=dev`, and `buildCommand` is
`cd ../.. && npm run build -w @innovasci/web` or
`cd ../.. && npm run build -w @innovasci/admin`.

- Set the Vercel Project Root Directory to the repository root. Vercel only
  reads the root `vercel.json`, and service `root` paths are relative to it.
- Set the public and server-only variables above on the Vercel project. Set
  `NEXT_PUBLIC_SITE_URL` to the public production origin so canonical URLs and
  CPMS "view public page" links are correct. Do not set `WEB_URL`; the `admin`
  binding injects it at runtime.
- Set Supabase Edge Function secrets with `supabase secrets set`. Revalidation
  uses `SITE_URL` (public web origin) and `REVALIDATE_SECRET`; publish hooks use
  `PUBLIC_APP_URL` (the same public web origin). Other functions read
  `RATE_LIMIT_SALT`, `TRACK_VIEW_SALT`, `RESEND_API_KEY`
  plus `RESEND_FROM`/`NEWSLETTER_FROM`, `SCAN_ENGINE_URL`/`SCAN_ENGINE_TOKEN`,
  `TURNSTILE_SECRET` (or `TURNSTILE_SECRET_KEY`), `ISCF_API_URL`,
  `ISCF_SIGNING_SECRET`, `ISCF_CALLBACK_SECRET`, `ADMIN_ACTION_TOKEN` and
  `CRON_SECRET` as applicable. Supabase injects `SUPABASE_URL`,
  `SUPABASE_PUBLISHABLE_KEYS` and `SUPABASE_SECRET_KEYS` automatically; the
  functions fall back to `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`
  when the new names are absent.
- Apply `supabase/migrations` to the production project and run the seed only if
  the production catalogue should start empty.
- Create the `public-media`, `private-documents`, `cv-uploads` and `submissions`
  buckets (migration `0400_storage.sql` does this when the storage schema is
  present).
- The admin service sends `X-Robots-Tag: noindex, nofollow` and
  `Cache-Control: no-store`, and the public `robots.txt` disallows `/admin`.
- Create admin users in Supabase Auth, then set `profiles.role` to `super_admin`,
  `system_admin` or `content_admin`. A null role has no admin access.
- Keep `auth.mfa.totp` enabled in Supabase. The app refuses CPMS pages and actions
  until the session reaches AAL2.
- Use `vercel dev` locally to run both services together and inject `WEB_URL`.

## Security notes

- RLS is enabled on every public table; anon reads only published, visible,
  non-demo, non-archived rows.
- CPMS requires a TOTP challenge for every role; password-only sessions cannot
  read or mutate admin data.
- Admin sign-in and MFA verification fail closed when the `consume_rate_limit`
  check cannot be performed, so a database error cannot bypass throttling.
- The Supabase secret key is imported only from `@innovasci/db/service` (marked
  `server-only`) and is never used in public render paths. The publishable key is
  the only key that may reach the browser.
- External platform URLs must be HTTPS (database check).
- Analytics stores an aggregate `(platform_id, day, views)` row only.
- Admin roles and approval rules are enforced by database triggers, not only by
  UI controls.
