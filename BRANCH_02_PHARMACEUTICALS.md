# BRANCH 02 — INNOVASCI PHARMACEUTICALS — `/pharmaceuticals` — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, roles, workflow states, conflict decisions and the shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 27 sub-master prompts, its 8-phase plan and its AWS notes (translated to Vercel + Supabase). Build order is the foundation's §8 order.

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build **InnovaSci Pharmaceuticals**: a full corporate sub-website in `apps/web` for InnovaSci's **Therapeutic Development & Commercialization Organization**, governed by a private **Pharmaceuticals Management System (PhMS)** module in `apps/admin`. It is not a products page and not a research unit. It receives validated candidates from the Institute (IIR&D) through a formal **Development Handoff**, by licensing, or by co-development, and carries them through Development, Clinical, Regulatory, CMC/Manufacturing, Quality, Market Access, Commercialization, Market, Pharmacovigilance, Patient Safety and Real-World Evidence. The loop returns to R&D / Development, so the lifecycle is closed, never linear.

Deliver: migrations, RLS, PhMS admin module, public sub-site, data-driven lifecycle visualization (detailed plus the 7-stage overview), SEO, tests, README.

## 2. Route tree (canonical, lowercase, NO trailing slash)

Base `P = /pharmaceuticals` (the branch's `branches` row has `destination_type='INTERNAL'`, same-tab launch). Trailing-slash forms 308-redirect to canonical.

```
P                          Home: hero, 7-stage overview (expandable), full lifecycle, pipeline teaser, handoff, loop, CTA
P/about                    Who We Are · Mission & Vision · Approach · Leadership · Organization · Governance
P/pipeline                 Pipeline overview; stage filter via ?stage=<key> (canonical stays P/pipeline, filtered URLs not in sitemap)
P/pipeline/[asset-slug]
P/development              Therapeutic Development · Clinical Development · Clinical Operations · Translational · Portfolio & Program Mgmt
P/regulatory               Regulatory Affairs · Strategy · Health Authority Engagement · Submissions · Compliance; milestones
P/cmc-manufacturing        CMC · Process/Formulation/Analytical Development · Technology Transfer · Manufacturing · Supply
P/quality                  TOP-LEVEL, independent function: QA · QC · QMS · GxP · Audits · Inspections · Supplier Quality
P/medical-affairs
P/drug-safety              Pharmacovigilance, surveillance, signal detection, risk management, post-market safety (explanatory + approved safety info only)
P/market-access
P/products                 Only products with commercial_confirmed_at set
P/products/[product-slug]
P/commercialization
P/business-development     Licensing · Co-Development · Asset Acquisition · Alliances; includes the Intellectual Property section (#intellectual-property)
P/research-collaboration   Institute relationship (prominent, cross-link), academic, biotech, pharma, technology, clinical partnerships
P/patients-healthcare      Patient resources, HCP, medical information, safety information (highest content bar)
P/careers                  Filtered view of global Careers data (branch tag)
P/news-insights            Filtered view of global Media & Insights data (branch tag)
P/contact                  Branch view of the global Contact module (contact_routes, topic filter)
```
All segments after `P` other than `[asset-slug]` and `[product-slug]` are reserved. Never create `P/labs`, `P/laboratories`, `P/dry-lab`, `P/wet-lab` or any slug naming a lab as a unit (DB trigger in §5). Breadcrumbs: Home › Branches › Pharmaceuticals › page. Sub-site nav is built from `pages` rows in the order above. The source defines no standalone IP route; IP is a section of `business-development`.

## 3. Locked boundaries (preserve every rule; each has a test in §11)

1. **Labs stay under the Institute.** LifeSynthara Dry Lab and LifeSynthara Autonomous Wet Laboratory belong to IIR&D. Pharmaceuticals never owns, lists or models them. **LifeSynthara™ is a shared platform**: link to its Platforms page (resolved from the `platforms` table), never present as owned by Pharmaceuticals. Organization is **never** `Pharmaceuticals → Labs`; it is Departments/Functions, Therapeutic Programs, Pipeline Assets, Products, Clinical Programs, Partnerships, Teams.
2. **Formal Development Handoff only.** Institute-originated assets enter through a `pharma_development_handoffs` record with `source_project_id` → `research_projects(id)` (NOT NULL), route exactly one of `internal`, `license`, `co_develop`. Package fields (all 11 required before `approved`): candidate profile, target/product rationale, preclinical evidence, experimental data, computational evidence, biomarker information, safety findings, CMC readiness, IP status, regulatory strategy, development plan. A handoff is never shown as complete with an incomplete package (CHECK + trigger). Package text is internal and never in public views.
3. **External provenance is distinct.** External intake (license-in, acquisition, external co-development) is recorded with `provenance` on the asset and a `pharma_partnerships` row, never disguised as an Institute handoff.
4. **Stage never overstated.** An asset renders only at its `confirmed_stage`, set by Super Admin after a recorded sign-off and kept in an append-only history. A Preclinical asset is never styled or worded as a clinical drug. `approved` requires a completed approval milestone (trigger). No inference from activity, handoff or milestone.
5. **Products only when truly commercial.** `P/products` lists only products with `commercial_confirmed_at`, which requires the asset at `approved` plus the sign-offs in §7. Empty state otherwise.
6. **No unapproved claims.** Regulatory approval, clinical results, safety/efficacy, indications, patient/HCP content are rows in `pharma_claims` (or sign-off-gated page sections), never hard-coded, and go live only after the §7 sign-off. This is a gate, not a Super Admin bypass.
7. **Manufacturing: CDMO today, owned later, by data.** `pharma_manufacturing_relationships.type` is `cdmo_partner` or `owned_facility`. Moving to owned manufacturing is a data change (new current row), never a schema or code change. `owned_facility` renders only with `facility_confirmed_at` plus sign-off. Never hard-code "in-house".
8. **Quality is independent.** Quality is its own top-level function, department row with `is_independent_function=true`, no parent, own nav slot at the same level as Development and Regulatory. Enforced in data: only `quality` designation holders may author Quality-owned rows; the `quality` designation cannot coexist on one person with `therapeutic_development`, `clinical_development`, `cmc_manufacturing` or `commercial` (trigger, §6); Quality sign-off approver can never be the author. Never merge Quality into the functions it oversees, never a shared department record.
9. **Safety records are restricted even from plain Super Admin.** Pharmacovigilance rows (`pharma_safety_records`) are readable only by `drug_safety` designation holders. No anon grant, no export, never in sitemap, search index, JSON-LD, analytics or logs.
10. **IP is business framing only.** The public IP section shows asset-level framing (category, public summary). Confidential technical or legal detail lives in a separate Super-Admin-only table and is never in a public view.
11. **No fabrication** and honest empty states ("No published pipeline assets yet", "No commercial products yet", "Safety information will be published when available"). `is_demo` rows excluded in production.
12. Institute content is cross-linked by ID/URL, never copied. Do not use the "Pharmaceuticals → Labs" model anywhere, and do not rename sibling branches (labels come from `branches`).

## 4. Sections and data sources

Every page is a `pages` row (`path` = full route) plus ordered `page_sections`. Text lives in the DB.

| Route / section | Content | Data source |
|---|---|---|
| Home hero, About, Contact, Careers/News intros | CMS copy | `pages`, `page_sections` |
| Home 7-stage overview + full lifecycle | Stages, counts, loop | `pharma_overview_stages`, `pharma_lifecycle_stages`, view `public_pharma_lifecycle` (§9) |
| `about` Organization | Departments/functions | `pharma_departments` (public view), `pharma_programs` |
| `pipeline`, `pipeline/[slug]` | Asset: therapeutic area, modality, target, indication, confirmed stage, status, regulatory milestones, approved claims, handoff kind | `public_pharma_assets`, `public_pharma_milestones`, `public_pharma_claims` |
| `development` | Topic cards (Asset Evaluation, Translational Strategy, Development Planning, Biomarker/Indication Strategy, Milestones, Portfolio Prioritization; Clinical Strategy, Science, Trial Design, Programs, Endpoints, Evidence; Clinical Operations: Trial/Site/CRO Management, Recruitment, Monitoring, Logistics) | `pharma_topics`, `pharma_programs` |
| `regulatory` | Regulatory Affairs topics; milestones across assets | `pharma_topics`, `public_pharma_milestones` |
| `cmc-manufacturing` | CMC topics; manufacturing relationships (CDMO or owned, as confirmed) | `pharma_topics`, `public_pharma_manufacturing` |
| `quality` | QA, QC, QMS, GxP, Audits, Inspections, Supplier Quality, Continuous Improvement | `pharma_topics` (Quality-owned) |
| `medical-affairs` | Medical Strategy/Information, Scientific Communications, KOL/Investigator Engagement, Medical Education, Evidence Generation | `pharma_topics` |
| `drug-safety` | PV, adverse event management, surveillance, signal detection, risk management, reporting, post-market surveillance; post-approval loop; approved safety information | `pharma_topics`, `public_pharma_claims` (kind `safety_information`), `public_pharma_insights` |
| `market-access`, `commercialization` | Health economics, outcomes, pricing, reimbursement, payer, access; launch, market development, planning, brand, marketing, sales, distribution | `pharma_topics` |
| `business-development` | Licensing-in/out, co-development, acquisition, alliances, external intake flow; named partners (consent only); IP business framing | `pharma_topics`, `public_pharma_partnerships`, `public_pharma_ip` |
| `research-collaboration` | Institute link (prominent), academic, biotech, pharma, technology, clinical partnerships | `pharma_topics`, `public_pharma_handoffs` (summary), cross-link to IIR&D page |
| `products`, `products/[slug]` | Overview, indication, development history, clinical evidence, regulatory status, safety information, patient/HCP resources | `public_pharma_products`, `public_pharma_claims` |
| `patients-healthcare` | Patient resources, HCP info, medical information, safety information | `public_pharma_claims` (`patient_hcp_content`, `safety_information`), `pharma_topics` |
| `careers`, `news-insights` | Global items filtered by branch | global tables with `branch_id` |
| `contact` | Branch routing | `contact_routes` (data, topic filter) |

Seeded taxonomy (draft, labels only): departments (Executive Leadership, Therapeutic Development, Clinical Development, Clinical Operations, Regulatory Affairs, CMC & Manufacturing, Quality [independent], Medical Affairs, Pharmacovigilance, Market Access, Commercial, Business Development, Supply Chain, Legal & IP, Corporate Operations); the topic labels listed above; lifecycle stages; overview stages. No assets, products, partners, claims, milestones or safety rows.

Patient/HCP pages use plain-language copy with a reading-level hint field and a mandatory plain-language review checkbox before submission.

## 5. Supabase schema

Migration `supabase/migrations/0300_pharmaceuticals.sql`. Extends foundation (`content_status`, `profiles`, `media_assets`, `branches`, `platforms`, `research_projects`, `publish_approvals`, `pages`, `page_sections`, `audit_log`, `is_super_admin()`, `is_admin()`). "std cols" = `created_at timestamptz not null default now(), created_by uuid references public.profiles(id), updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id), archived_at timestamptz` on every table (apply with a helper `public.add_std_cols(regclass)`), plus `set_updated_at`, audit and revision triggers.

```sql
create type public.pharma_dev_stage as enum
  ('discovery','candidate','preclinical','phase_1','phase_2','phase_3','regulatory','approved');
create type public.pharma_handoff_route as enum ('internal','license','co_develop');
create type public.pharma_provenance as enum
  ('institute_handoff','external_license_in','external_acquisition','external_co_development');
create type public.pharma_mfg_type as enum ('cdmo_partner','owned_facility');
create type public.pharma_partnership_type as enum
  ('license_in','license_out','co_development','acquisition','strategic','academic');
create type public.pharma_claim_kind as enum
  ('regulatory_status','indication','clinical_evidence','safety_information','patient_hcp_content');
create type public.pharma_ip_category as enum ('patent_portfolio','licensing','technology_transfer','ip_partnership');
create type public.pharma_severity as enum ('low','medium','high','critical');
create type public.pharma_case_status as enum ('open','assessing','signal_confirmed','closed');
create type public.pharma_milestone_status as enum ('planned','submitted','under_review','completed','withdrawn');
create type public.pharma_designation as enum
  ('regulatory','medical_affairs','drug_safety','quality','legal_ip',
   'therapeutic_development','clinical_development','cmc_manufacturing','commercial');

create table public.pharma_departments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, description text,
  parent_id uuid references public.pharma_departments(id),
  is_independent_function boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  check (not is_independent_function or parent_id is null),
  check (slug <> 'quality' or is_independent_function)
  -- std cols
);

create table public.pharma_programs (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.pharma_departments(id),
  slug text not null unique, name text not null, therapeutic_area text,
  status public.content_status not null default 'draft', is_demo boolean not null default false
  -- std cols
);

create table public.pharma_development_handoffs (
  id uuid primary key default gen_random_uuid(),
  source_project_id uuid not null references public.research_projects(id),   -- IIR&D ResearchProject
  handoff_route public.pharma_handoff_route not null,
  candidate_profile text, target_rationale text, preclinical_evidence text, experimental_data text,
  computational_evidence text, biomarker_info text, safety_findings text, cmc_readiness text,
  ip_status text, regulatory_strategy text, development_plan text,   -- internal package: never in public views
  status public.content_status not null default 'draft',
  approved_by uuid references public.profiles(id), approved_at timestamptz,
  is_demo boolean not null default false,
  check (status not in ('approved','published') or (
    approved_by is not null and approved_at is not null
    and nullif(btrim(candidate_profile),'') is not null and nullif(btrim(target_rationale),'') is not null
    and nullif(btrim(preclinical_evidence),'') is not null and nullif(btrim(experimental_data),'') is not null
    and nullif(btrim(computational_evidence),'') is not null and nullif(btrim(biomarker_info),'') is not null
    and nullif(btrim(safety_findings),'') is not null and nullif(btrim(cmc_readiness),'') is not null
    and nullif(btrim(ip_status),'') is not null and nullif(btrim(regulatory_strategy),'') is not null
    and nullif(btrim(development_plan),'') is not null))
  -- std cols
);
create index on public.pharma_development_handoffs(source_project_id);

create table public.pharma_partnerships (
  id uuid primary key default gen_random_uuid(),
  partner_name text not null, partnership_type public.pharma_partnership_type not null,
  agreement_date date, public_consent boolean not null default false,
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.pharma_assets (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.pharma_programs(id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, therapeutic_area text, modality text, target text, indication text,
  provenance public.pharma_provenance not null,
  handoff_id uuid unique references public.pharma_development_handoffs(id),
  partnership_id uuid references public.pharma_partnerships(id),
  confirmed_stage public.pharma_dev_stage,           -- null = not yet confirmed, asset cannot publish
  stage_confirmed_by uuid references public.profiles(id), stage_confirmed_at timestamptz,
  featured boolean not null default false, display_order int not null default 0,
  status public.content_status not null default 'draft', is_demo boolean not null default false,
  check ((provenance = 'institute_handoff') = (handoff_id is not null)),
  check (provenance = 'institute_handoff' or partnership_id is not null),
  check (status <> 'published' or (confirmed_stage is not null and stage_confirmed_at is not null))
  -- std cols
);
create index on public.pharma_assets(program_id, display_order);

create table public.pharma_asset_stage_history (       -- append-only (no update/delete policy, trigger blocks both)
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.pharma_assets(id),
  stage public.pharma_dev_stage not null, confirmed_by uuid not null references public.profiles(id),
  confirmed_at timestamptz not null default now(), evidence_note text not null,
  approval_ids uuid[] not null default '{}'
);

create table public.pharma_regulatory_milestones (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.pharma_assets(id) on delete cascade,
  milestone_type text not null, authority text not null,
  milestone_status public.pharma_milestone_status not null, milestone_date date,
  is_approval boolean not null default false,
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.pharma_products (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null unique references public.pharma_assets(id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, indication text, development_history text,
  image_id uuid references public.media_assets(id),
  commercial_confirmed_by uuid references public.profiles(id), commercial_confirmed_at timestamptz,
  status public.content_status not null default 'draft', is_demo boolean not null default false,
  check ((commercial_confirmed_at is null) = (commercial_confirmed_by is null)),
  check (status <> 'published' or commercial_confirmed_at is not null)
  -- std cols
);

create table public.pharma_claims (                    -- every regulatory/clinical/safety/indication/patient statement
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.pharma_assets(id) on delete cascade,
  product_id uuid references public.pharma_products(id) on delete cascade,
  page_section_id uuid references public.page_sections(id) on delete cascade,
  kind public.pharma_claim_kind not null, body text not null,
  milestone_id uuid references public.pharma_regulatory_milestones(id),
  plain_language_reviewed boolean not null default false,
  status public.content_status not null default 'draft',
  check (asset_id is not null or product_id is not null or page_section_id is not null),
  check (kind <> 'regulatory_status' or milestone_id is not null)
  -- std cols
);

create table public.pharma_manufacturing_relationships (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.pharma_assets(id),
  type public.pharma_mfg_type not null,
  partner_name text, facility_label text,
  facility_confirmed_by uuid references public.profiles(id), facility_confirmed_at timestamptz,
  is_current boolean not null default true,
  effective_from date, effective_to date,
  public_consent boolean not null default false,
  status public.content_status not null default 'draft',
  check (type <> 'cdmo_partner' or partner_name is not null),
  check (type <> 'owned_facility' or (facility_label is not null and facility_confirmed_at is not null))
  -- std cols
);
create unique index pharma_mfg_one_current on public.pharma_manufacturing_relationships(asset_id) where is_current and archived_at is null;

create table public.pharma_ip_assets (                 -- business framing, public-safe columns only
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.pharma_assets(id),
  category public.pharma_ip_category not null,
  headline text not null, public_summary text check (char_length(public_summary) <= 600),
  status public.content_status not null default 'draft'
  -- std cols
);
create table public.pharma_ip_confidential (           -- Super Admin only, never in any view
  ip_asset_id uuid primary key references public.pharma_ip_assets(id) on delete cascade,
  technical_detail text, legal_detail text
  -- std cols
);

create table public.pharma_safety_records (            -- RESTRICTED (pharmacovigilance)
  id uuid primary key default gen_random_uuid(),
  asset_id uuid references public.pharma_assets(id), product_id uuid references public.pharma_products(id),
  signal_type text not null, severity public.pharma_severity not null,
  case_status public.pharma_case_status not null default 'open',
  detail text, reported_at timestamptz not null default now(),
  access_level text not null default 'restricted' check (access_level = 'restricted'),
  check (asset_id is not null or product_id is not null)
  -- std cols
);

create table public.pharma_loop_insights (             -- staff-authored aggregate, the ONLY public safety/RWE loop content
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.pharma_products(id),
  kind text not null check (kind in ('safety_signal_summary','real_world_evidence','risk_benefit_update')),
  theme text not null, summary text not null, period_start date, period_end date,
  linked_project_id uuid references public.research_projects(id),   -- the Institute project it informs
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.pharma_topics (                    -- labels/bullets from the source trees
  id uuid primary key default gen_random_uuid(),
  section_key text not null, department_id uuid references public.pharma_departments(id),
  label text not null, description text, display_order int not null default 0,
  status public.content_status not null default 'draft',
  check (label !~* '(dry lab|wet lab|laborator|\mlabs?\M)' or section_key = 'institute_links')
  -- std cols
);

create table public.pharma_overview_stages (           -- the homepage 7 stages (data)
  id uuid primary key default gen_random_uuid(),
  position int not null unique check (position between 1 and 20), label text not null, description text,
  status public.content_status not null default 'draft'
);
create table public.pharma_lifecycle_stages (          -- detailed lifecycle incl. loop (data)
  id uuid primary key default gen_random_uuid(),
  key text not null unique, label text not null, description text,
  position int not null, lane text not null default 'main',          -- 'institute' | 'bridge' | 'main' | 'post_market' | 'loop'
  overview_stage_id uuid references public.pharma_overview_stages(id),
  maps_to_stage public.pharma_dev_stage,             -- assets at this confirmed stage are counted here
  topic_section_key text, loops_to_rd boolean not null default false,
  status public.content_status not null default 'draft'
);

create table public.pharma_designations (               -- sign-off authority; NOT app_roles
  profile_id uuid not null references public.profiles(id) on delete cascade,
  designation public.pharma_designation not null,
  granted_by uuid not null references public.profiles(id), granted_at timestamptz not null default now(),
  primary key (profile_id, designation), check (granted_by <> profile_id)
);
```

Seed (structure only, all `draft`): the 15 departments (Quality with `is_independent_function=true`, `parent_id=null`), topics, the 7 overview stages (Discover → R&D Institute; Develop → Therapeutic + Clinical Development; Validate → Clinical + CMC + Quality; Regulate → Regulatory Affairs; Access → Market Access; Deliver → Manufacturing + Commercialization; Protect → Pharmacovigilance + Patient Safety), lifecycle stages (Discovery, Validation, Candidate, Development Handoff, Internal Development, Licensing/Partnership, Clinical Development, Regulatory, CMC/Manufacturing, Quality, Market Access, Commercialization, Market, Pharmacovigilance, Patient Safety, Real-World Evidence, Future Development with `loops_to_rd=true`), each mapped to an overview stage.

Triggers:
- `pharma_signoff_gate()` (before update on `pharma_assets`, `pharma_regulatory_milestones`, `pharma_products`, `pharma_claims`, `pharma_development_handoffs`, `pharma_manufacturing_relationships`, `pharma_partnerships`, `pharma_ip_assets`, `pharma_loop_insights`, `pharma_topics`): on transition to `published` or on a change to `confirmed_stage` / `commercial_confirmed_at` / `facility_confirmed_at`, require the approval rows of §7 in `publish_approvals`, each `status='approved'`, `approved_by <> updated_by`, approver holding the designation named by `required_signoff_role`.
- `pharma_stage_guard()`: only Super Admin may change `confirmed_stage`; writes a history row; `approved` requires a published `pharma_regulatory_milestones` row with `is_approval=true` and `milestone_status='completed'`; a published asset whose stage changes returns to `in_review`.
- `pharma_no_lab_pages()` (before insert/update on `pages`): reject paths under `P` with segments matching `lab|labs|laborator(y|ies)|dry-lab|wet-lab`.
- `pharma_designation_guard()`: only Super Admin inserts/deletes designations, no self-grant, audit-logged. **Quality independence:** reject a grant of `quality` to a profile holding any of `therapeutic_development`, `clinical_development`, `cmc_manufacturing`, `commercial`, and reject the reverse.
- `pharma_quality_authorship()`: rows with `pharma_topics.department_id` pointing at an `is_independent_function` department (and `page_sections` of Quality pages) accept insert/update only from `quality` designation holders (Super Admin may publish, not author).
- `pharma_stage_history_immutable()`: blocks update/delete on `pharma_asset_stage_history`.
- Slug immutability after publish; standard audit and `content_revisions` snapshot triggers.

Public views (the ONLY anon surface; `security_barrier`, whitelisted columns, each filters `status='published' and archived_at is null and not is_demo`): `public_pharma_assets` (confirmed stage only, no handoff text), `public_pharma_milestones`, `public_pharma_products` (commercial only), `public_pharma_claims`, `public_pharma_manufacturing` (consented, confirmed), `public_pharma_partnerships` (consent only), `public_pharma_ip` (framing columns only), `public_pharma_handoffs` (route, provenance label, linked project title when that project is published, never package text), `public_pharma_insights`, `public_pharma_lifecycle`, plus departments, topics. `revoke all on all tables from anon`.

## 6. RLS

RLS enabled on every table above.
```sql
create function public.has_pharma_designation(d public.pharma_designation) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.pharma_designations where profile_id = auth.uid() and designation = d) $$;
```
- **Content tables**: `select` for admins (`is_admin()`); `insert`/`update` for Super Admin, or Content Admin limited to `status in ('draft','in_review')` and excluding Super-Admin-only columns; no `delete` (soft delete via `archived_at`). System Admin reads configuration tables only.
- **Super-Admin-only columns** (column trigger): `handoff_route`, `source_project_id`, `provenance`, `confirmed_stage`, `stage_confirmed_*`, `commercial_confirmed_*`, `facility_confirmed_*`, `is_independent_function`, `status → approved/published/archived`, `approved_*`, `featured`, `slug`, `public_consent`.
- **Quality-owned rows**: update policy additionally requires `has_pharma_designation('quality')` (or Super Admin for status transitions only). Development, Clinical, CMC and Commercial designation holders have no write path to Quality rows.
- **Restricted: `pharma_safety_records`**: no anon policy; read/write only by `has_pharma_designation('drug_safety')`:
```sql
create policy safety_read  on public.pharma_safety_records for select to authenticated
  using (public.has_pharma_designation('drug_safety'));
create policy safety_write on public.pharma_safety_records for all to authenticated
  using (public.has_pharma_designation('drug_safety'))
  with check (public.has_pharma_designation('drug_safety'));
```
  A Super Admin without the designation sees nothing; Content Admin and System Admin have no policy. Reads go through a SECURITY DEFINER RPC `pharma_read_safety(id)` that writes `audit_log` at the highest sensitivity level; the admin UI uses only that RPC.
- **Restricted: `pharma_ip_confidential`**: Super Admin and `legal_ip` holders only; never exposed through any view.
- **Handoff package columns**: readable by Super Admin and designation holders `regulatory`, `therapeutic_development`; Content Admin sees status and title only (column-level grants plus a view).
- `pharma_designations`: Super Admin select/insert/delete; holders select their own rows.
- pgTAP proves: anon reads no base table; anon sees only published, non-demo view rows; Content Admin, System Admin and undesignated Super Admin cannot read safety records; a `drug_safety` holder can; a Quality row cannot be edited by a `clinical_development` holder; the Quality/function designation exclusion rejects both orders.

## 7. Publish-approval gates (via `publish_approvals`)

`publish_approvals(content_type, content_id, required_signoff_role, status, approved_by, approved_at)`. `required_signoff_role` is a data value equal to a `pharma_designation` name or `super_admin`. It is never a new `app_role`. The sign-off is a gate that precedes publication; the final `published` flip is still performed by Super Admin (foundation). Approver never equals author.

| Content | Required sign-off rows |
|---|---|
| Asset `confirmed_stage` change (and first publish) | `regulatory` AND `medical_affairs`, then Super Admin sets stage |
| `pharma_regulatory_milestones` | `regulatory` |
| Claim `regulatory_status` or `indication` | `regulatory` |
| Claim `clinical_evidence` | `medical_affairs` AND `regulatory` |
| Claim `safety_information` | `drug_safety` |
| Claim `patient_hcp_content` and page sections on `patients-healthcare`, `products/*` | `medical_affairs` AND `regulatory`, plus `plain_language_reviewed=true` |
| Product `commercial_confirmed_at` | `regulatory` AND `medical_affairs` AND `quality` (independent release) |
| Manufacturing `owned_facility` (`facility_confirmed_at`) | `quality` AND `super_admin` |
| Manufacturing `cdmo_partner` with `public_consent` | `super_admin` |
| Quality-owned topics and sections | `quality` |
| Handoff publish | `super_admin` (a different Super Admin from the requester when two exist) |
| `pharma_partnerships` with `public_consent` | `super_admin` |
| `pharma_ip_assets` public summary | `legal_ip` |
| `pharma_loop_insights` | `drug_safety` (confirms no identifying or confidential data) |

Editing a published item resets it to `in_review` and invalidates earlier approval rows. Rejections require a reason. Rollback to a prior revision requires the same sign-off. Approvals are in the audit log and the PhMS approvals queue.

## 8. Admin module (PhMS, `apps/admin`)

Screens: Departments/Functions (independence flag locked for Quality); Therapeutic Programs; Pipeline Assets (stage-confirmation panel with history, milestones tab, claims tab); Development Handoffs (picker over `research_projects`, route selector, 11-field package form with completeness meter in the editor only); Products (commercial confirmation panel); Manufacturing Relationships (CDMO to owned transition via a new current row); Partnerships; IP Assets (public framing tab, confidential tab for Super Admin/`legal_ip`); Regulatory Milestones; Safety Records (restricted, hidden from the menu for non-holders); Loop Insights; Publish Approvals queue (filtered by the user's designations); Lifecycle and Overview Stages; Topics; Pages (Section Builder); Media; Visibility/Status/Featured/Ordering; SEO; Analytics (page views only, no personal data); Revisions; Audit viewer; Designations (Super Admin).
- **Super Admin:** full CRUD, stage and commercial confirmation, publish, designations. Sees safety records only if designated.
- **System Admin:** operations only (cache, revalidation, search reindex, storage health, form-pipeline health); no content or restricted data.
- **Content Admin:** drafts of descriptions, topics (non-Quality), media, SEO text; submit for review. Cannot touch stage, claims approval, handoffs, designations, Quality rows.
- Admin domain `noindex`; MFA TOTP mandatory; sensitive actions require AAL2.

## 9. Data-driven lifecycle visualization

`<LifecycleDiagram>` renders from `public_pharma_lifecycle`: for each published stage `key, label, lane, position, loops_to_rd, overview_stage_id, asset_count` (published, non-demo assets whose **confirmed** stage equals `maps_to_stage`), `product_count` at Market, `handoff_count` and `route_mix` (counts by `handoff_route` over published handoffs), `insight_count`.
- **Home 7-stage overview**: seven collapsed cards from `pharma_overview_stages`; each expands (disclosure widget, keyboard accessible) to the detailed stages mapped to it, each linking to its page (`development`, `regulatory`, `cmc-manufacturing`, `quality`, `market-access`, `commercialization`, `drug-safety`, `research-collaboration`).
- **Detailed lifecycle** (SVG): Institute lane (Discovery → Validation → Candidate → Development Handoff) → three routes (Internal / Licensing-Partner / Co-Development, switchable overlay) → Pharmaceuticals lane (Therapeutic Development, Clinical Development, Regulatory in parallel → CMC & Manufacturing → Quality → Market Access → Commercialization → Market) → post-market (Pharmacovigilance → Patient Safety → Real-World Evidence → Future Development) with a labeled return arrow to R&D / Development splitting into Safety Signal and New Evidence. Quality renders as its own node, never nested in another function.
- Badges show counts of published assets only, never percentages, progress colors or completion marks. Routes with zero handoffs show "No published handoffs yet". With no published data, render structure only, labeled "Process overview", without counts. Loop badge shows `insight_count` and links to `drug-safety`.
- Required: keyboard navigation in flow order, `aria-label` per node ("Regulatory, 1 published asset"), `prefers-reduced-motion`, "table view" toggle, no static image. Revalidated via tag `pharma-lifecycle` on any publish.

## 10. SEO

Per-page, per-asset and per-product `seo_meta` (title, description, OG image, canonical without trailing slash). JSON-LD: `BreadcrumbList` everywhere; `Organization` (sub-brand, from CMS) on Home; `CollectionPage`+`ItemList` on pipeline and products. **No `Drug`, `MedicalStudy`, `MedicalEntity`, `Offer`, rating, review or approval markup**: only a `WebPage` for product pages with name, description and image. Sitemap and `robots`: published pages, assets and products only; never `?stage=` variants, safety endpoints, restricted data or admin. Patient/HCP pages carry plain-language meta descriptions. Revalidation by Database Webhook → Edge Function → `/api/revalidate` with tags `pharma`, `pharma-asset:<slug>`, `pharma-product:<slug>`, `pharma-lifecycle`, `nav`.

## 11. Acceptance checklist

- [ ] Every route in §2 renders from `pages` + PhMS tables; Quality has its own top-level nav slot at the same level as Development and Regulatory.
- [ ] No route, nav item, topic or component models `Pharmaceuticals → Labs`; the trigger rejects lab-named paths; LifeSynthara Dry Lab and Autonomous Wet Laboratory appear only as Institute cross-links; LifeSynthara appears as a shared platform link.
- [ ] Every handoff has a real `source_project_id`, exactly one route, and cannot be `approved` with an empty package field; external assets carry distinct `provenance` and a partnership row.
- [ ] No asset appears above its `confirmed_stage`; `approved` requires a completed approval milestone; stage history is append-only (trigger tests).
- [ ] `P/products` lists only `commercial_confirmed_at` products; no regulatory, clinical, safety or patient/HCP text is published without the §7 sign-off (trigger tests incl. approver = author rejected).
- [ ] Quality independence verified in RLS and designations: exclusion trigger, authorship trigger, and pgTAP showing non-Quality holders cannot write Quality rows.
- [ ] Safety records are unreadable by anon, Content Admin, System Admin and undesignated Super Admin; they appear in no public view, sitemap, JSON-LD, analytics or log.
- [ ] Switching an asset from `cdmo_partner` to `owned_facility` is a data operation only and requires `facility_confirmed_at` plus sign-off; nothing hard-codes either model.
- [ ] Public IP section shows framing only; `pharma_ip_confidential` is unreachable by anon and non-Super-Admin.
- [ ] Lifecycle visualization changes when a stage is confirmed or a handoff is published, shows the closed loop, expands from the 7 stages, and has a table view.
- [ ] Empty states everywhere; no demo data in production; Lighthouse performance ≥ 90 and accessibility ≥ 95; axe clean; plain-language gate works.

## 12. Anti-patterns (do not do)

- Do not list, link-as-owned or describe the LifeSynthara laboratories as Pharmaceuticals assets.
- Do not show a Preclinical asset as a clinical drug, infer stage from milestones, or default `confirmed_stage`.
- Do not claim approval, trial results, safety/efficacy, partners, products or manufacturing facilities without a signed-off record.
- Do not fold Quality into another department or share a department record or permission group with the functions it oversees.
- Do not hard-code "owned facility", lifecycle stages, claims, indications or topic text in components.
- Do not copy confidential IP or handoff package text into any public view, JSON-LD or search index.
- Do not let the Super Admin role alone read pharmacovigilance data; do not add roles beyond the three `app_role`s (sign-off authority is a designation row).
- Do not use the service role in public render paths; do not write AWS/S3/Cognito code; do not skip RLS.
