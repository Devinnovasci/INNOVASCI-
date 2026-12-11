# PAGE 06 — RESEARCH (`/research`) — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, conflict decisions, roles, workflow states and shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 23 sub-master prompts, its six-phase plan and its Vercel + AWS notes (translated to Vercel + Supabase).

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build **Research**: the global research navigation hub at `/research`. It is a governed landing and aggregation layer over the IIR&D **Research Management System (RMS)**. It presents InnovaSci's research organization (departments, laboratories, programs, projects, researchers, publications, scientific resources, technology and innovation, IP, partnerships, opportunities, impact) by READING, once, from the RMS tables that also power the full IIR&D sub-website at `/research/iird`. It is NOT a second content-management system. The only things this page owns are a thin **Research Hub Management** module (hero, overview, featured selection, impact display configuration, SEO, navigation, visibility) and the Laboratory → Platform link. Deliver migrations (additive only), read views, RLS, the hub module, the public hub and its aggregated list routes, SEO, tests and a README.

## 2. Route(s) & nav

- Nav label: RESEARCH (position 6). Clicking it goes to `/research`, never directly to `/research/iird`. The IIR&D sub-website at `/research/iird` is built by the IIR&D prompt. `/research` is the hub and IIR&D is its currently only featured institute.
- Hub routes (no trailing slash), all aggregated list/teaser pages that link OUT to IIR&D detail pages:
  `/research`, `/research/departments`, `/research/laboratories`, `/research/programs`, `/research/projects`, `/research/researchers`, `/research/publications` (searchable), `/research/resources`, `/research/ip`, `/research/partnerships` (teaser, links to `/collaborations`), `/research/opportunities` (teaser, links to `/careers`), `/research/impact`.
- Detail pages (department, laboratory, program, project, researcher, publication) are owned exclusively by `/research/iird/...` (e.g. `/research/iird/departments/[department-slug]`, `/research/iird/laboratories/[lab-slug]`, `/research/iird/projects/[project-slug]`, `/research/iird/researchers/[researcher-slug]`, institute About at `/research/iird/about`). Hub teasers link there. Never create duplicate detail pages under `/research/`.
- The Research Hub Management module is not public; it lives in `apps/admin`.

## 3. Locked facts / boundaries

- **No duplicate content system (single most important rule).** `/research` MUST NOT maintain its own Department, Laboratory, ResearchProgram, ResearchProject, Researcher, Publication, Patent/IP, Partnership or ScientificResource records. It reads them from RMS. **Publications are read from the RMS `publications` table** (foundation core table), never copied. The only new database objects are: the nullable `laboratories.platform_id` column, the `laboratory_platforms` join table and `research_hub_content` (plus read-only views and a materialized counts view). Verify in a migration test that no other new base table exists.
- **Extensibility:** `/research` must be able to feature a future second research institute as another featured institute block without restructuring. Today `featured_institute` always resolves to IIR&D. Model it with a nullable `institute_id` / slug config value, not hard-coded.
- **Department → Laboratory → Platform (locked correction).** Wrong: Department → Platform. Right: IIR&D → Department → Laboratory → Uses Platform. A Laboratory is a research environment that USES a platform; it is never the platform. A Department never links to a Platform directly, skipping the Laboratory. This relationship is stored once (`laboratories.platform_id` and `laboratory_platforms`) referencing Platforms (CPMS) and is read by both `/research` and `/platforms/[slug]` ("used by"). It is never re-entered as text.
- **Terminology (locked):** Department = organizational scientific unit; Laboratory = research environment; Platform = technology system; ModelForge = model development platform (build, train, fine-tune, adapt, evaluate, validate, register, deploy); ModelGateway = model access/integration/serving gateway (access, routing, API access, authentication, version selection, inference, monitoring, governance); LabSynape = autonomous laboratory orchestration platform.
- **The AI Laboratory is the research/building environment; ModelForge and ModelGateway are shared platforms it uses.** Never depict the AI Laboratory as being either platform, and never conflate ModelForge with ModelGateway.
- **Current structure (seed target; real data lives in RMS):** 3 departments and 5 laboratories.
  - Department of AI-Powered Drug Discovery & Precision Medicine: LifeSynthara Dry Laboratory → uses LifeSynthara™; LifeSynthara Wet Autonomous Laboratory → uses LabSynape.
  - Department of Smart Agriculture & Food Systems: AgriIntelliX Dry Laboratory → uses AgriIntelliX™; AgriIntelliX Wet Autonomous Laboratory → uses LabSynape.
  - Department of AI & Scientific Technology (singular, foundation decision 3): AI Laboratory → uses ModelForge™ and ModelGateway™.
  - Laboratory grouping by domain: LIFE SCIENCES (LifeSynthara Dry, LifeSynthara Wet Autonomous), AGRICULTURE & FOOD SYSTEMS (AgriIntelliX Dry, AgriIntelliX Wet Autonomous), AI & SCIENTIFIC TECHNOLOGIES (AI Laboratory). This communicates InnovaSci has 5 laboratories, not merely "4 or 5 platforms". LifeSynthara Dry Lab is NOT the LifeSynthara platform.
- **Naming conflict resolved:** the source flags "AI & Scientific Technolog{y/ies}". Per foundation decision 3, the research department is "AI & Scientific Technology" (singular); the branch is "AI & Scientific Technologies" (plural). Department names are read from RMS and never retyped.
- `ResearchProgram` (scientific research program) is a different entity from the Pipelines page's commercialization-track `Program`. Do not conflate or join them.
- Per foundation decision 2, Technology Laboratory platforms are Materia42™ and LabSynape. Never mention MateriaX or Materon.OS.
- Cross-link, never duplicate: Technology & Innovation teasers link to Platforms/Technology pages and IIR&D sections; Partnerships links to `/collaborations`; Opportunities links to `/careers` and IIR&D Careers. IP is shown with business-asset framing only (patent, application, licensed/proprietary technology, disclosure) with no unpublished technical detail.
- Boundaries: Branches = organizational units; Research = what we research and how R&D operates; Platforms = technology built; Technology = models, APIs, software; Pipelines = programs through defined stages; Labs = where research executes.
- Research Impact numbers are live RMS-derived aggregates only. Never hard-coded, estimated or placeholder.

## 4. Page sections (`/research`), in locked order

| # | Section | Data source |
|---|---|---|
| 01 | HERO ("RESEARCH & DEVELOPMENT"; statement; CTAs "Explore IIR&D" → `/research/iird`, "Explore Research Programs" → `/research/programs`; sample copy only, CMS-managed) | `research_hub_content` (`hero`) |
| 02 | RESEARCH OVERVIEW (narrative) | `research_hub_content` (`overview`) |
| 03 | IIR&D INSTITUTE IDENTITY BLOCK: teaser of Mission, Research Vision, Research Strategy, Scientific Domains, Departments (count/teaser), Laboratories (count/teaser), Research Programs (teaser), Research Infrastructure, Researchers (count), Publications (count), Partnerships (teaser), Technology Development (teaser), IP (teaser), Scientific Impact (teaser). Full detail at `/research/iird/about`. | IIR&D About record + counts (read) |
| 04 | RESEARCH DEPARTMENTS (cards: Overview, Research Areas, Programs count, Scientists count, Publications count, Laboratories list) | `departments` + counts |
| 05 | LABORATORIES grouped by domain; each card shows "Uses" platform chip(s) | `laboratories`, `laboratory_platforms`, `platforms` |
| 06 | RESEARCH PROGRAMS | `research_programs` |
| 07 | RESEARCH PROJECTS (filters Active, Completed, Collaborative, Translational, Flagship; status lifecycle Proposed → Approved → Active → Validation → Completed → Transferred/Published/Commercialized is RMS-owned) | `research_projects` |
| 08 | RESEARCHERS & SCIENTISTS (Scientists, Research Engineers, AI Researchers, Computational Scientists, Laboratory Scientists, Research Fellows, Research Leadership) | `researchers` |
| 09 | PUBLICATIONS (searchable: Peer-Reviewed Papers, Preprints, Conference Papers, Posters, Technical Reports, White Papers, Research Briefs; filters Department, Laboratory, Research Area, Year, Publication Type, Author; options generated from data) | `publications` |
| 10 | SCIENTIFIC RESOURCES (Datasets, Benchmark Datasets, Scientific Benchmarks, Research Tools, Protocols, Computational Resources, Open Scientific Resources) | `scientific_resources` (extended type values + access level) |
| 11 | TECHNOLOGY & INNOVATION (Scientific Technologies, AI Models, Research Software, Algorithms, Platforms, Prototypes, Technology Transfer; teasers cross-linking) | RMS technology items + `platforms` FK |
| 12 | INTELLECTUAL PROPERTY (Patents, Patent Applications, Licensed Technologies, Proprietary Technologies, Technology Disclosures) | `patents_ip` (published only) |
| 13 | RESEARCH PARTNERSHIPS (Universities, Research Institutes, Pharmaceutical Companies, Technology Companies, Government/Public Institutions, NGOs/Development Partners, International Collaborations; CTA "Collaborate With IIR&D →") | `partnerships` (published only), link `/collaborations` |
| 14 | RESEARCH OPPORTUNITIES (Research Positions, Fellowships, Internships, Visiting Researchers, Student Research, Collaborative Research, Academic Partnerships) | cross-link to `/careers` and IIR&D Careers |
| 15 | RESEARCH IMPACT (Publications, Discoveries, Technologies, Patents, Research Outputs, Scientific Collaborations, Real-World Applications; metrics: Research Projects, Publications, Researchers, Collaborations, Patents, Technologies, Laboratories) | `mv_research_impact` (live counts) |
| 16 | CTA | `research_hub_content` (`cta`) |

Featured items in sections 04–09 come from `research_hub_content` selections (IDs into existing RMS rows). If none are selected, show the most recent published rows by RMS ordering.

## 5. Supabase DDL (additive; extends RMS)

RMS base tables (`departments`, `laboratories`, `research_programs`, `research_projects`, `researchers`, `publications`, `scientific_resources`, `patents_ip`, `partnerships`) are created by the IIR&D migration. If the IIR&D migration is absent, fail the CI migration check with a clear message. Do not create stubs for them.

```sql
-- supabase/migrations/0600_research_hub.sql
alter table public.laboratories
  add column if not exists platform_id uuid references public.platforms(id) on delete set null;
create index if not exists laboratories_platform_idx on public.laboratories(platform_id);

create table public.laboratory_platforms (          -- labs using several platforms (e.g. AI Laboratory)
  id uuid primary key default gen_random_uuid(),
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete cascade,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(), created_by uuid references public.profiles(id),
  unique (laboratory_id, platform_id)
);
create index lab_platforms_platform_idx on public.laboratory_platforms(platform_id);

create type public.research_hub_section as enum
  ('hero','overview','institute','impact','cta','navigation');

create table public.research_hub_content (
  id uuid primary key default gen_random_uuid(),
  section_key public.research_hub_section not null,
  content jsonb not null default '{}',                -- headline, statement, CTA labels/links
  featured_institute_id uuid,                         -- nullable; resolves to IIR&D today (no FK until an institutes table exists)
  featured_department_ids uuid[] not null default '{}',
  featured_laboratory_ids uuid[] not null default '{}',
  featured_program_ids uuid[] not null default '{}',
  featured_project_ids uuid[] not null default '{}',
  featured_publication_ids uuid[] not null default '{}',
  featured_researcher_ids uuid[] not null default '{}',
  impact_config jsonb not null default '{}',          -- which metrics to display + labels only, never numbers
  is_visible boolean not null default true, display_order int not null default 0,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(), created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id)
);
create unique index research_hub_section_uq on public.research_hub_content(section_key) where archived_at is null;
```

- Trigger `research_hub_validate_featured()`: every UUID in each `featured_*_ids` array must exist as a published row in its RMS table, otherwise reject. A cleanup trigger on RMS deletes/archives removes dangling IDs.
- Trigger `laboratory_platform_guard()`: rejects `laboratories.platform_id` or a `laboratory_platforms` row that points at a non-platform; a CHECK-by-trigger forbids any column or table linking `departments` directly to `platforms` (no `department_platforms` table may exist; migration test asserts this).
- Additive scientific-resource values: `alter type ... add value if not exists` for `benchmark_dataset` and `scientific_benchmark` on the RMS resource type, and an `access_level` value `open`, only if those enums exist in the IIR&D migration (otherwise a documented no-op).
- Read views (security invoker; the only way public pages read RMS), all filtered to published, non-archived, non-demo rows: `v_research_departments` (with counts of programs, researchers, publications, laboratories), `v_research_laboratories` (lab + domain group + `platforms` array via `platform_id` and `laboratory_platforms`), `v_research_programs`, `v_research_projects`, `v_research_researchers`, `v_research_publications` (with generated `search_vector` tsvector index on the underlying table if absent), `v_research_resources`, `v_research_ip`, `v_research_partnerships`.
- `mv_research_impact`: materialized view of live counts (published projects, publications, researchers, partnerships, patents, technologies, laboratories, collaborations). Refreshed by pg_cron every 15 minutes and by the revalidation hook. No literal number appears in any migration or seed.
- Seed (structure only, all `draft`): one `research_hub_content` row per section_key with empty content, and no RMS rows (RMS owns them). Do not seed departments, labs or impact numbers.

## 6. RLS policies

RLS enabled on the three new tables.
```sql
create policy rh_public on public.research_hub_content for select to anon, authenticated
  using (status='published' and is_visible and archived_at is null);
create policy rh_admin_read on public.research_hub_content for select to authenticated using (public.is_admin());
create policy rh_write on public.research_hub_content for all to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
create policy labplat_public on public.laboratory_platforms for select to anon, authenticated using (
  status='published'
  and exists (select 1 from public.laboratories l where l.id=laboratory_id and l.status='published')
  and exists (select 1 from public.platforms p where p.id=platform_id and p.status='published'));
create policy labplat_write on public.laboratory_platforms for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
```
- Public views use `security_invoker` so RMS table policies (published only, not demo) apply. Do not grant anon access to RMS base tables beyond their own published policies.
- Hub editing permissions: Content Admin edits hero, overview, featured selection and SEO as drafts; the sensitive step (publish) is Super Admin. `featured_institute_id` and `laboratory_platforms`/`laboratories.platform_id` are Super-Admin-only (column trigger). Editing underlying RMS content stays exactly as the IIR&D prompt defines; this page grants no new RMS write permission.

## 7. Admin module (Research Hub Management, `apps/admin`)

A thin module beside the RMS editors: Research Overview (narrative), Hero, Featured Institute selection (today IIR&D), Featured Departments/Laboratories/Programs/Projects/Publications/Researchers (pickers that read existing RMS rows, selection only), Research Impact display configuration (choose metrics and labels), Navigation, SEO, Visibility, Analytics. A Laboratory ↔ Platform linking screen (also reachable from the RMS laboratory editor) uses a platform picker over `platforms` and enforces the three-level rule visually (department → laboratory → platform).
- **Super Admin:** everything, publish, laboratory-platform links, featured institute.
- **System Admin:** cache/revalidation, materialized view refresh status, index health. No content edits.
- **Content Admin:** hero, overview, featured selections and SEO as drafts; submit for review.
- There is NO Departments/Laboratories/Programs editor here. Link out to the RMS editors.
- Revisions with rollback and audit viewer, using the shared pattern.

## 8. Public components & behaviors

- `<ResearchHero>`, `<InstituteIdentityBlock>` (teaser from IIR&D About + counts), `<DepartmentCard>`, `<LaboratoryGroup>` (by domain; domain is an RMS field), `<LabPlatformChip>` ("Uses ModelForge™"), `<ProgramGrid>`, `<ProjectList>` with status filters, `<ResearcherCard>`, `<PublicationSearch>`, `<ResourceList>`, `<IpTeaser>`, `<PartnershipTeaser>`, `<OpportunitiesTeaser>`, `<ImpactCounters>`.
- `<PublicationSearch>`: URL query params, Postgres full-text through RPC `search_research_publications(q, department, laboratory, area, year, type, author)` (security invoker, reads `v_research_publications`). Filter option lists are generated from data, never hard-coded. Works without JS as a plain GET form.
- `<ImpactCounters>`: renders only values from `mv_research_impact` for metrics enabled in `impact_config`; a metric with value 0 or no data is hidden unless Super Admin enables "show zero".
- Every teaser links to the RMS-owned detail page under `/research/iird/...` and to the platform page `/platforms/<slug>` for "Uses" chips. Platform wording is not copied.
- Empty states: each section with no published rows is hidden for anon; the page shows "Research content will be published soon" if all are empty. Publications search: "No publications match your filters" with reset.
- Future institutes: the identity block iterates over featured institutes; today it renders one.

## 9. Edge Functions / server logic

- `revalidate-research`: Database Webhook on RMS tables listed above, `laboratory_platforms`, `research_hub_content`, `platforms` → `/api/revalidate` (tags `research`, `research:<type>`, `platforms`).
- pg_cron `refresh_mv_research_impact` every 15 minutes.
- RPC `search_research_publications` as above. Aggregated list routes paginate server-side (keyset) over the views.
- Route Handler `/api/track-view` (rate-limited, no personal data) for hub analytics.

## 10. SEO + JSON-LD

Hub-level SEO managed in Research Hub Management; detail-page SEO belongs to RMS/IIR&D. `/research`: `CollectionPage` with `ItemList` of featured departments/laboratories, `BreadcrumbList`, and an `Organization` reference to IIR&D by `@id` from published data. `/research/publications`: `CollectionPage` with `ItemList` of `ScholarlyArticle` entries only for rows with real DOI/URL data. Do not emit ratings, invented metrics or `Dataset` items unless a published RMS resource row exists. Sitemap lists hub routes and published list routes only. Detail pages are sitemapped by IIR&D.

## 11. Security / compliance

MFA for admins; RLS on every new table; views are security invoker; the service role is not used in public render paths. Server-side authorization on hub writes. IP shown only with the business-asset framing and published flag; no confidential or unpublished technical detail. Researcher personal data (ORCID, professional links, biography) is shown only where the RMS record is published and consented. Rich text sanitized. Analytics store no personal data.

## 12. No-fabrication / empty states

Never invent departments, laboratories, programs, projects, researchers, publications, patents, partnerships or impact numbers. Every count is a live aggregate from the materialized view. Seed contains structure only. If RMS has no published rows, honest empty states render. The 3-department and 5-laboratory structure is the expected target data, not hard-coded content.

## 13. Acceptance checklist

- [ ] `/research` renders all locked sections in the locked order entirely from RMS and hub data; no duplicated records exist.
- [ ] A migration test proves the only new base tables are `laboratory_platforms` and `research_hub_content`, plus the `laboratories.platform_id` column.
- [ ] With RMS data present, 3 departments and 5 laboratories appear, laboratories grouped by domain, each laboratory linked to its platform(s). No department links directly to a platform.
- [ ] The AI Laboratory shows "Uses ModelForge™" and "Uses ModelGateway™" chips and is never styled as a platform.
- [ ] The department appears as "AI & Scientific Technology"; no "Technologies" variant on this page.
- [ ] Publications are read from the RMS `publications` view; search and filters use data-driven options; results only published rows.
- [ ] Research Impact shows only live counts; pgTAP/e2e asserts no literal numbers in the DB seed or component code.
- [ ] Teasers link to `/research/iird/...` details, `/collaborations`, `/careers` and `/platforms/<slug>`; no detail pages exist under `/research/` other than the listed aggregates.
- [ ] Content Admin cannot publish or change laboratory-platform links; System Admin cannot edit content; anon cannot read drafts or demo rows.
- [ ] Publishing or unpublishing RMS rows updates the hub after revalidation.
- [ ] Lighthouse ≥ 90 and a11y ≥ 95.

## 14. Anti-patterns (do not do)

- Do not create a second Department, Laboratory, Program, Project, Researcher, Publication, IP, Partnership or Resource table or edit form.
- Do not link a Department directly to a Platform, or present a Laboratory as the platform it uses.
- Do not present the AI Laboratory as ModelForge or ModelGateway, or conflate those two platforms.
- Do not conflate `ResearchProgram` with Pipelines `Program`.
- Do not hard-code or estimate impact numbers, department names, lab lists or filter options.
- Do not duplicate Platform, Technology, Partnerships or Careers text; cross-link.
- Do not make `/research` redirect to `/research/iird`, and do not create duplicate detail pages.
- Do not use MateriaX or Materon.OS. Do not use the service role in public render paths or skip RLS.
