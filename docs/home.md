# PAGE_01 — Home

The public Home page is `/` and renders the locked thirteen-section sequence
from `page_sections` for the `home` page. It reads published data only and
never fabricates scientific, organizational or publication facts.

## Owned data

Home owns only its chrome and pointers:

- `nav_items` — the twelve locked navigation labels and order. Labels, routes,
  positions and deletion are guarded; a Super Admin may hide an item.
- `footer_groups` / `footer_links` — DB-driven footer copy, ordering and
  references to platforms, branches or pipelines.
- `home_teasers` — headline/CTA overrides and selection metadata. Seeded rows
  are draft and contain no invented claims.
- `home_featured_items` — manual pointers, validated against published owning
  rows at write time.
- `home_metric_sources` — registry of the RPCs Home consumes.

Scientific content stays in its owning module and is read through the public
views/RPCs: `public_pipeline_summary`, `public_featured_benchmarks`,
`public_latest_media`, `public_featured_collaborations`,
`public_latest_announcement`, `public_collaboration_partner_count` and
`public_careers_counts`.

## Locked order

1. `hero`
2. `about_teaser`
3. `ecosystem`
4. `platforms_teaser`
5. `pipelines_teaser`
6. `branches_teaser`
7. `research_teaser`
8. `benchmarks_teaser`
9. `media_teaser`
10. `collaborations_teaser`
11. `investors_teaser`
12. `careers_teaser`
13. `contact_cta`

`apps/web/app/page.tsx` maps the database rows through this order. The Section
Builder may hide a row by unpublishing it, but it cannot reorder the sequence.

## Roles

- Content Admin: edits hero copy, teaser headlines/CTAs, footer copy and
  featured pointers; saves drafts or submits for review. Cannot publish, edit
  navigation or metric sources.
- Super Admin: publishes/approves sections, teasers and footer groups; hides
  navigation items; edits metric sources; restores revisions. Content Admin
  links and featured pointers are limited to draft/in-review parents.
- System Admin: read-only for copy; sees RPC health and technical settings.
- Anonymous: sees published, visible, non-archived rows only.

## Caching and revalidation

`apps/web/lib/home.ts` uses `unstable_cache` with tags `home`, `nav` and
`footer` plus the source module tags. The admin actions revalidate `/` locally
and call `/api/revalidate`; `supabase/functions/revalidate-home` forwards
database webhooks with the same tags and path.

## Admin

The CPMS module is `/home` in `apps/admin`. It provides Home Sections, Teasers,
Footer (including platform-category grouping), Featured Picker, Metric
Sources/RPC health, Revisions and a public preview link. The public footer always
renders the published `platform_categories` grouping alongside published footer
groups.

Metadata uses `seo_meta` for title, description and the Open Graph image; JSON-LD
only includes the logo and social `sameAs` URLs that come from published rows.

## Tests

- `supabase/tests/0819_home_test.sql` — structure, locked seed, RLS, role
  boundaries, navigation guards, footer publication and featured-pointer
  validation.
- `apps/web/e2e/home.spec.ts` — locked section order, locked nav labels,
  keyboard mega-menu, JSON-LD and published data rendering.
- Lighthouse already includes `http://localhost:3000/`.
