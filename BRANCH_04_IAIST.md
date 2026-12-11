# BRANCH 04 — INNOVASCI AI & SCIENTIFIC TECHNOLOGIES (IAI&ST) — `/technology/ai-scientific-technologies` — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, roles, workflow states, conflict decisions and the shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 31 sub-master prompts, its 8-phase plan and its AWS notes (translated to Vercel + Supabase). Build order is the foundation's §8 order.

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build **InnovaSci AI & Scientific Technologies (IAI&ST)**: the **Advanced-Materials Technology Commercialization Arm**, a full corporate sub-website in `apps/web` governed by a private **AI & Scientific Technologies Management System (ASTMS)** module in `apps/admin`. Per foundation decision 1, its commercial scope is **advanced-materials products only**: **Solar PV, Batteries, Sensor Devices**. It receives validated technologies from the Institute's Technology Laboratory through a **Technology Handoff** and carries them through engineering, qualification, certification, manufacturing, supply chain, sales, service and end-of-life stewardship. Field feedback returns to the Institute, so the lifecycle is a closed loop.

IAI&ST is not a laboratory. It is not a platform. It does not commercialize AI models, APIs, SDKs or software. The branch name is unchanged by owner decision.

Deliver: migrations, RLS, ASTMS admin module, public sub-site, data-driven lifecycle visualization, SEO, tests, README.

## 2. Route tree (canonical, lowercase, NO trailing slash)

Base `I = /technology/ai-scientific-technologies` (the branch's `branches` row has `destination_type='INTERNAL'`, same-tab launch). Trailing-slash forms 308-redirect to canonical.

```
I
I/about                              Who We Are · Mission · Vision · Commercial Philosophy · Organization · Leadership · Governance
I/products                           Product Portfolio: three Product Line cards (data-driven)
I/products/[line-slug]               solar-pv · batteries · sensor-devices (and any line Super Admin adds)
I/products/[line-slug]/[product-slug]
I/lab-to-market                      Technology Laboratory origin · Technology Handoff · lifecycle · engineering, prototyping, testing
I/quality-certification              TOP-LEVEL, independent function
I/manufacturing-supply-chain
I/markets                            Markets & Applications
I/partners                           Channel partners, integrators/installers, OEM customers, distributors, partnerships (consented only)
I/service-support                    Service, warranty, support
I/sustainability                     Product stewardship · end-of-life & recycling · responsible sourcing
I/licensing                          Technology licensing (materials, process, device technology only)
I/research-interface                 Branch-side view; single cross-link section to the Institute
I/resources                          Datasheets · certificates · safety documents · manuals
I/news-events                        Filtered view of global Media & Insights data (branch tag)
I/careers                            Filtered view of global Careers data (branch tag)
I/contact                            Branch view of the global Contact module (contact_routes, topic filter)
```
`[line-slug]` and `[product-slug]` values are reserved within the sub-site and may not equal any fixed segment above (CHECK in §5). **No route exists, and none may be created, for AI models, APIs, SDKs, developer portal, API keys, billing, marketplace or `ai-*` products.** Old AI-commercialization paths (the former mounted ModelGateway™ marketplace and similar) return **404/410**, never a redirect into any retired AI route: the paths are data in `iaist_retired_paths` (`path`, `http_status in (404,410)`), served by Next.js middleware. The marketplace now lives at `/platforms/modelgateway/marketplace`, linked from that platform's page only. Breadcrumbs: Home › Branches › IAI&ST › page. Sub-site nav is built from `pages` rows in the order above.

## 3. Locked boundaries (preserve every rule; each has a test in §11)

1. **Scope is advanced materials only.** Exactly three baseline Product Lines: Solar PV, Batteries, Sensor Devices, identical in structure (Line → Product Types → Products → Variants/Documents/Certifications). Super Admin can add a fourth line, with types, lifecycle template and products, through ASTMS alone and no code change. **AI models, APIs, SDKs, developer portals, AI agents, AI platforms, scientific software, model marketplaces and enterprise AI solutions are never IAI&ST products, services or routes.** Any such inquiry routes to the ModelGateway™ platform. A CI canary scan fails the build if any such term appears as a product, nav item, sitemap entry, search record or cross-link on this sub-site.
2. **Three distinct things, never conflated:** (A) the Department of AI & Scientific **Technology** (singular, Institute), (B) the **Technology Laboratory** (Institute research environment), (C) InnovaSci AI & Scientific **Technologies** (plural, this commercial branch). They are related only by Technology Handoff; they never share a record, slug or route. IAI&ST is never a laboratory, research unit or continuation of the Technology Laboratory; it never claims discoveries, validations or research results.
3. **Platforms are used by the lab, never owned.** **Materia42™** (materials discovery R&D) and **LabSynape™** (laboratory operating & orchestration) appear only as cross-links labeled "used by the Technology Laboratory" to their Platforms pages (resolved from `platforms`). ISCF, ModelForge™ and ModelGateway™ are relationships to the Technology Laboratory, never IAI&ST departments, products or assets. ISCF and LabSynape are never branches.
4. **Every product traces to an accepted Technology Handoff** (`origin_handoff_id` NOT NULL) that references, by ID, Institute research project(s) and/or Materia42™ pipeline programme(s). A product without an accepted origin handoff cannot publish (trigger). Research in progress is never presented as a product.
5. **Authority split.** Institute = scientific authority (research, validation, scientific claims, IP generation). IAI&ST = commercial authority (productization, engineering, certification, manufacturing, sales, licensing). Dual-role staff are recorded with separate designation rows. Technologies needing continued R&D return to the Institute (`returned_to_rd`). No commercial claim exists about a technology before its handoff is `accepted` by IAI&ST and confirmed by Super Admin.
6. **Availability and licensing status are explicit.** Set only by Super Admin (AAL2, with reason, audited), never defaulted, never inferred from stage, activity or the existence of a handoff. Inconsistent combinations are rejected by CHECKs.
7. **Claims governance.** Every specification value, performance figure (efficiency, capacity, energy density, cycle life, sensitivity, accuracy, lifetime), certification badge, safety statement, warranty, environmental claim needs an `iaist_evidence_records` row (source, confirmation, expiry where applicable). Numeric public specs without confirmed evidence are rejected by the database. No price, customer, installation, partner, factory, supplier, test result or datasheet is shown without a confirmed record. No clinical, food, agricultural or pharmaceutical claims (those belong to sibling branches).
8. **Certifications:** a badge shows publicly only if `verified` by Super Admin and within validity; expired records hide automatically (view filters on `valid_to`). Safety information (hazard class, transport classification, SDS) shows only from verified document records. Never fabricate datasheets, certificates, SDS or compliance statements.
9. **Quality, Safety & Certification is a top-level function** with its own route and nav slot, organizationally independent from sales and product engineering (enforced via designations, §6).
10. **Organization has no laboratory:** units are Product Management, Engineering & Development (commercial-side), Quality Safety & Certification, Manufacturing & Operations, Supply Chain & Logistics, Sales Channels & Business Development, Service & Support, Regulatory & Compliance, Finance Legal & IP Commercialization, Sustainability & Stewardship. No "laboratory" or "research department" unit or page (trigger). All are data rows.
11. **Publish authority is Super Admin only** (foundation: approve/publish). Content Admin works only where a Super Admin has granted it by data row, and never touches availability, specifications with public values, certifications, licensing status, safety documents, partner agreement terms or handoff acceptance.
12. Institute content is cross-linked by ID/URL, never copied; the Technology Laboratory page link is resolved from `pages` (expected path `/research/iird/laboratories/technology-laboratory`, verify against the IIR&D build). No research results are restated. Foundation rules apply: no fabrication, honest empty states, `is_demo` excluded in production, English default, i18n-ready.

## 4. Sections and data sources

Every page is a `pages` row plus ordered `page_sections`. Text lives in the DB; section labels are data.

| Route / section | Content | Data source |
|---|---|---|
| Home hero, About, intros | CMS copy | `pages`, `page_sections` |
| Home Product Lines (3 cards), Featured Products | Lines; only confirmed featured products | `public_iaist_lines`, `public_iaist_products` |
| Home / `lab-to-market` lifecycle | Stages per line, handoff states, loop | `iaist_lifecycle_templates/stages`, view `public_iaist_lifecycle` (§9) |
| `about` Organization | Units (extensible) | `iaist_org_units` |
| `products` | Portfolio overview | `public_iaist_lines` |
| `products/[line]` | Line description, product types, markets, products at confirmed stage | `public_iaist_lines`, `public_iaist_product_types`, `public_iaist_products` |
| `products/[line]/[product]` | Summary, confirmed stage (text), public specs with unit and evidence, valid certifications, resources, service terms, availability (only if set), origin handoff summary | `public_iaist_products`, `public_iaist_specs`, `public_iaist_certifications`, `public_iaist_resources`, `public_iaist_service_terms`, `public_iaist_handoffs` |
| `lab-to-market` | Technology Laboratory origin (link), handoff types and package checklist, lifecycle, engineering/prototyping/testing capability records | `public_iaist_handoffs`, `iaist_capabilities` (confirmed only), cross-links |
| `quality-certification` | QA, QC, QMS, product safety (battery safety, hazard communication), test reports, certifications, conformity, standards families, SDS, recall/field action procedures, audit & traceability | `iaist_topics`, `public_iaist_certifications`, `public_iaist_resources` (kinds `test_report`,`sds`,`certificate`) |
| `manufacturing-supply-chain` | In-house pilot/production, partner, contract manufacturing; sourcing, suppliers, logistics (incl. dangerous goods), inventory, traceability | `iaist_topics`, `public_iaist_sites` (consent + confirmed only) |
| `markets` | Per-line markets/applications taxonomy | `public_iaist_markets` |
| `partners` | Channel types and consented named partners | `iaist_topics`, `public_iaist_partners` |
| `service-support` | Support, warranty, installation guidance, manuals, spare parts, field service, RMA | `public_iaist_service_terms`, `iaist_topics`; contact via `contact_routes` with `contact_topic_key` |
| `sustainability` | Take-back, recycling, responsible sourcing, LCA | `public_iaist_stewardship` (evidence-backed only) |
| `licensing` | OEM licence, co-development, manufacturing licence; IP as business assets | `public_iaist_licensing` (only `show_public`) |
| `research-interface` | Single section: Technology Laboratory page, Materials Discovery R&D areas, Materia42™/LabSynape™ links; CMS statement that research happens at the Institute | `iaist_crosslinks` |
| `resources` | Datasheets, certificates, safety documents, manuals | `public_iaist_resources` (clean media only, no embeds or iframes) |
| `news-events`, `careers` | Global items by branch | global tables with `branch_id` |
| `contact` | Routing | `contact_routes` |

Seeded structure (draft, labels only): the three Product Lines (Solar PV, Batteries, Sensor Devices; Technology Laboratory origin labels Solar PV Materials, High-Performance Battery Materials, Sensor Instrument Materials; `is_baseline=true`), the five handoff types (Materials & Formulation, Process, Device/Prototype, IP & Licensing, Data & Characterization Package), unified lifecycle shape and the three illustrative per-line lifecycle templates (Solar PV: Handoff → Cell/Module Design → Prototype → Pilot Line → Qualification & Reliability Testing → Certification → Scale-up → Commercial; Batteries: Handoff → Cell Design → Prototype → Performance, Safety & Abuse Testing → Module/Pack Integration → Transport & Safety Certification → Scale-up → Commercial; Sensor Devices: Handoff → Device Design → Prototype → Calibration & Validation → Reliability Testing → Certification/Metrology → Scale-up → Commercial), org units, topic labels, capability labels (Product Engineering, Device/Module Design, Process Engineering, Prototyping, Pilot Line, Test & Validation, Reliability & Failure Analysis, Metrology & Calibration, Battery Safety & Abuse Testing, PV Qualification Testing, Data Management; marked unconfirmed). No products, specs, certifications, partners, sites, suppliers, prices. Availability and licensing vocabularies are `TODO-from-owner`: Super Admin defines them in ASTMS.

## 5. Supabase schema

Migration `supabase/migrations/0500_iaist.sql`. Extends foundation (`content_status`, `profiles`, `media_assets`, `branches`, `platforms`, `pipelines`, `research_projects`, `publish_approvals`, `pages`, `page_sections`, `audit_log`, `is_super_admin()`, `is_admin()`). "std cols" = `created_at, created_by, updated_at, updated_by, archived_at` on every table (via `public.add_std_cols(regclass)`), plus `set_updated_at`, audit and revision triggers.

```sql
create type public.iaist_handoff_state as enum ('proposed','in_review','accepted','returned_to_rd');
create type public.iaist_evidence_kind as enum ('test_report','datasheet','sds','certificate','lca','manual','other');
create type public.iaist_mfg_model as enum ('inhouse','partner','contract');
create type public.iaist_service_kind as enum ('warranty','support','rma');
create type public.iaist_stewardship_kind as enum ('take_back','recycling','sourcing');
create type public.iaist_spec_visibility as enum ('public','internal');
create type public.iaist_designation as enum ('quality_safety','ip_legal','product_engineering','sales_channels');

create table public.iaist_product_lines (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and slug not in ('about','products','lab-to-market','quality-certification','manufacturing-supply-chain','markets',
                     'partners','service-support','sustainability','licensing','research-interface','resources',
                     'news-events','careers','contact')),
  name text not null, description text, origin_label text,   -- e.g. Technology Laboratory research area label (data)
  is_baseline boolean not null default false, display_order int not null default 0,
  visible boolean not null default true,
  status public.content_status not null default 'draft', is_demo boolean not null default false
  -- std cols
);

create table public.iaist_product_types (
  id uuid primary key default gen_random_uuid(),
  product_line_id uuid not null references public.iaist_product_lines(id),
  key text not null, label text not null,
  field_definitions jsonb not null default '[]',   -- [{key,label,type,required,visibility:'public'|'internal',unit}]
  status public.content_status not null default 'draft', unique (product_line_id, key)
  -- std cols
);

create table public.iaist_lifecycle_templates (
  id uuid primary key default gen_random_uuid(),
  product_line_id uuid not null references public.iaist_product_lines(id),
  name text not null, status public.content_status not null default 'draft'
  -- std cols
);
create table public.iaist_lifecycle_stages (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.iaist_lifecycle_templates(id) on delete cascade,
  key text not null, label text not null, group_key text, position int not null,
  is_commercial_stage boolean not null default false,  -- structure only; never implies availability
  unique (template_id, key), unique (template_id, position)
);

create table public.iaist_handoff_types (
  id uuid primary key default gen_random_uuid(), slug text not null unique, label text not null,
  package_checklist jsonb not null default '[]', display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create table public.iaist_technology_handoffs (
  id uuid primary key default gen_random_uuid(),
  handoff_type_id uuid not null references public.iaist_handoff_types(id),
  product_line_id uuid not null references public.iaist_product_lines(id),
  title text not null, package_checklist_state jsonb not null default '{}',
  state public.iaist_handoff_state not null default 'proposed',
  proposed_by uuid references public.profiles(id),
  accepted_by uuid references public.profiles(id), accepted_at timestamptz,
  return_reason text,
  status public.content_status not null default 'draft', is_demo boolean not null default false,
  check (state <> 'accepted' or (accepted_by is not null and accepted_at is not null)),
  check (state <> 'returned_to_rd' or return_reason is not null),
  check (accepted_by is null or accepted_by <> proposed_by)
  -- std cols
);
create table public.iaist_handoff_sources (            -- at least one row required before state='accepted' (trigger)
  id uuid primary key default gen_random_uuid(),
  handoff_id uuid not null references public.iaist_technology_handoffs(id) on delete cascade,
  research_project_id uuid references public.research_projects(id),   -- IIR&D ResearchProject (by ID, never copied text)
  pipeline_id uuid references public.pipelines(id),                   -- Materia42 programme row in Pipelines
  unique nulls not distinct (handoff_id, research_project_id, pipeline_id),
  check (research_project_id is not null or pipeline_id is not null)
);
create index on public.iaist_handoff_sources(research_project_id);

create table public.iaist_availability_states (        -- vocabulary is owner-defined data
  id uuid primary key default gen_random_uuid(), key text not null unique, label text not null,
  is_available boolean not null default false, display_order int not null default 0
);
create table public.iaist_licensing_states (
  id uuid primary key default gen_random_uuid(), key text not null unique, label text not null,
  display_order int not null default 0
);

create table public.iaist_products (
  id uuid primary key default gen_random_uuid(),
  product_line_id uuid not null references public.iaist_product_lines(id),
  product_type_id uuid references public.iaist_product_types(id),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, summary text, image_id uuid references public.media_assets(id),
  origin_handoff_id uuid not null references public.iaist_technology_handoffs(id),
  lifecycle_template_id uuid references public.iaist_lifecycle_templates(id),
  current_stage_id uuid references public.iaist_lifecycle_stages(id),
  stage_confirmed_by uuid references public.profiles(id), stage_confirmed_at timestamptz,
  availability_state_id uuid references public.iaist_availability_states(id),     -- null = no availability shown
  availability_set_by uuid references public.profiles(id), availability_set_at timestamptz, availability_reason text,
  jsonld_product_enabled boolean not null default false,      -- Super Admin per-product switch
  featured boolean not null default false, display_order int not null default 0,
  status public.content_status not null default 'draft', is_demo boolean not null default false,
  unique (product_line_id, slug),
  check ((availability_state_id is null) = (availability_set_by is null)),
  check (availability_state_id is null or (availability_reason is not null and availability_set_at is not null)),
  check (status <> 'published' or (current_stage_id is not null and stage_confirmed_at is not null))
  -- std cols
);

create table public.iaist_evidence_records (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.iaist_products(id) on delete cascade,
  kind public.iaist_evidence_kind not null, title text not null,
  media_id uuid not null references public.media_assets(id),   -- shared library, scan status must be 'clean'
  source_ref text not null,
  confirmed_by uuid references public.profiles(id), confirmed_at timestamptz,
  valid_to date,
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.iaist_spec_values (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.iaist_products(id) on delete cascade,
  field_key text not null, value_text text, value_numeric numeric, unit text,
  visibility public.iaist_spec_visibility not null default 'internal',
  evidence_id uuid references public.iaist_evidence_records(id),
  status public.content_status not null default 'draft',
  unique (product_id, field_key),
  check (value_text is not null or value_numeric is not null),
  check (visibility = 'internal' or value_numeric is null or evidence_id is not null)
  -- std cols
);

create table public.iaist_certifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.iaist_products(id) on delete cascade,
  certifying_body text not null, standard_family text not null, scope text, certificate_ref text not null,
  valid_from date not null, valid_to date not null check (valid_to >= valid_from),
  document_asset_id uuid references public.media_assets(id),
  verified boolean not null default false,
  verified_by uuid references public.profiles(id), verified_at timestamptz,
  status public.content_status not null default 'draft',
  check (not verified or (verified_by is not null and verified_at is not null and document_asset_id is not null))
  -- std cols
);

create table public.iaist_manufacturing_sites (
  id uuid primary key default gen_random_uuid(),
  name text not null, model public.iaist_mfg_model not null,
  public_consent boolean not null default false,
  confirmed_by uuid references public.profiles(id), confirmed_at timestamptz,
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.iaist_partners (                   -- text + consent (no shared partners table in foundation)
  id uuid primary key default gen_random_uuid(),
  partner_name text not null, role_kind text not null check (role_kind in
    ('manufacturing','technology','channel','research','project_epc','financial_strategic','government_public',
     'supply_chain','direct_sales','distributor','oem_integration','installer_integrator')),
  regions text[], public_consent boolean not null default false,
  status public.content_status not null default 'draft'
  -- std cols
);
create table public.iaist_agreement_terms (            -- RESTRICTED (Super Admin only)
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.iaist_partners(id), terms text not null, signed_on date
  -- std cols
);

create table public.iaist_markets (
  id uuid primary key default gen_random_uuid(),
  product_line_id uuid not null references public.iaist_product_lines(id), label text not null,
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.iaist_service_terms (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.iaist_products(id) on delete cascade,
  kind public.iaist_service_kind not null, content text not null,
  confirmed_by uuid references public.profiles(id), confirmed_at timestamptz,
  status public.content_status not null default 'draft',
  check (status <> 'published' or confirmed_at is not null)
  -- std cols
);

create table public.iaist_stewardship_programs (
  id uuid primary key default gen_random_uuid(),
  product_line_id uuid not null references public.iaist_product_lines(id),
  kind public.iaist_stewardship_kind not null, content text not null,
  evidence_id uuid references public.iaist_evidence_records(id),
  confirmed_by uuid references public.profiles(id), confirmed_at timestamptz,
  status public.content_status not null default 'draft',
  check (status <> 'published' or (evidence_id is not null and confirmed_at is not null))
  -- std cols
);

create table public.iaist_license_records (            -- licensing_status / show_public / confirmation: Super Admin only
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.iaist_products(id),
  handoff_id uuid references public.iaist_technology_handoffs(id),
  licensing_state_id uuid references public.iaist_licensing_states(id),
  show_public boolean not null default false, reason text, confirmation_ref text,
  confirmed_by uuid references public.profiles(id), confirmed_at timestamptz,
  status public.content_status not null default 'draft',
  check (product_id is not null or handoff_id is not null),
  check (not show_public or (licensing_state_id is not null and reason is not null and confirmed_at is not null))
  -- std cols
);

create table public.iaist_resources (                  -- datasheets, certificates, safety documents, manuals
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.iaist_products(id) on delete cascade,
  evidence_id uuid not null references public.iaist_evidence_records(id),
  display_order int not null default 0, status public.content_status not null default 'draft'
  -- std cols
);

create table public.iaist_org_units (
  id uuid primary key default gen_random_uuid(), name text not null, description text,
  is_independent_function boolean not null default false,
  display_order int not null default 0, status public.content_status not null default 'draft',
  check (name !~* '(laborator|\mlabs?\M|research department)')
  -- std cols
);
create table public.iaist_capabilities (               -- engineering/prototyping/testing capability records
  id uuid primary key default gen_random_uuid(), label text not null, description text,
  confirmed_by uuid references public.profiles(id), confirmed_at timestamptz,
  status public.content_status not null default 'draft',
  check (status <> 'published' or confirmed_at is not null)
  -- std cols
);
create table public.iaist_topics (
  id uuid primary key default gen_random_uuid(),
  section_key text not null, label text not null, description text,
  display_order int not null default 0, status public.content_status not null default 'draft'
  -- std cols
);
create table public.iaist_crosslinks (                 -- research-interface links; shown as "used by the Technology Laboratory"
  id uuid primary key default gen_random_uuid(),
  platform_id uuid references public.platforms(id), page_id uuid references public.pages(id),
  relation_label text not null, display_order int not null default 0,
  status public.content_status not null default 'draft',
  check (platform_id is not null or page_id is not null)
);
create table public.iaist_retired_paths (
  path text primary key check (path like '/technology/ai-scientific-technologies/%' and path !~ '/$'),
  http_status int not null check (http_status in (404,410))
);

create table public.iaist_designations (               -- sign-off / separation-of-duties authority; NOT app_roles
  profile_id uuid not null references public.profiles(id) on delete cascade,
  designation public.iaist_designation not null,
  granted_by uuid not null references public.profiles(id), granted_at timestamptz not null default now(),
  primary key (profile_id, designation), check (granted_by <> profile_id)
);
create table public.iaist_content_grants (             -- Content Admin limited mode, granted by Super Admin
  profile_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('descriptions','media','seo')),
  granted_by uuid not null references public.profiles(id), granted_at timestamptz not null default now(),
  primary key (profile_id, scope)
);
```

Triggers:
- `iaist_origin_gate()` (before update on `iaist_products`): `published` requires `origin_handoff_id` → handoff `state='accepted'` and at least one `iaist_handoff_sources` row.
- `iaist_handoff_accept_guard()`: `state='accepted'` only by Super Admin different from `proposed_by`; requires a source row; `ip_licensing` type also needs the §7 `ip_legal` row; `returned_to_rd` requires a reason.
- `iaist_availability_guard()`: only Super Admin may change `availability_*`, requires `auth.jwt()->>'aal' = 'aal2'` and a reason; `iaist_license_guard()` likewise for `iaist_license_records`.
- `iaist_signoff_gate()`: on transition to `published` (and on `verified`, `confirmed_at` changes), require `publish_approvals` rows per §7, `approved_by <> updated_by`, approver holding the designation.
- `iaist_evidence_guard()`: spec values with `visibility='public'` and numeric value require an evidence row with `confirmed_at` set and not expired (`valid_to >= current_date`); evidence `media_id` must be `clean`.
- `iaist_no_ai_scope()`: before insert/update on `pages`, `iaist_*` text tables and `iaist_retired_paths`: reject new paths under `I` containing segments `api|apis|sdk|models|model|marketplace|developers|developer-portal|api-keys|billing|ai-solutions`, and `pages.path` outside the §2 tree.
- `iaist_designation_guard()`: only Super Admin grants/revokes; no self-grant; audit-logged. **Quality independence:** reject `quality_safety` on a profile holding `product_engineering` or `sales_channels` and the reverse.
- `iaist_column_guard()`: Content Admin may update only description/summary, media and SEO columns, and only where an `iaist_content_grants` row matches; everything else raises.
- Slug immutability after publish; standard audit and snapshot triggers.

Public views (the ONLY anon surface; `security_barrier`, whitelisted columns, each filters `status='published' and archived_at is null and not is_demo`): `public_iaist_lines`, `public_iaist_product_types` (public field definitions only), `public_iaist_products` (joins accepted handoff; availability only when set and `is_available` per owner vocabulary), `public_iaist_specs` (`visibility='public'` and evidence confirmed and unexpired), `public_iaist_certifications` (`verified and current_date between valid_from and valid_to`), `public_iaist_resources` (clean, unexpired, confirmed evidence), `public_iaist_handoffs` (type label, line, state label, linked project title when that project is published; no package state), `public_iaist_sites`, `public_iaist_partners` (consent only, never terms), `public_iaist_markets`, `public_iaist_service_terms`, `public_iaist_stewardship`, `public_iaist_licensing` (`show_public`), `public_iaist_lifecycle`, topics/org/capabilities views. `revoke all on all tables from anon`.

## 6. RLS

RLS enabled on every table above.
```sql
create function public.has_iaist_designation(d public.iaist_designation) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.iaist_designations where profile_id = auth.uid() and designation = d) $$;
create function public.has_iaist_grant(s text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.iaist_content_grants where profile_id = auth.uid() and scope = s) $$;
```
- **Content tables**: `select` for admins (`is_admin()`), except System Admin gets configuration/health views only (no content tables). `insert`/`update` for Super Admin; Content Admin only for draft/in_review rows and only through `iaist_column_guard()` with a matching grant. No `delete` (soft delete via `archived_at`).
- **Super-Admin-only columns** (column trigger, not UI): `availability_*`, `licensing_state_id`, `show_public`, `confirmation_ref`, `confirmed_*`, `verified*`, `accepted_*`, `state`, `jsonld_product_enabled`, `featured`, `slug`, `status → approved/published/archived`, `public_consent`, `is_baseline`.
- **Restricted records:**
  - `iaist_agreement_terms`: Super Admin only (no designation can read; no Content Admin or System Admin policy).
  - `iaist_spec_values` with `visibility='internal'`, and `iaist_technology_handoffs.package_checklist_state`: readable by Super Admin and holders of `product_engineering` or `quality_safety`; never by anon or Content Admin.
  - `iaist_evidence_records` with kind `sds`/`test_report` pending confirmation: Super Admin and `quality_safety` only until confirmed.
```sql
create policy terms_sa on public.iaist_agreement_terms for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy spec_internal_read on public.iaist_spec_values for select to authenticated
  using (visibility = 'public' and public.is_admin()
         or public.is_super_admin()
         or public.has_iaist_designation('product_engineering')
         or public.has_iaist_designation('quality_safety'));
```
  Reads of restricted tables go through a SECURITY DEFINER RPC that writes `audit_log`.
- **Quality independence:** `quality_safety` holders sign off and write Quality, Safety & Certification rows (certifications, safety evidence, `quality-certification` topics/sections); `product_engineering` and `sales_channels` holders have no write path to them. The exclusion trigger in §5 keeps one person from holding both sides.
- `iaist_designations`, `iaist_content_grants`: Super Admin select/insert/delete; holders select their own rows.
- Contact/support submissions are inserted only by an Edge Function (Turnstile + rate limit); staff profiles shown only with recorded consent.
- pgTAP proves: anon sees no base table; anon sees only published, non-demo view rows; a product without an accepted handoff cannot publish; an expired certification disappears from the view; a public numeric spec without confirmed evidence is rejected; Content Admin without grant cannot write, and with a `descriptions` grant cannot change availability; Super Admin-only column triggers fire; the `quality_safety` exclusion rejects both orders.

## 7. Publish-approval gates (via `publish_approvals`)

`publish_approvals(content_type, content_id, required_signoff_role, status, approved_by, approved_at)`. `required_signoff_role` is a data value equal to an `iaist_designation` name or `super_admin`; never a new `app_role`. **Publishing itself is Super Admin only.** Approver never equals author.

| Content | Required sign-off rows |
|---|---|
| Handoff `accepted` | `super_admin` (different from proposer); plus `ip_legal` when type is IP & Licensing |
| Product publish | accepted origin handoff (trigger) AND `quality_safety` if it carries any public spec, certification or safety document; then Super Admin publishes |
| `iaist_evidence_records` confirmation | `quality_safety` |
| Public numeric spec values | `quality_safety` (evidence required by CHECK/trigger) |
| `iaist_certifications.verified` | `quality_safety` AND Super Admin verification |
| Safety documents (kind `sds`) and `quality-certification` sections | `quality_safety` |
| Environmental claims / `iaist_stewardship_programs` | `quality_safety` (evidence required) |
| `iaist_service_terms` (warranty, RMA) | `super_admin` |
| `iaist_license_records.show_public`, IP business-asset content | `ip_legal` AND Super Admin (AAL2) |
| Partner or site with `public_consent`; agreement-derived content | `super_admin` |
| Product `availability_state_id` | Super Admin only, AAL2, reason, audit (no inference; no other path) |

Editing a published item resets it to `in_review` and invalidates earlier approval rows. Rejections require a reason. Rollback requires the same sign-off. Approvals appear in the audit log and the ASTMS approvals queue.

## 8. Admin module (ASTMS, `apps/admin`)

Screens: Product Lines and Product Types (spec field-definition editor with public/internal visibility); Products (stage confirmation, availability panel with AAL2 step-up and reason, origin handoff picker, JSON-LD switch); Technology Handoffs (type, line, source picker over `research_projects` and `pipelines`, package checklist, accept/return); Lifecycle Templates; Evidence & Documents; Specifications; Certifications; Manufacturing Sites; Partners and Channels; Agreement Terms (Super Admin only); Markets & Applications; Service Terms; Stewardship Programs; Licensing Records; Organization Units; Capabilities; Topics; Cross-links; Retired Paths; Resources; Pages (Section Builder); Media; Visibility/Status/Featured/Ordering; SEO; Analytics (page views only, no personal data); Publish Approvals queue (by designation); Revisions; Audit viewer; Designations and Content Grants (Super Admin).
- **Super Admin:** full control and publish; availability, certification verification, licensing, handoff acceptance; designations and grants.
- **System Admin:** technical ASTMS infrastructure only (cache, revalidation, reindex, storage and scan health); no content routes.
- **Content Admin:** limited mode, only within granted scopes (descriptions, media, SEO text); submits for review; never availability, public specs, certifications, licensing, safety documents, agreement terms, handoff acceptance.
- Admin domain `noindex`; MFA TOTP mandatory; sensitive actions require AAL2.

## 9. Data-driven lifecycle visualization

`<LifecycleDiagram>` renders from `public_iaist_lifecycle`: per published line and its lifecycle template, each stage returns `key, label, group_key, position, product_count` (published, non-demo products whose confirmed `current_stage_id` is that stage); per line `handoff_counts` by `state`; `returned_to_rd_count`; `stewardship_count` (published programs).
- **Overall shape** (SVG): Institute → Technology Laboratory → Validated Technology → Technology Handoff → Product Development → Testing & Certification → Manufacturing → Supply Chain → Sales/Channels → Customer → Service & Warranty → Stewardship & End-of-Life → Field Data & Feedback → return arrow to R&D (Institute). Quality, Safety & Certification renders as its own node.
- **Three routes** (A Solar PV, B Batteries, C Sensor Devices, plus any added line) are visually distinct lanes generated from the line's `lifecycle_template` stages; a fourth line appears with no code change. Stage labels are structure, not claims.
- Stage badge: count of published products currently at that stage, as text. No percentages, completion colouring, progress bars or "available" colouring. A product's current stage is shown by text.
- Handoff overlay: counts by state (`proposed`, `in_review`, `accepted`, `returned_to_rd`); zero shows "No published handoffs yet". Loop arrow badge = `returned_to_rd_count` plus `stewardship_count`, linking to `sustainability`.
- With no published data render structure only, labeled "Process overview", without counts.
- Required: keyboard navigation in flow order, `aria-label` per node ("Pilot Line, 1 published product"), `prefers-reduced-motion`, "table view" toggle, no static image. Revalidation tag `iaist-lifecycle` on any publish.

## 10. SEO

Per-page and per-product `seo_meta` (title, description, OG image, canonical without trailing slash); missing SEO warns and falls back, never blocks. JSON-LD: `BreadcrumbList` always; `Organization` (sub-brand) on Home; `CollectionPage`+`ItemList` on portfolio and line pages. **`Product` JSON-LD is off by default** and emitted only when `jsonld_product_enabled` is set by Super Admin for that product, with only name, description, image and category; **never** `offers`, price, `aggregateRating`, `review`, performance figures or certifications. Sitemap and `robots`: published pages and products only; retired AI paths are excluded and return 404/410; never restricted data, agreement terms or admin. Analytics use the foundation's fixed event set, no PII, no third-party scripts. Revalidation by Database Webhook → Edge Function → `/api/revalidate` with tags `iaist`, `iaist-product:<line>/<slug>`, `iaist-lifecycle`, `nav`.

## 11. Acceptance checklist

- [ ] Every route in §2 renders from `pages` + ASTMS tables; Quality, Safety & Certification is top-level; the three lines have identical structure.
- [ ] No AI model, API, SDK, developer-portal, marketplace or enterprise-AI content exists in routes, nav, sitemap, search index or cross-links; retired paths return 404/410 with no redirect; the canary scan passes; inquiries route to ModelGateway.
- [ ] Every published product has `origin_handoff_id` to an `accepted` handoff with at least one source (`research_projects` and/or `pipelines`); publishing without it is rejected (trigger test).
- [ ] The department, Technology Laboratory and branch are never conflated; Materia42™ and LabSynape appear only as "used by the Technology Laboratory" cross-links; no Materia X, Materon.OS or ISCF/ModelForge/ModelGateway ownership.
- [ ] No spec value, performance figure, certification, safety statement, availability or licensing status appears without a verified record: numeric public spec without confirmed evidence rejected; expired certification hidden by view; availability changes require Super Admin AAL2 plus reason and are never defaulted or inferred.
- [ ] Content Admin works only within grants and cannot touch the Super-Admin-only columns (trigger tests); publish is Super Admin only.
- [ ] Restricted data (agreement terms, internal specs, handoff checklists, unconfirmed safety evidence) is unreadable by anon, Content Admin and System Admin.
- [ ] Quality independence: `quality_safety` exclusion trigger and pgTAP show sales and engineering holders cannot write or approve Quality rows.
- [ ] Super Admin can add a fourth Product Line with types, template and products with zero frontend code changes; its lane appears in the diagram.
- [ ] Lifecycle visualization changes after publishing a product or handoff, shows the loop to R&D, and has a table view.
- [ ] Honest empty states ("No confirmed products yet"); no placeholder product, customer, partner, factory or supplier; no demo data in production; `Product` JSON-LD is off by default.
- [ ] Lighthouse performance ≥ 90 and accessibility ≥ 95; axe clean; WCAG 2.2 AA.

## 12. Anti-patterns (do not do)

- Do not add, describe or link AI models, APIs, SDKs, developer platforms, AI agents, marketplaces or enterprise AI as IAI&ST products or routes; do not redirect old AI paths into anything.
- Do not treat IAI&ST as a laboratory or claim discoveries, validations or research results; do not merge the department, the Technology Laboratory and the branch.
- Do not present Materia42™, LabSynape™, ISCF, ModelForge™ or ModelGateway™ as IAI&ST departments, products or owned infrastructure.
- Do not invent products, specs, performance numbers, certifications, safety statements, warranties, prices, customers, partners, factories or suppliers; do not default or infer availability or licensing status.
- Do not publish a product without an accepted Technology Handoff; do not copy Institute text.
- Do not hard-code product lines, lifecycle stages, spec vocabularies, availability labels or topic text in components; do not share stage or spec vocabularies across lines.
- Do not let Content Admin change availability, public specs, certifications, licensing, safety documents, agreement terms or handoff acceptance.
- Do not add roles beyond the three `app_role`s (designations and grants are data); do not use the service role in public render paths; do not write AWS/S3/Cognito code; do not skip RLS.
