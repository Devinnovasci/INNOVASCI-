# PAGE 05 — BRANCHES (`/branches`) — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, conflict decisions, roles, workflow states and shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 17 sub-master prompts, its five-phase plan and its Vercel + AWS notes (translated to Vercel + Supabase).

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build **Branches**: a dynamic organizational and platform discovery layer, governed by the private **Branches & Platforms Management System (BPMS)** in `apps/admin`. It is never a static directory. The page shows three locked categories and the entities inside them, and it must correctly distinguish InnovaSci's independent, externally launched platforms (ISOU, ISOA) from its built-in internal sub-websites (IIR&D, IAI&ST, Pharmaceuticals, ISA&FS). Super Admin manages categories, entities, routing, launch behavior, media, visibility, content and analytics without a developer. Deliver migrations, RLS, BPMS, the public landing page, mega-menu data, SEO, tests and a README.

## 2. Route(s) & nav

- Public route: `/branches` only (no trailing slash). There is no `/branches/[slug]` page: each entity card resolves to its own destination.
- Nav label: BRANCHES (position 5). The mega-menu/dropdown reads `branch_categories` and `branches` dynamically and must never be limited to today's six entities.
- Internal destinations (built-in sub-websites, built in other prompts; this page only links to them): IIR&D `/research/iird`, InnovaSci Pharmaceuticals `/pharmaceuticals`, ISA&FS `/technology/smart-agriculture-food-safety`, IAI&ST at the route given in its own source prompt, normalized to no trailing slash. The source Branches prompt lists `/technology/pharmaceuticals/` and trailing slashes; per the foundation the route is `/pharmaceuticals` and trailing slashes are dropped. These values live in the `internal_route` column and are Super-Admin editable, never in components.
- External destinations: ISOU and ISOA resolve to their own independent URLs stored in `external_url`. They have no InnovaSci route and Branches never renders their content inline.
- BPMS is NOT public. It lives in `apps/admin` as a module beside CPMS (Platforms) and PMS (Pipelines).

## 3. Locked facts / boundaries

Locked category structure (names editable only via BPMS, seeded exactly, order fixed):
1. EDUCATION. Tagline: "Build knowledge. Develop scientific talent."
2. RESEARCH & DEVELOPMENT. Tagline: "Discover. Research. Validate. Innovate."
3. TECHNOLOGY & COMMERCIALIZATION. Tagline: "Transform innovation into real-world technologies and products."

The branches (entities), exactly five internal-or-external destinations plus the external pair, as in the source's six known entities:

| Entity | Short | Category | entity_type | destination_type |
|---|---|---|---|---|
| InnovaSci Open University | ISOU | Education | PLATFORM | EXTERNAL |
| InnovaSci Open Academy | ISOA | Education | PLATFORM | EXTERNAL |
| InnovaSci Institute of Research & Development | IIR&D | Research & Development | INSTITUTE | INTERNAL |
| InnovaSci AI & Scientific Technologies | IAI&ST | Technology & Commercialization | DIVISION | INTERNAL |
| InnovaSci Pharmaceuticals | IP | Technology & Commercialization | DIVISION | INTERNAL |
| InnovaSci Smart Agriculture & Food Safety | ISA&FS | Technology & Commercialization | DIVISION | INTERNAL |

Four internal built-in sub-websites (IIR&D, Pharmaceuticals, ISA&FS, IAI&ST) and two external independent platforms (ISOU, ISOA). This table is the seed (structure only) and the acceptance fixture. It is illustrative of the data, never hard-coded in components.

Hard rules:
- **INTERNAL vs EXTERNAL is the single most important rule.** ISOU and ISOA are independent platforms with `destination_type = EXTERNAL` and external launch. IIR&D, IAI&ST, Pharmaceuticals and ISA&FS are built-in sub-websites with `destination_type = INTERNAL` and internal navigation. Never treat ISOU/ISOA as built-in, and never treat the four internal entities as external.
- Behavior is read from the `destination_type` field. Never hard-code destination, icon (`↗` external, `→` internal), launch behavior or label per entity name or per category.
- `entity_type` ∈ {BRANCH, INSTITUTE, PLATFORM, DIVISION} and `destination_type` ∈ {INTERNAL, EXTERNAL} are independent fields. Do not infer one from the other or from the category (a future Education entity could be an INSTITUTE with INTERNAL routing).
- **ISCF, LabSynape and any other shared scientific infrastructure platform are NEVER branches.** They belong to Platforms (`/platforms`) and must never appear under `/branches`. A DB trigger rejects linking a row of `platforms` as a branch; there is no FK from `branches` to `platforms`.
- Do not bind the model to exactly two Education entities or exactly three Technology & Commercialization entities. Super Admin can add a seventh entity to any category, or a fourth category, with zero frontend change.
- Do not duplicate a linked entity's content (IIR&D departments, labs, etc.) here. Cards are discovery/launch only. Cross-link, never copy.
- Per foundation decision 1, IAI&ST commercializes advanced-materials products only. Any IAI&ST card copy comes from the BPMS row. Do not write AI-model or API wording.
- Branches = who we are; Platforms = what we have built; Technology = models, APIs and software we develop; Labs = where experiments happen.
- `ISOU`/`ISOA` launch statuses and URLs are entered only by Super Admin.

## 4. Page sections (`/branches`), in locked order

| # | Section | Data source |
|---|---|---|
| 01 | HERO: "Our Branches" / "Explore the education, research, technology, and commercialization ecosystem of InnovaSci AI Labs." (sample text; stored as CMS copy, not hard-coded) | `pages` / `page_sections` (type `hero`) |
| 02 | EDUCATION (category intro + entity cards) | `branch_categories`, `branches` |
| 03 | RESEARCH & DEVELOPMENT | same |
| 04 | TECHNOLOGY & COMMERCIALIZATION | same |
| 05 | CTA (optional links to `/platforms`, `/collaborations`, `/contact`) | `page_sections` |

One section per published category in `display_order`, so a fourth category renders automatically. Card contents (from `branches`): logo, thumbnail, name, short_name (acronym), platform/entity type label, tagline or short_description, status badge, and a CTA. External card CTA, e.g. "Open InnovaSci Open University ↗" (new tab by default); internal card CTA, e.g. "Explore IIR&D →" (same tab by default). Both CTA text and behavior are data. `key_focus` areas may render as chips if present. The mega-menu mirrors these groups.

## 5. Supabase schema (Branches-owned; this migration is the canonical owner of the foundation's `branches`)

```sql
-- supabase/migrations/0500_branches.sql
create type public.branch_entity_type as enum ('BRANCH','INSTITUTE','PLATFORM','DIVISION');
create type public.branch_destination as enum ('INTERNAL','EXTERNAL');
create type public.launch_behavior as enum ('same_tab','new_tab');

create table public.branch_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, tagline text, description text,
  display_order int not null, is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(), created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id)
);
create unique index branch_categories_order_uq on public.branch_categories(display_order) where archived_at is null;

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, short_name text,
  category_id uuid references public.branch_categories(id),
  entity_type public.branch_entity_type not null,
  destination_type public.branch_destination not null,
  internal_route text check (internal_route is null or internal_route ~ '^/[a-z0-9/-]*[a-z0-9]$'),
  external_url text check (external_url is null or external_url ~ '^https://'),
  launch_behavior public.launch_behavior not null default 'same_tab',
  logo_id uuid references public.media_assets(id), thumbnail_id uuid references public.media_assets(id),
  tagline text, short_description text, long_description text,
  key_focus text[] not null default '{}',
  cta_label text,
  featured boolean not null default false, display_order int not null default 0,
  is_visible boolean not null default true, is_demo boolean not null default false,
  external_url_checked_at timestamptz, external_url_ok boolean,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(), created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id),
  check (status <> 'published' or category_id is not null),
  check (destination_type <> 'INTERNAL' or (internal_route is not null and external_url is null)),
  check (destination_type <> 'EXTERNAL' or (external_url is not null and internal_route is null))
);
create index branches_category_idx on public.branches(category_id, display_order) where archived_at is null;
create index branches_status_idx on public.branches(status, is_visible);

create table public.branch_media (            -- brand assets beyond logo/thumbnail
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  media_id uuid not null references public.media_assets(id),
  kind text not null check (kind in ('brand_asset','gallery')),
  display_order int not null default 0
);

create table public.branch_events (            -- privacy-safe analytics (no IP, no user id)
  id bigint generated always as identity primary key,
  branch_id uuid not null references public.branches(id) on delete cascade,
  day date not null default current_date,
  event text not null check (event in ('view','click','external_redirect')),
  count int not null default 0,
  unique (branch_id, day, event)
);
```

- Triggers: `branches_guard()` (before insert/update) rejects publishing without a published category; rejects a published INTERNAL row whose `internal_route` is not an existing route in `routes_registry` (or flags it for review if the sub-site is not yet deployed; behavior: allow publish only when Super Admin ticks an explicit override recorded in `audit_log`); rejects a slug or short_name matching `iscf` or `labsynape` (case-insensitive) with a clear error; forces `external_url` HTTPS. Slug immutable after publish. Generic `set_updated_at`, `audit_log` and revision-snapshot triggers.
- Seed (structure only, all `draft`): the three categories and the six entity rows with name, short_name, category, entity_type, destination_type and internal_route (internal ones only). Do NOT seed external URLs, descriptions, logos or thumbnails: Super Admin enters them. A published ISOU/ISOA row without `external_url` is impossible by the check constraint.

## 6. RLS policies

RLS enabled on all tables.
```sql
create policy bcat_public on public.branch_categories for select to anon, authenticated
  using (status='published' and is_visible and archived_at is null);
create policy br_public on public.branches for select to anon, authenticated
  using (status='published' and is_visible and archived_at is null and not is_demo
         and exists (select 1 from public.branch_categories c where c.id=category_id and c.status='published'));
create policy br_admin_read on public.branches for select to authenticated using (public.is_admin());
create policy br_insert on public.branches for insert to authenticated
  with check (public.is_super_admin());
create policy br_update on public.branches for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
-- branch_media: public select only when parent branch is published; writes Super Admin or Content Admin (media only)
-- branch_events: no anon policy at all; writes only via service-role Route Handler; select for admins
```
- Super-Admin-only columns (enforced by a column-level trigger, not UI): `category_id`, `slug`, `entity_type`, `destination_type`, `internal_route`, `external_url`, `launch_behavior`, `featured`, `display_order`, `is_visible`, and status transitions to `approved/published/archived`. This implements the source's rule that category creation, `destination_type` changes and external URL changes are Super-Admin-gated.
- Content Admin: may edit name, short_name, tagline, short_description, long_description, key_focus, cta_label, logo and thumbnail as drafts, and submit for review. System Admin: technical BPMS config only (cache/revalidation, media health, link-check jobs); no content or routing edits. `branch_categories` is writable by Super Admin only.

## 7. Admin module (BPMS, `apps/admin`)

BPMS tree: Dashboard · Categories (Education, Research & Development, Technology & Commercialization) · Organizations (Built-in: IIR&D, IAI&ST, IP, ISA&FS; Independent Platforms: ISOU, ISOA) · Media (Logos, Thumbnails, Brand Assets) · Links & Routing (Internal Routes, External URLs, Domain Management) · Visibility (Active/Inactive, Published/Draft, Featured, Display Order) · Content (Names, Descriptions, Taglines, Key Focus Areas) · Analytics (Views, Clicks, External Redirects, Popular Platforms).
- Registry entry form fields (source example): Name, Category, Acronym, Type, Logo, Thumbnail, Short Description, External URL, Status, Featured, Display Order, Open Mode (launch behavior). Inline validation that INTERNAL requires a route and EXTERNAL requires an HTTPS URL.
- **Super Admin:** full CRUD on categories and entities, routing, launch behavior, visibility, ordering (drag with keyboard alternative), publish. Adds a seventh entity or a fourth category through BPMS alone. Runs "Validate external URL" (HEAD request through the `check-external-url` Edge Function) before publish; unreachable URLs show a warning, publication is allowed only with explicit confirmation logged in the audit.
- **System Admin:** link-check scheduler config, cache/revalidation, media storage health, analytics export. No entity edits.
- **Content Admin:** copy and media as drafts, submit for review. Cannot touch category, `destination_type`, routes or URLs.
- Revisions with rollback and an audit viewer (every publish, routing change and category change is logged).

## 8. Public components & behaviors

- `<BranchesMegaMenu>` and `<CategorySection>`: built from the DB.
- `<BranchCard>`: logo, thumbnail, name, acronym, type label, description, status badge, CTA. A single `<LaunchLink>` component decides everything from `destination_type` and `launch_behavior`: INTERNAL renders a Next.js `<Link href={internal_route}>` with the `→` icon; EXTERNAL renders `<a href={external_url} target=... rel="noopener noreferrer">` with the `↗` icon, plus visually-hidden text "opens in a new tab" when `new_tab` and an `aria-label` that names the external destination. No per-entity conditionals.
- Click tracking: a client beacon to `/api/track-branch` (event `click` or `external_redirect`). The link works without JavaScript.
- Empty states: a category with no published entity is hidden from anon visitors. If NO entity is published, render "Branches will be published soon" (an honest message, never a placeholder card that looks like a real platform).
- Cards use the on-dark logo variants on dark sections. Responsive grid: 2 columns for Education, a single wide card for one-entity categories, 3 for Technology & Commercialization, adapting by count, not by name.

## 9. Edge Functions / server logic

- `revalidate-branches`: Database Webhook on `branch_categories`, `branches` and `branch_media` → `/api/revalidate` (tags `branches`, `nav`).
- `check-external-url`: authenticated Super Admin only, validates HTTPS, performs a HEAD/GET with a timeout, and writes `external_url_ok`/`external_url_checked_at`. A pg_cron job re-checks published external URLs weekly and notifies Super Admin on failure. It never unpublishes automatically.
- Route Handler `/api/track-branch` (service role, rate-limited, no personal data) upserts `branch_events`.
- A view `v_public_branches` joins category, thumbnail and logo storage paths so public queries are a single read.

## 10. SEO + JSON-LD

Page SEO fields from `seo_meta`; per-entity SEO in BPMS (title, description, OG image) used for the card alt text and OG fallback. Landing: `CollectionPage` + `ItemList` of published entities (internal: `Organization`/`ResearchOrganization` item with `url` to the internal route; external: `Organization` with `url` to the external URL), plus `BreadcrumbList`. Emit only fields backed by a BPMS row. No ratings, offers or invented addresses. Sitemap lists `/branches` only (cards are not pages). Internal routes are listed by their own pages.

## 11. Security / compliance

MFA for admins; RLS on every table; server-side authorization on every BPMS write. `rel="noopener noreferrer"` on all EXTERNAL links, enforced in `<LaunchLink>` and tested. External URLs must be HTTPS and validated before publish; domain allow-list managed in BPMS Domain Management. Uploads validated for MIME and size (SVG sanitized). Rich text sanitized. Analytics store no personal data. Audit log append-only.

## 12. No-fabrication / empty states

Never invent entity names, descriptions, external URLs, logos or statuses. Every entity on the live page traces to a BPMS record. The reference table above is structural seed only. A category with no confirmed entity is hidden or shows an honest empty state. Demo rows are `is_demo=true` and excluded from production by RLS.

## 13. Acceptance checklist

- [ ] `/branches` renders the three locked categories and, once published, the six entities, entirely from BPMS data (Education 2, R&D 1, Technology & Commercialization 3).
- [ ] ISOU and ISOA cards open their `external_url` per launch behavior with `↗`, `rel="noopener noreferrer"` and an announced "opens in a new tab"; their content is never rendered inline.
- [ ] IIR&D, IAI&ST, Pharmaceuticals and ISA&FS cards navigate internally to their `internal_route` values with `→`.
- [ ] Icon, CTA and behavior derive from `destination_type`/`launch_behavior`; grep finds no entity name in conditional logic.
- [ ] ISCF and LabSynape do not appear in the hierarchy; inserting them as a branch is rejected by the trigger (test).
- [ ] A seventh entity and a fourth category are added via BPMS with zero code changes.
- [ ] Content Admin cannot change category, `destination_type`, routes or URLs (pgTAP). System Admin cannot edit content. Anon cannot read drafts, demo rows or analytics.
- [ ] External URL validation and audit entries exist for publish, routing and category changes.
- [ ] Unpublished entities are absent from the page, menu, JSON-LD and API.
- [ ] Lighthouse ≥ 90 and a11y ≥ 95; keyboard and screen-reader test pass.

## 14. Anti-patterns (do not do)

- Do not hard-code entities, categories, routes, URLs, icons or launch behavior in components.
- Do not treat ISOU/ISOA as built-in or IIR&D/IAI&ST/IP/ISA&FS as external.
- Do not add ISCF, LabSynape or other shared infrastructure under Branches.
- Do not bind the schema or layout to six entities or to two/three per category.
- Do not duplicate IIR&D or other sub-site content on this page; do not embed ISOU/ISOA content.
- Do not let Content Admin change routing, URLs or `destination_type`.
- Do not seed invented URLs or descriptions, and do not show placeholder cards.
- Do not use the service role in public render paths, and do not skip RLS.
