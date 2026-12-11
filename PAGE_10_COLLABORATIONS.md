# PAGE 10 — COLLABORATIONS & PARTNERSHIPS (`/collaborations`) — SINGLE MASTER PROMPT

Obey `00_FOUNDATION.md` (stack, brand tokens, IA, conflict decisions, shared data layer, admin pattern, output contract). It is not repeated here. "Foundation" tables, helpers (`is_super_admin()`, `is_admin()`, `has_role()`), buckets (`private-documents`, `submissions`), workflow states, `publish_approvals`, `audit_log`, `form_submissions`, `rate_limits`, Turnstile, `scan-upload` and Resend conventions are reused (the shared `content_status` enum, `touch_updated_at()`, `assert_publish_approved()` and `gate_publish()` helpers are created with `create ... if not exists` / `create or replace` so this migration runs standalone or after the Investors migration).

## 1. Role & goal
You are the principal engineer building the COLLABORATIONS & PARTNERSHIPS section: a governed ecosystem relationship layer answering "Who does InnovaSci work with, and what kind of relationship do they have?" It connects Branches, Platforms, Research and Pipelines through real foreign keys, duplicates none of them, and is not a logo wall. It is managed by the Collaboration Management System (CoMS) in `apps/admin`. Principle: InnovaSci does not collaborate merely to increase partner count; collaborations are formed around clearly defined scientific, technological, educational or commercial objectives. Deliver migrations, RLS, Edge Functions, public pages, the CoMS module, tests and a README, with no sub-prompts.

## 2. Routes & nav
Nav label `COLLABORATIONS & PARTNERSHIPS` → `/collaborations`. Routes (no trailing slash): `/collaborations`, `/collaborations/partners`, `/collaborations/partners/[partner-slug]`, `/collaborations/areas`, `/collaborations/areas/[area-slug]`, `/collaborations/projects`, `/collaborations/projects/[project-slug]`, `/collaborations/case-studies`, `/collaborations/case-studies/[case-study-slug]`, `/collaborations/partner-with-us`. Route Handler `/api/collaborations/documents/[id]` (public-visibility documents only → 302 to a 5-minute signed URL). Breadcrumbs: `Home / Collaborations & Partnerships / Partners / <Partner>` and `Home / Collaborations & Partnerships / Collaboration Projects / <Project>`. Partner cards: `destination_type ∈ {INTERNAL, EXTERNAL}`; INTERNAL → partner profile route; EXTERNAL → official website with `rel="noopener noreferrer"`.

## 3. Locked facts & boundaries (preserve exactly)
- **Seven principles**: Branches ≠ Collaborations; Platforms ≠ Collaborations; Technologies ≠ Collaborations (Technologies = what InnovaSci built; Collaborations = who partners to use/develop/integrate/commercialize it); Investor Relations ≠ Collaborations; **Partner ≠ Collaboration ≠ Project** (three separate tables, related, never merged); public disclosure requires approval; CMS-driven from day one.
- Every relationship to a Branch, Platform, Research item or Pipeline is a FK into that system's canonical table (`branches`, `platforms`, `research_projects`, `pipelines`, `publications`) — never duplicated text. Branch groupings shown: Education → ISOU, ISOA (external, link cards only); R&D → IIR&D; Technology & Commercialization → IAI&ST, Pharmaceuticals, Smart Agriculture & Food Safety. Platforms: LifeSynthara™, AgriIntelliX™, ModelForge™, ModelGateway™, ISCF, LabSynape (cross-links only).
- Media & Insights owns media content; Collaboration records only reference it. Investor Relations owns investment relationships: a purely investment relationship does NOT belong here; a link to an IR entity exists only when the organization also has a genuine scientific/technology/commercial collaboration.
- Hero: "COLLABORATIONS & PARTNERSHIPS — Building scientific, technological and commercial collaborations that turn knowledge and innovation into real-world impact." CTAs: Explore Partners, Partner With InnovaSci. Graphic: INNOVASCI AI LABS → SCIENCE / TECHNOLOGY / INDUSTRY → COLLABORATION → IMPACT. Heading, statement and CTAs are DB fields.
- **Two distinct lifecycles on separate entities**: `Partner.partner_status` PROSPECT → UNDER DISCUSSION → NEGOTIATION → ACTIVE → COMPLETED → INACTIVE; `Collaboration.collaboration_status` PROPOSED → ACTIVE → ON HOLD → COMPLETED → CANCELLED → ARCHIVED. A Partner may have many Collaborations, each with its own model and status. Visibility (`public | unlisted | internal_only | archived`) is a third, independent field. Publication workflow (`draft → in_review → approved → published`) is a fourth. Never conflate.
- Partner Type (what the organization is) and Collaboration Model (how we work together) are independent dimensions, both lookup tables. Partner types: University, Research Institute, Pharmaceutical Company, Agricultural Company, Technology Company, AI Company, Laboratory, Government Organization, NGO, Investor, Infrastructure Provider, Enterprise. Models: Research Collaboration, Scientific Collaboration, Technology Integration, Platform Partnership, AI/Model Development, Data Collaboration, Infrastructure Partnership, Academic Collaboration, Technology Transfer, Licensing, Commercial Partnership, Strategic Partnership.
- Partnership documents (Agreement, MOU, Collaboration Agreement, NDA, Project Documents, Publications, Public Announcements) default `visibility='internal_only'`; public exposure needs an explicit Super Admin action and an approval row.
- A public record needs: Verified Relationship + Approved Public Disclosure + Accurate Description (checklist fields on the record). A logo or a meeting is never enough.
- Three-role model only (Super Admin, System Admin, Content Admin). A "Partnership Manager" role was mentioned in the source as future/optional: NOT built (foundation §4.6).

## 4. Page sections (locked order) and data source
1. Hero + graphic — `pages`/`page_sections` (`collab_hero`).
2. About Our Collaboration Ecosystem / Why We Collaborate (Accelerate Scientific Discovery; Develop Advanced Technologies; Share Expertise; Access Specialized Infrastructure; Translate Research Into Products; Expand Market Reach; Create Long-Term Scientific Impact) — `page_sections` (`collab_why`, list items in DB).
3. Partners — directory: search; filters Partner Type, Collaboration Area, Collaboration Model, Branch, Platform, Status, Year; cards (logo, name, type, short description, areas, "View Partnership →") — `partners` published + `visibility='public'`. Filter option lists generated from data of published rows.
4. Collaboration Areas — `collaboration_areas` (AI & Scientific Technologies, Computational Life Sciences, Drug Discovery, Precision Medicine, Computational Agriculture, Plant Biotechnology, Food Systems & Food Safety, Scientific Computing, Autonomous Laboratories, Biotechnology, Education & Scientific Training, Other Scientific Domains).
5. Collaboration Models — `collaboration_models` list with the partner count per model computed from published data only.
6. Collaboration Projects (Active/Completed/Upcoming/Archived tabs) — `collaboration_projects`.
7. Partnership Stories / Case Studies — `case_studies` (Challenge, Collaboration, Approach, Technology/Science, Outcome, Impact).
8. Partnership Ecosystem — relationship graph rendered from real FK edges (Partner → Branch, Platform, Research Project, Pipeline) of published rows only; static illustration only while no data exists, never presented as real partners.
9. Partner With InnovaSci — opportunity cards (Research Collaboration, Technology Partnership, AI/Model Collaboration, Platform Integration, Scientific Infrastructure, Academic Collaboration, Commercial Partnership, Technology Transfer, Strategic Partnership) from `collaboration_models`/`page_sections`; CTA "Explore Partnership Opportunities →" to `/collaborations/partner-with-us`.
10. Contact — CTA to `/contact` (routing is owned by the Contact page).
Partner profile: hero, overview, organization type, collaboration with InnovaSci, areas, model(s), related branches/platforms/research/pipelines (links), joint projects, publications and news (referenced, not owned), Partnership Timeline, contact/related links. Featured Collaborations (`featured=true`) are exposed through a typed query for the Home page.

## 5. Supabase DDL (migration `*_collaborations.sql`)
```sql
do $$ begin create type public.content_status as enum ('draft','in_review','approved','published','archived'); exception when duplicate_object then null; end $$;
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
create or replace function public.assert_publish_approved(p_type text,p_id uuid) returns void language plpgsql security definer set search_path='' as $$
begin if not exists (select 1 from public.publish_approvals pa where pa.content_type=p_type and pa.content_id=p_id and pa.status::text='approved' and pa.approved_by is not null and pa.approved_by is distinct from (select updated_by from public.profiles where false)) then
 raise exception 'publish approval required for % %',p_type,p_id using errcode='42501'; end if; end $$;
create or replace function public.gate_publish() returns trigger language plpgsql security definer set search_path='' as $$
begin if new.status::text='published' and (tg_op='INSERT' or old.status::text is distinct from 'published') then perform public.assert_publish_approved(tg_argv[0],new.id); end if; return new; end $$;

create type public.visibility_level as enum ('public','unlisted','internal_only','archived');
create type public.partner_status as enum ('prospect','under_discussion','negotiation','active','completed','inactive');
create type public.collaboration_status as enum ('proposed','active','on_hold','completed','cancelled','archived');
create type public.project_status as enum ('upcoming','active','completed','archived');
create type public.destination_type as enum ('internal','external');
create type public.partner_doc_type as enum ('partnership_agreement','mou','collaboration_agreement','nda','project_document','publication','public_announcement');
create type public.timeline_event_type as enum ('initial_engagement','collaboration_agreement','joint_research','technology_integration','scientific_or_commercial_outcome');
create type public.application_workflow as enum ('submission','admin_review','qualification','internal_routing','team_review','discussion','approved','declined','on_hold');

create table public.partner_types (id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique, display_order int not null default 0, status public.content_status not null default 'published');
create table public.collaboration_models (id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique, description text, display_order int not null default 0, status public.content_status not null default 'published');
create table public.collaboration_areas (id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, description text, display_order int not null default 0, status public.content_status not null default 'published');

create table public.partners (
 id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, acronym text,
 partner_type_id uuid not null references public.partner_types(id), short_description text, long_description jsonb,
 logo uuid references public.media_assets(id), cover_image uuid references public.media_assets(id), website text, country text,
 destination_type public.destination_type not null default 'internal',
 partner_status public.partner_status not null default 'prospect',
 visibility public.visibility_level not null default 'internal_only',
 relationship_verified boolean not null default false, disclosure_approved boolean not null default false, description_accurate boolean not null default false,
 featured boolean not null default false, display_order int not null default 0,
 status public.content_status not null default 'draft', seo_title text, seo_description text, og_image uuid references public.media_assets(id),
 is_demo boolean not null default false, created_by uuid references public.profiles(id), updated_by uuid references public.profiles(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), archived_at timestamptz,
 check (status<>'published' or (relationship_verified and disclosure_approved and description_accurate and visibility in ('public','unlisted'))));
create table public.collaborations (
 id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
 partner_id uuid not null references public.partners(id) on delete restrict,
 collaboration_model_id uuid not null references public.collaboration_models(id), collaboration_area_id uuid references public.collaboration_areas(id),
 description text, objective text not null,
 related_research_id uuid references public.research_projects(id), related_pipeline_id uuid references public.pipelines(id),
 collaboration_status public.collaboration_status not null default 'proposed', start_date date, end_date date,
 visibility public.visibility_level not null default 'internal_only', featured boolean not null default false,
 status public.content_status not null default 'draft', is_demo boolean not null default false,
 created_by uuid references public.profiles(id), updated_by uuid references public.profiles(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check (end_date is null or start_date is null or end_date>=start_date));
create table public.collaboration_branches (collaboration_id uuid references public.collaborations(id) on delete cascade, branch_id uuid references public.branches(id) on delete restrict, primary key(collaboration_id,branch_id));
create table public.collaboration_platforms (collaboration_id uuid references public.collaborations(id) on delete cascade, platform_id uuid references public.platforms(id) on delete restrict, primary key(collaboration_id,platform_id));
create table public.collaboration_projects (
 id uuid primary key default gen_random_uuid(), collaboration_id uuid not null references public.collaborations(id) on delete restrict,
 title text not null, slug text not null unique, objective text, scientific_domain_id uuid references public.collaboration_areas(id),
 collaboration_model_id uuid references public.collaboration_models(id), related_branch_id uuid references public.branches(id), related_platform_id uuid references public.platforms(id),
 start_date date, project_status public.project_status not null default 'upcoming', outputs jsonb,
 visibility public.visibility_level not null default 'internal_only', status public.content_status not null default 'draft', is_demo boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.project_partners (project_id uuid references public.collaboration_projects(id) on delete cascade, partner_id uuid references public.partners(id) on delete restrict, primary key(project_id,partner_id));
create table public.project_publications (project_id uuid references public.collaboration_projects(id) on delete cascade, publication_id uuid references public.publications(id) on delete restrict, primary key(project_id,publication_id));
-- Media references: media_items is owned by Media & Insights; reference only (that migration must run first).
create table public.collaboration_media_links (id uuid primary key default gen_random_uuid(), media_item_id uuid not null references public.media_items(id) on delete cascade,
 partner_id uuid references public.partners(id) on delete cascade, collaboration_id uuid references public.collaborations(id) on delete cascade, project_id uuid references public.collaboration_projects(id) on delete cascade,
 check (num_nonnulls(partner_id,collaboration_id,project_id)=1));
-- IR reference (narrow): allowed only when the collaboration is a genuine non-investment collaboration
create table public.collaboration_ir_links (collaboration_id uuid references public.collaborations(id) on delete cascade, investor_content_id uuid references public.investor_content(id) on delete restrict, primary key(collaboration_id,investor_content_id));
create table public.partnership_timeline_events (
 id uuid primary key default gen_random_uuid(), partner_id uuid not null references public.partners(id) on delete cascade, collaboration_id uuid references public.collaborations(id) on delete cascade,
 event_type public.timeline_event_type not null, event_date date not null, description text, is_public boolean not null default false, created_at timestamptz not null default now());
create table public.case_studies (
 id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique, partner_id uuid not null references public.partners(id) on delete restrict, collaboration_id uuid references public.collaborations(id),
 challenge jsonb, collaboration jsonb, approach jsonb, technology_science jsonb, outcome jsonb, impact jsonb,
 confidentiality_reviewed_by uuid references public.profiles(id), status public.content_status not null default 'draft', seo_title text, seo_description text, og_image uuid references public.media_assets(id),
 is_demo boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check (status<>'published' or confidentiality_reviewed_by is not null));
create table public.partnership_documents (
 id uuid primary key default gen_random_uuid(), partner_id uuid references public.partners(id) on delete restrict, collaboration_id uuid references public.collaborations(id) on delete restrict,
 document_type public.partner_doc_type not null, title text not null, storage_path text not null,
 visibility public.visibility_level not null default 'internal_only', scan_status text not null default 'pending' check (scan_status in ('pending','clean','infected','failed')),
 sha256 text, uploaded_by uuid references public.profiles(id), uploaded_at timestamptz not null default now(), visibility_changed_by uuid references public.profiles(id), visibility_changed_at timestamptz,
 check (num_nonnulls(partner_id,collaboration_id)>=1), check (visibility='internal_only' or (scan_status='clean' and visibility_changed_by is not null)));
create table public.partnership_applications (
 id uuid primary key default gen_random_uuid(), reference text not null unique, organization text not null, contact_name text not null, role text, email text not null,
 organization_type_id uuid references public.partner_types(id), country_region text, collaboration_model_id uuid references public.collaboration_models(id), scientific_technology_area text,
 proposed_collaboration text not null, related_platform_id uuid references public.platforms(id), related_branch_id uuid references public.branches(id), website text, message text,
 source text not null default 'partner_with_us' check (source in ('partner_with_us','contact')),
 workflow_status public.application_workflow not null default 'submission', assigned_to uuid references public.profiles(id), internal_notes text, resulting_partner_id uuid references public.partners(id),
 consent_at timestamptz not null, ip_hash text, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.partnership_application_files (id uuid primary key default gen_random_uuid(), application_id uuid not null references public.partnership_applications(id) on delete cascade, storage_path text not null, filename text not null, mime text not null, size_bytes int not null check (size_bytes<=10485760), scan_status text not null default 'pending');
create index on public.partners(status,visibility,display_order); create index on public.partners(partner_type_id);
create index on public.collaborations(partner_id,collaboration_status); create index on public.collaboration_projects(collaboration_id,project_status);
create index on public.partnership_timeline_events(partner_id,event_date); create index on public.partnership_documents(partner_id,collaboration_id);
create index on public.partnership_applications(workflow_status,created_at desc);
```
Additional SQL to include: (a) `touch_updated_at` + audit triggers on every table; `gate_publish('partner'|'collaboration'|'case_study'|'collaboration_project')` before insert/update on the four publishable tables; approver must differ from last editor and `required_signoff_role='super_admin'`. (b) Trigger: `visibility` changes and `partner_status` writes on partners, and ANY change to `partnership_documents.visibility`, allowed only when `is_super_admin()` (raise 42501), setting `visibility_changed_by/at`. (c) Trigger: a partner whose type slug is `investor` cannot be `published` unless it has at least one `published` collaboration whose model is not purely investment (guards the IR boundary; raise with a clear message). (d) Trigger: a `collaboration_ir_links` insert requires the collaboration to be non-investment. (e) Trigger: child (collaboration/project/case study/timeline) cannot be `published`/`is_public` while its partner is not `published`. (f) Seed structural taxonomy only: the 12 partner types, 12 models and 12 areas above (no partners, collaborations, projects, case studies). (g) Reference generator `PARTNER-APP-YYYY-NNNNNN` via a sequence in the submit function. (h) Unlisted rows are NOT readable by anon in SQL; the server fetches them by slug with a narrowly scoped service-role query and serves `noindex`.

## 6. RLS (enable on every table)
- anon SELECT: lookup tables (status published); `partners` (`status='published' and visibility='public'`); `collaborations`, `collaboration_projects`, `case_studies` (published, `visibility='public'` where present, AND parent partner publicly visible); join tables and `partnership_timeline_events` (`is_public`) only when the parent is public; `partnership_documents` NONE (only via Route Handler for `visibility='public'`, `scan_status='clean'`). anon has no access to applications, application files, media links of non-public rows.
- Content Admin: insert/update draft records, case studies, timeline events, media links; submit for review; triage `partnership_applications` (status up to `qualification`, internal notes); NO access to `partnership_documents`, cannot set visibility, cannot approve/publish.
- System Admin: configuration (taxonomy, scan, rate limits, notifications), audit view; no document download, no application PII beyond metadata.
- Super Admin: everything, incl. approvals, visibility, partner/collaboration lifecycle statuses, documents, application decisions and conversion to a partner record.
- `private-documents` prefix `partnerships/`: no storage policies for anon/authenticated; access only via the `partner-document-sign` Edge Function (Super Admin JWT, aal2) or the public Route Handler.
- pgTAP: anon cannot read drafts, internal_only/unlisted/archived rows, any document or application; Content Admin cannot read documents or change visibility; publishing without approval fails; investor-type rule fires; child cannot outlive a non-public parent.

## 7. Admin module — CoMS (`apps/admin/coms`)
Dashboard (pending applications, drafts awaiting approval, partners by status) · Partner Registry · Partner Types · Collaboration Models · Collaboration Areas · Collaborations · Projects · Case Studies · Timeline · Partnership Opportunities (page sections) · Applications · Agreements/Documents · Relationship editors (branch/platform/research/pipeline pickers fed by canonical tables) · Media references (picker over Media & Insights items) · SEO · Visibility · Featured · Display ordering · Analytics · Audit.
- Super Admin: all; sole approver/publisher, sole editor of visibility, lifecycle statuses and documents.
- System Admin: config, scan and rate-limit settings, notification infrastructure, audit viewer.
- Content Admin: drafts of public profiles, stories, timeline, media references; application triage; submit for review.
MFA (aal2) on all CoMS actions; draft preview via signed token; revisions + rollback.

## 8. Public components, forms, empty states
`CollabHero`, `EcosystemGraph` (SVG from FK edges, keyboard-navigable list alternative), `PartnerDirectory` (search + filters, URL-synced, pagination 12), `PartnerCard`, `PartnerProfile`, `RelationshipLinks` (links only), `AreaGrid`, `ModelGrid`, `ProjectList` (status tabs), `CaseStudyCard/Detail`, `Timeline`, `PartnerApplicationForm`. Application form fields: Organization*, Name*, Role, Email*, Organization Type*, Country/Region, Collaboration Type*, Scientific/Technology Area, Proposed Collaboration*, Related Platform, Related Branch, Website, Supporting Documents (PDF/DOCX, ≤10 MB each, max 3), Message, consent*, Turnstile, honeypot. Success shows the reference. Empty states: Partners "No partnerships are publicly listed yet."; Projects "No public collaboration projects yet."; Case studies "No partnership stories published yet."; Graph hidden when no published edges. Never a placeholder partner or logo. Filters hide options with zero results.

## 9. Edge Functions
`partnership-application-submit` (Turnstile, honeypot, rate limit 5/hour/IP hash via `rate_limits`, zod validation, files streamed through `scan-upload` — only `clean` files are stored in `submissions`, insert application, `form_submissions` row, Resend confirmation to applicant and notification to the address in `contact_routes` row `partnerships`, never hard-coded). `partnership-application-decision` (Super Admin; status transitions SUBMISSION → ADMIN REVIEW → QUALIFICATION → INTERNAL ROUTING → TEAM REVIEW → DISCUSSION → APPROVED / DECLINED / ON HOLD; on approval optionally creates a `draft` partner with `partner_status='prospect'`, `visibility='internal_only'`). `partner-document-sign` (Super Admin + aal2; 60-second signed URL; audit entry per access). `scan-upload` (shared; fail closed). `collab-publish-hook` → `/api/revalidate` for `collab-*` tags. pg_cron: retention job.

## 10. SEO + JSON-LD
Per-page title/description/canonical/OG from `seo_meta` and per-record fields. JSON-LD: `Organization` (InnovaSci) on landing; `BreadcrumbList` everywhere; `Organization` (name, url, logo, sameAs only if stored) on published partner profiles; `Article` on published case studies. No claims beyond stored fields. Unlisted records: `noindex`, excluded from sitemap. `/collaborations/partner-with-us` indexable; confirmation state `noindex`. Sitemap built only from public, published rows.

## 11. Privacy, retention, audit
Applications contain personal data: Super Admin read, Content Admin triage fields only, IPs hashed. Defaults (confirm with counsel): declined/closed applications 24 months, application files deleted with the application, document access log kept 7 years. Audit every publish, visibility change, lifecycle change, document access and application decision (append-only `audit_log`). Applicant erasure/access requests handled via the Contact route.

## 12. No-fabrication
No partner, collaboration, project, case study, outcome, logo, quote or relationship is seeded or hard-coded; only taxonomy rows. Demo rows need `is_demo=true` and are excluded in production by a guarded demo-seed migration. Absent content → honest empty state. Never imply a relationship because a meeting, logo or MOU exists.

## 13. Acceptance checklist
- [ ] `/collaborations` renders the locked order entirely from DB.
- [ ] Partner, Collaboration, Project are three tables with FKs; no merged record.
- [ ] Every Branch/Platform/Research/Pipeline/Publication/Media relationship is an FK; no duplicated text.
- [ ] Partner status and Collaboration status are separate columns on separate tables, plus separate visibility and workflow fields.
- [ ] Publishing without approved `publish_approvals`, verification flags, or by a non-Super-Admin fails at DB level.
- [ ] Documents default `internal_only`; only Super Admin can expose; storage has no anon/authenticated policies.
- [ ] Investor-type partners cannot be published without a genuine non-investment collaboration.
- [ ] Unlisted/internal/archived never appear in directory, sitemap or anon API.
- [ ] Application flow: Turnstile, rate limit, honeypot, scanned files only, reference number, emails sent.
- [ ] No fourth admin role; routing recipients come from `contact_routes`.
- [ ] Axe clean, Lighthouse a11y ≥ 95, perf ≥ 90; JSON-LD valid.

## 14. Anti-patterns
Merging Partner/Collaboration/Project; one status field for both lifecycles; copying Branch/Platform text into records; a "Technologies" duplicate; public documents by default; hidden-URL security; publishing a logo because a meeting happened; investment-only partners listed here; a Partnership Manager role; hard-coded emails; placeholder partners; direct anon inserts; long-lived signed URLs.
