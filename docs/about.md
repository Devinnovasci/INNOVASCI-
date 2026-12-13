# About module

The About module is a database-driven company identity hub at `/about` plus nine
sub-pages. It follows the same public-render, private-admin and revalidation
patterns as Platforms, Pipelines and Branch sub-sites.

## Routes

- `/about` renders the 18 locked landing sections in this order: `hero`,
  `company_intro`, `mission`, `vision`, `values_grid`, `story_timeline`,
  `what_we_build`, `scientific_ecosystem`, `organization_tree`, `people_grid`,
  `research_teaser`, `technology_teaser`, `global_presence`,
  `partnerships_teaser`, `impact_metrics`, `milestones`, `latest_news`, `cta`.
- `/about/mission`, `/about/story`, `/about/values`, `/about/organization`,
  `/about/leadership`, `/about/team`, `/about/science`, `/about/presence` and
  `/about/impact` render their assigned sections. `/about/awards` is not a route
  and stays 404.
- The About mega menu has four database groups: COMPANY, SCIENCE & INNOVATION,
  PEOPLE & ORGANIZATION, GLOBAL & IMPACT.

Sections render only published, visible, public, non-archived rows inside their
publish window. Missing data produces an honest empty state; it is never
replaced with invented facts.

## Data sources

- `pages`, `seo_meta`, `about_sections`, `about_values`, `about_milestones`,
  `about_people`, `about_person_publications`, `about_leadership`,
  `about_presence`, `about_impact_metrics`, `about_menu_items`,
  `about_settings` and `content_revisions`.
- Organization output is `branch_categories` and `branch_entities`; the About
  page does not retype branch names.
- Science and technology output is `platform_categories`, `platforms` and
  `platform_relationships`; ModelForge and ModelGateway stay standalone platform
  entries and are not nested inside LifeSynthara.
- Research teasers read published RMS departments and projects.
- Latest news reads published Media Insights content.
- Global presence reads only confirmed `about_presence` rows. A row without a
  confirmed location is not rendered.

## Roles

- Content Admin: create and edit drafts, submit for review. Cannot publish,
  approve, edit navigation, SEO or settings, or create custom embeds.
- System Admin: read-only for About content, settings and SEO.
- Super Admin: publish, approve, edit navigation, SEO and settings, restore
  revisions and delete records.

Rules are enforced by RLS and triggers, not only by the admin UI. Every content
save writes a `content_revisions` snapshot. Custom embeds must use an
allow-listed host from `about_settings.embed_hosts`.

## Publishing

`about_publish_validation()` requires a section title or content, consent for people,
sourced metrics and valid navigation routes before publication. The
`publish_scheduled_about_sections()` pg_cron job promotes approved sections whose
`publish_at` has passed. Public RLS also applies the publish window, so a missed
cron run cannot expose a section early or keep it visible late.

## Revalidation

`/api/revalidate` accepts `about` and `nav` tags and the ten About paths. The
`revalidate-about` Edge Function forwards Database Webhook payloads. The admin
server actions call the route directly after each save.

## Checks

- `supabase/tests/0804_about_test.sql` covers schema, RLS, validation, scheduled
  publishing, consent, settings restrictions and revalidation snapshots.
- `apps/web/e2e/about.spec.ts` covers section order, mega-menu link resolution,
  branch equality, JSON-LD, teaser targets, standalone ModelForge/ModelGateway,
  published rendering, hidden route 404 and axe.
