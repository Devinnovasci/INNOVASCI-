# BRANCH 03 — INNOVASCI SMART AGRICULTURE & FOOD SAFETY (ISA&FS) — `/technology/smart-agriculture-food-safety` — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, roles, workflow states, conflict decisions and the shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 27 sub-master prompts, its 8-phase plan and its AWS notes (translated to Vercel + Supabase). Build order is the foundation's §8 order.

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build **InnovaSci Smart Agriculture & Food Safety (ISA&FS)**: a full corporate sub-website, built in `apps/web`, for InnovaSci's **Agricultural Product/Production & Food-System Organization**, governed by a private **Smart Agriculture & Food Safety Management System (SAFSMS)** module in `apps/admin`. It is a commercialization branch, not a products page and not a research unit. It receives validated agricultural and food innovations from the Institute (IIR&D) through a formal Development Handoff and carries them through Product Development, Regulatory and Quality & Food Safety, Production, Supply Chain, Market Access, Commercialization, Market and Product Stewardship. Stewardship feeds back to R&D, so the lifecycle is a closed loop.

Deliver: migrations, RLS, SAFSMS admin module, public sub-site, data-driven lifecycle visualization, SEO, tests, README.

## 2. Route tree (canonical, lowercase, NO trailing slash)

Base `B = /technology/smart-agriculture-food-safety` (the branch's `branches` row has `destination_type='INTERNAL'`, same-tab launch).

```
B                                  Home (hero, lifecycle visualization, portfolio teaser, Quality & Food Safety, stewardship, CTA)
B/about                            Who We Are · Mission · Vision · Approach · Leadership · Organization · Governance
B/portfolio                        Agricultural & Food Portfolio (all categories)
B/portfolio/[category-slug]        One page per portfolio category (data-driven)
B/product-development
B/production-processing
B/quality-food-safety              TOP-LEVEL, equal prominence with product-development and regulatory-compliance
B/regulatory-compliance
B/market-access
B/commercialization
B/supply-chain
B/partnerships
B/rd-innovation                    Consumer-side view of the Institute relationship + published Development Handoff summary
B/sustainability
B/farmers-customers
B/product-stewardship
B/products                         Only production-ready/commercial products
B/products/[product-slug]
B/careers                          Filtered view of the global Careers data (branch tag)
B/news-events                      Filtered view of the global Media & Insights data (branch tag)
```
All route segments after `B` other than `[category-slug]` and `[product-slug]` are reserved. Never create `B/labs`, `B/laboratories`, `B/dry-lab`, `B/wet-lab`, `B/testing-lab` or a slug that contains `lab` as a unit name (DB trigger in §5 enforces it for `pages`). Nav inside the sub-site is built from `pages` rows plus `safs_topics`, in the order above. Breadcrumbs: Home › Branches › ISA&FS › page. Old shorthand `/smart-agriculture-food-safety` and any trailing-slash form 308-redirect to the canonical route.

## 3. Locked boundaries (preserve every rule; each has a test in §11)

1. **ISA&FS is not a laboratory.** It is never modeled as `ISA&FS → Labs`. Its organization units are: Product Development, Regulatory, Quality & Food Safety, Production, Processing, Supply Chain, Market Access, Marketing, Sales, Commercialization (all `safs_topics` rows, section `organization`, none containing "lab").
2. **AgriIntelliX Dry Lab and AgriIntelliX Autonomous Wet Laboratory stay under the Institute** (Department of Smart Agriculture & Food Systems, IIR&D). ISA&FS never lists, owns or links them as its own. AgriIntelliX is a shared platform: ISA&FS links to `/platforms/agriintellix` and never presents it as owned. Cross-breeding and every other scientific breeding experiment are Institute research. The "Cross-Breeding Programs" topic under Product Development shows only resulting validated varieties and their handoff status, never experimental or research data.
3. **No testing/analytical laboratory claim** (ownership or capability) unless a published `safs_testing_providers` row of type `innovasci_rd_facility` (within its confirmed scope) or `owned_lab` confirms it. Otherwise testing is described only through whichever published providers exist: InnovaSci R&D facility, external accredited laboratory, contract testing organization, manufacturing partner. With zero published providers, the section says "Testing arrangements will be published when confirmed."
4. **Quality & Food Safety is a top-level function**: own route, own nav slot at the same level as Product Development and Regulatory & Compliance, never a subsection of Farmers, Sustainability or Supply Chain.
5. **Four commercialization routes** are recorded on every Development Handoff in `handoff_route`: `internal` (Institute → Handoff → ISA&FS → Production → Market), `co_development` (… Strategic Partner → Co-Development → Registration → Market), `licensing` (… IP → Technology Transfer → Licensing Partner → Market), `technology_transfer` (agricultural technology to InnovaSci AI & Scientific Technologies; owner of the result is that branch, never ISA&FS). The route decides which organization is shown as downstream owner.
6. **Closed-loop stewardship**: Market → Farmer/Customer feedback → Product Stewardship → data & evidence → Institute → next-generation product. Only **aggregate, staff-authored, sign-off-approved insights** (`safs_stewardship_insights`) are public. Individual complaint, safety and corrective-action data (`safs_stewardship_records`, `safs_qfs_records`) is confidential: no public view, no anon grant, no export, never in sitemap, search index, JSON-LD, analytics or logs.
7. **No stage inflation**: a product or candidate is never shown at a stage, regulatory status or availability beyond what a confirmed record states. Products appear at `B/products` only after `commercial_confirmed_at` is set by Super Admin.
8. **Regulatory, food-safety and farmer/customer safety content** is database content (`safs_claims`), never hard-coded, and goes live only after a recorded sign-off (§7).
9. Institute content is cross-linked by ID/URL, never copied (Institute owns research; Platforms owns AgriIntelliX content; Branches owns the branch card).
10. Foundation rules apply: no fabrication, honest empty states, `is_demo` rows excluded in production, English default and i18n-ready.
11. Technology transfer (route 4) goes to IAI&ST, whose commercial scope is advanced materials (foundation decision 1). Show route 4 as "Technology transfer to InnovaSci AI & Scientific Technologies" using only the label and the handoff record. Do not describe AI models, APIs or software as products here. Any product-type wording for route 4 is `TODO-from-owner`.

## 4. Sections and data sources

Every page is a `pages` row (`path` = full route) plus ordered `page_sections` (Section Builder). Structured sections read the tables named below. Page text lives in the DB.

| Route / section | Content | Data source |
|---|---|---|
| Home hero, About, Sustainability, Careers/News intros | CMS copy | `pages`, `page_sections` |
| Home lifecycle visualization | Stages, counts, route mix, loop | `safs_lifecycle_stages`, view `public_safs_lifecycle` (§9) |
| `portfolio`, `portfolio/[slug]` | Category cards and per-category product list at SAFSMS-confirmed stage | `safs_portfolio_categories`, `public_safs_products` |
| Portfolio taxonomy (seeded, draft, labels only) | Seeds & Planting Materials, Crop Varieties, Crop Improvement, Cross-Bred Varieties, Biofertilizers, Biopesticides, Biocontrol Products, Biostimulants, Soil Health Products, Agricultural Inputs, Plant Biotechnology Products, Food Products, Food Ingredients, Smart Agriculture Solutions | `safs_portfolio_categories` (Super Admin can add more with no code change; "Smart Agriculture Solutions" appears in the source's nav tree but not in its locked 13-item list: seed it as draft and let Super Admin confirm) |
| `product-development` | Topic cards (Seed Development, Crop Improvement, Cross-Breeding Programs*, Variety Development, bio-input development, Soil Health, Agricultural Input, Food Product/Ingredient, Product Optimization, Product Lifecycle Management) | `safs_topics` (section `product_development`) + published products by stage |
| `production-processing` | Seed multiplication, crop production, input and bio-input production, post-harvest, processing, food manufacturing, packaging, storage, manufacturing partnerships | `safs_topics`, `safs_partnerships` (type manufacturing, consent only) |
| `quality-food-safety` | QA, QC, Food Safety (food quality, microbiological safety, contaminant control, testing coordination, traceability, supplier quality, standards, FSMS), agricultural product safety, seed quality, input quality, product standards, QMS; Testing arrangements block | `safs_topics` (section `quality_food_safety`), `public_safs_testing_providers`, `safs_claims` (safety kinds, approved only) |
| `regulatory-compliance` | Agri/Seed/Fertilizer/Biopesticide/Food regulatory affairs, registration, documentation, standards & certifications, regulatory intelligence; per-product status list | `safs_topics`, `public_safs_regulatory` |
| `market-access`, `commercialization`, `supply-chain` | Topic lists as in the source (§3 above) | `safs_topics` |
| `partnerships` | Partner types and consented named partners | `safs_partnerships` via `public_safs_partnerships` |
| `rd-innovation` | Institute and AgriIntelliX collaboration (links), research-to-product translation, co-development; published handoff summary: category, handoff kind, route, linked Institute project title | `safs_topics`, `public_safs_handoffs` |
| `farmers-customers` | Farmer programs, support, product education, knowledge, technical and customer support, feedback form | `safs_topics`, `claims` (kind `farmer_customer_safety_info`, approved only), `form_submissions` (topic `safs_feedback`) |
| `product-stewardship` | Monitoring areas, loop explainer, aggregate insights | `safs_topics`, `public_safs_insights` |
| `products`, `products/[slug]` | Commercial products: description, category, confirmed stage, approved claims, safety information | `public_safs_products` (commercial only), `public_safs_claims` |
| `careers`, `news-events` | Global items tagged to this branch | global tables filtered by `branch_id` (the `branches` row for ISA&FS) |

`*` = display category only (§3 rule 2).

Empty states: "No published products yet", "Testing arrangements will be published when confirmed", "Insights will be published when available". Never a placeholder product, partner, testimonial or approval.

Farmer/customer-facing pages: plain-language copy, reading-level hint field in the editor, and a mandatory plain-language review checkbox before submission (gate in §7).

## 5. Supabase schema

Extends the foundation (`content_status`, `profiles`, `media_assets`, `branches`, `research_projects`, `publish_approvals`, `pages`, `page_sections`, `audit_log`, helper functions). Migration `supabase/migrations/0400_isafs.sql`. All tables get the standard columns (`created_at/by`, `updated_at/by`, `archived_at`) via a macro or repeated; shown abbreviated below as `-- std cols`.

```sql
create type public.safs_handoff_route as enum ('internal','co_development','licensing','technology_transfer');
create type public.safs_testing_provider_type as enum
  ('innovasci_rd_facility','external_accredited_lab','contract_testing_org','manufacturing_partner','owned_lab');
create type public.safs_regulatory_type as enum ('agricultural','seed','fertilizer','biopesticide','food');
create type public.safs_claim_kind as enum ('regulatory_status','food_safety_claim','farmer_customer_safety_info');
create type public.safs_feedback_type as enum ('performance','quality','safety','complaint');
create type public.safs_feedback_source as enum ('farmer','customer');
create type public.safs_severity as enum ('low','medium','high','critical');
create type public.safs_case_status as enum ('open','investigating','corrective_action','closed');
create type public.safs_designation as enum ('regulatory','quality_food_safety');

create table public.safs_portfolio_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, description text, thumbnail_id uuid references public.media_assets(id),
  display_order int not null default 0, is_visible boolean not null default true,
  status public.content_status not null default 'draft', is_demo boolean not null default false
  -- std cols
);

create table public.safs_lifecycle_stages (          -- the lifecycle is data; labels seeded from the source flow
  id uuid primary key default gen_random_uuid(),
  key text not null unique, label text not null, description text,
  position int not null, lane text not null default 'main',  -- 'rd' | 'main' | 'market' | 'loop'
  loops_to_rd boolean not null default false,
  status public.content_status not null default 'draft'
);

create table public.safs_handoff_kinds (             -- 13 kinds from the source, seeded as draft rows
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, label text not null, display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create table public.safs_development_handoffs (
  id uuid primary key default gen_random_uuid(),
  source_project_id uuid not null references public.research_projects(id),   -- IIR&D ResearchProject
  product_category_id uuid references public.safs_portfolio_categories(id),
  kind_id uuid references public.safs_handoff_kinds(id),
  handoff_route public.safs_handoff_route not null,
  candidate_profile text, scientific_rationale text, experimental_field_evidence text,
  computational_evidence text, safety_food_safety_findings text, production_readiness text,
  ip_status text, regulatory_strategy text, commercialization_plan text,   -- internal package: never in public views
  receiving_entity text,                       -- required when handoff_route='technology_transfer'
  status public.content_status not null default 'draft',
  approved_by uuid references public.profiles(id), approved_at timestamptz,
  is_demo boolean not null default false,
  check (handoff_route <> 'technology_transfer' or receiving_entity is not null),
  check (status not in ('approved','published') or (approved_by is not null and approved_at is not null))
  -- std cols
);
create index on public.safs_development_handoffs(source_project_id);

create table public.safs_products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.safs_portfolio_categories(id),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null, summary text, description text, image_id uuid references public.media_assets(id),
  handoff_id uuid references public.safs_development_handoffs(id),           -- nullable per source
  stage_id uuid references public.safs_lifecycle_stages(id),
  stage_confirmed_by uuid references public.profiles(id), stage_confirmed_at timestamptz,
  commercial_confirmed_by uuid references public.profiles(id), commercial_confirmed_at timestamptz,
  featured boolean not null default false, display_order int not null default 0,
  status public.content_status not null default 'draft', is_demo boolean not null default false,
  check (status <> 'published' or (stage_id is not null and stage_confirmed_at is not null)),
  check ((commercial_confirmed_at is null) = (commercial_confirmed_by is null))
  -- std cols
);
create index on public.safs_products(category_id, display_order);

create table public.safs_regulatory_records (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.safs_products(id) on delete cascade,
  regulatory_type public.safs_regulatory_type not null, authority text not null,
  status_label text not null,           -- exact confirmed status wording, e.g. as recorded; never inferred
  record_date date, document_id uuid references public.media_assets(id),
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.safs_claims (       -- every regulatory / food-safety / farmer-customer safety statement
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.safs_products(id) on delete cascade,
  page_section_id uuid references public.page_sections(id) on delete cascade,
  kind public.safs_claim_kind not null, body text not null,
  regulatory_record_id uuid references public.safs_regulatory_records(id),
  plain_language_reviewed boolean not null default false,
  status public.content_status not null default 'draft',
  check (product_id is not null or page_section_id is not null),
  check (kind <> 'regulatory_status' or regulatory_record_id is not null)
  -- std cols
);

create table public.safs_testing_providers (
  id uuid primary key default gen_random_uuid(),
  type public.safs_testing_provider_type not null,
  provider_name text, related_product_id uuid references public.safs_products(id),
  scope_note text, confirmed_by uuid references public.profiles(id), confirmed_at timestamptz,
  status public.content_status not null default 'draft',
  check (type not in ('innovasci_rd_facility','owned_lab') or (confirmed_at is not null and scope_note is not null)),
  check (status <> 'published' or provider_name is not null)
  -- std cols
);

create table public.safs_partnerships (
  id uuid primary key default gen_random_uuid(),
  partner_name text not null, partnership_type text not null,
  related_product_id uuid references public.safs_products(id), agreement_date date,
  public_consent boolean not null default false,
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.safs_qfs_records (                 -- RESTRICTED
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.safs_products(id),
  record_type text not null, severity public.safs_severity not null,
  case_status public.safs_case_status not null default 'open',
  detail text, reported_at timestamptz not null default now(),
  access_level text not null default 'restricted' check (access_level = 'restricted')
  -- std cols
);

create table public.safs_stewardship_records (         -- RESTRICTED, confidential
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.safs_products(id),
  feedback_type public.safs_feedback_type not null, source public.safs_feedback_source not null,
  case_status public.safs_case_status not null default 'open',
  detail text, corrective_action text, submission_id uuid references public.form_submissions(id)
  -- std cols
);

create table public.safs_stewardship_insights (        -- staff-authored aggregate; the ONLY public stewardship content
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.safs_products(id),
  theme text not null, summary text not null, period_start date, period_end date,
  linked_project_id uuid references public.research_projects(id),   -- the Institute project it informs
  status public.content_status not null default 'draft'
  -- std cols
);

create table public.safs_partners_stub_note ();  -- (omit; see note) 

create table public.safs_topics (                      -- section bullet items from the source trees; labels only
  id uuid primary key default gen_random_uuid(),
  section_key text not null, label text not null, description text,
  display_order int not null default 0, status public.content_status not null default 'draft',
  check (label !~* '(dry lab|wet lab|laborator|\mlabs?\M)' or section_key = 'rd_institute_links')
);

create table public.safs_designations (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  designation public.safs_designation not null,
  granted_by uuid not null references public.profiles(id), granted_at timestamptz not null default now(),
  primary key (profile_id, designation), check (granted_by <> profile_id)
);
```
(Remove the `safs_partners_stub_note` line when pasting; it is a reminder that partners are NOT a shared stub: ISA&FS stores `partner_name` as text with `public_consent`.)

Seed (structure only, all `draft`): lifecycle stages from the source flow (Discovery → Experimentation → Validation, Agricultural Innovation, Development Handoff, Product Development, Regulatory & Compliance, Quality & Food Safety, Production/Processing, Supply Chain, Market Access, Commercialization, Market, Farmers/Customers, Market Feedback, Future Product; last stage `loops_to_rd=true`), the 13 handoff kinds (Improved Seed, New Crop Variety, Cross-Bred Variety, Plant Trait, Biofertilizer Candidate, Biopesticide Candidate, Biocontrol Candidate, Biostimulant, Soil Health Product, Agricultural Input, Food Product, Food Ingredient, Processing Technology, Agricultural Technology; the source draws 14 boxes, seed all 14), portfolio categories, topics (labels from the source trees). No products, partners, providers, claims, descriptions.

Triggers:
- `safs_signoff_gate()` (before update on `safs_claims`, `safs_regulatory_records`, `safs_products`, `safs_development_handoffs`, `safs_stewardship_insights`, `safs_testing_providers`): when `status` changes to `published`, require a `publish_approvals` row for (`content_type`, `content_id`) with `status='approved'`, `approved_by <> updated_by`, and `approved_by` holding the matching designation (see §7). Also blocks `published` for a product when `commercial_confirmed_at` is null and the target is `/products`.
- `safs_no_lab_pages()` (before insert/update on `pages`): reject paths under `B` whose segments match `lab|labs|laborator(y|ies)|dry-lab|wet-lab|testing-lab`.
- `safs_designation_guard()`: only Super Admin may insert/delete `safs_designations`, no self-grant, audit-logged.
- Standard `set_updated_at`, audit, revision-snapshot triggers; slug immutability after publish.

Public views (the ONLY anon surface; `security_barrier`, owned by a restricted role, columns whitelisted):
`public_safs_products`, `public_safs_claims`, `public_safs_regulatory`, `public_safs_handoffs` (kind label, route, category, project title only when the project is published; NEVER the package text columns), `public_safs_testing_providers`, `public_safs_partnerships` (only `public_consent`), `public_safs_insights`, `public_safs_lifecycle`, plus category/topic views. Each filters `status='published' and archived_at is null and not is_demo`. `revoke all on all base tables from anon`.

## 6. RLS

RLS enabled on every table above. Helpers (SECURITY DEFINER, `set search_path = ''`):
```sql
create function public.has_safs_designation(d public.safs_designation) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.safs_designations
                 where profile_id = auth.uid() and designation = d) $$;
```
- **Content tables** (categories, products, handoffs, claims, regulatory, testing, partnerships, topics, insights, stages, kinds): `select` for `authenticated` admins (`public.is_admin()`); `insert`/`update` for Super Admin, or Content Admin limited to `status in ('draft','in_review')` and excluding the Super-Admin-only columns; no `delete` (soft delete via `archived_at`).
- **Super-Admin-only columns** (column trigger, not UI): `handoff_route`, `source_project_id`, `stage_id`, `stage_confirmed_*`, `commercial_confirmed_*`, `status → approved/published/archived`, `approved_*`, `featured`, `slug`, `type`/`confirmed_*` on testing providers.
- **Restricted records** (`safs_qfs_records`, `safs_stewardship_records`): no anon policy. Read/write only by designation holders. Super Admin without the designation sees nothing, as the source requires, "regardless of general Super Admin scope".
```sql
create policy qfs_read  on public.safs_qfs_records for select to authenticated
  using (public.has_safs_designation('quality_food_safety'));
create policy qfs_write on public.safs_qfs_records for all to authenticated
  using (public.has_safs_designation('quality_food_safety'))
  with check (public.has_safs_designation('quality_food_safety'));
-- identical pair on public.safs_stewardship_records
```
  Reads of restricted tables are written to `audit_log` through a SECURITY DEFINER read RPC `safs_read_restricted(table, id)`; the admin UI uses only that RPC. Content Admin and System Admin get no policy on these tables.
- `safs_designations`: Super Admin select/insert/delete; designation holders can select their own row.
- `form_submissions` for feedback: inserted only by an Edge Function (Turnstile + rate limit); a trigger copies it into `safs_stewardship_records` (service role). Public never reads either table.
- pgTAP proves: anon sees no base table row; anon sees only published, non-demo view rows; Content Admin cannot read restricted tables; a Super Admin without designation cannot read them; a holder can.

## 7. Publish-approval gates (via `publish_approvals`)

`publish_approvals(content_type, content_id, required_signoff_role, status, approved_by, approved_at)`. For ISA&FS, `required_signoff_role` values are `regulatory`, `quality_food_safety`, `super_admin` (a data value matching a `safs_designation`, not a new `app_role`).

| Content | Required sign-off | Rule |
|---|---|---|
| `safs_claims` kind `regulatory_status` | `regulatory` | approver holds designation `regulatory`, differs from author |
| `safs_regulatory_records` | `regulatory` | same |
| `safs_claims` kind `food_safety_claim` or `farmer_customer_safety_info` | `quality_food_safety` | plus `plain_language_reviewed = true` for the farmer/customer kind |
| `page_sections` of safety type on `quality-food-safety`, `farmers-customers`, `products/*` | `quality_food_safety` | handled by the same trigger through `content_type='page_section'` |
| `safs_products` set to commercial (`commercial_confirmed_at`) or any stage change on a published product | `regulatory` AND `quality_food_safety` (two rows) | then Super Admin publishes |
| `safs_development_handoffs` publish | `super_admin` | different Super Admin from the requester when two exist |
| `safs_testing_providers` of type `innovasci_rd_facility` or `owned_lab` | `quality_food_safety` + Super Admin confirmation | proves the laboratory claim |
| `safs_stewardship_insights` | `quality_food_safety` | reviewer confirms no confidential or identifying data |
| `safs_partnerships` with `public_consent` | `super_admin` | |

Editing a published item resets it to `in_review` and invalidates the previous approval row. Rejections require a reason. Approvals appear in the audit log and the SAFSMS approvals queue. Rollback to a prior revision requires the same sign-off.

## 8. Admin module (SAFSMS, `apps/admin`)

Screens: Portfolio Categories; Products (stage and commercial confirmation panel, claims tab); Development Handoffs (create from a picker over `research_projects`, route selector, package form, state); Testing Providers; Partnerships; Regulatory Records; Quality & Food Safety Records (restricted, designation-gated, hidden from the menu for others); Product Stewardship Records (restricted) and Insights (aggregate authoring); Publish Approvals queue (filtered by the user's designations); Lifecycle Stages and Topics; Pages (Section Builder); Media; Visibility/Status/Featured/Ordering; SEO; Analytics (page views only, no personal data); Revisions; Audit viewer; Designations (Super Admin).
- **Super Admin:** full CRUD, stage and commercial confirmation, handoff approval, publish, designations. Does not see restricted records unless designated.
- **System Admin:** operations only (cache, revalidation, search reindex, storage health, form-pipeline health); no content or restricted data.
- **Content Admin:** drafts of descriptions, topics, media and SEO text; submit for review. Cannot touch routes, stage, claims approval, handoffs, designations.
- Admin domain is `noindex`; MFA TOTP mandatory; sensitive actions require AAL2.

## 9. Data-driven lifecycle visualization

`<LifecycleDiagram>` on the Home page renders from `public_safs_lifecycle`, a view returning for each published stage: `key, label, lane, position, loops_to_rd, product_count` (published, non-demo products whose confirmed stage is that stage) and `handoff_count`, plus `route_mix` (counts by `handoff_route` over published handoffs) and `insight_count`.
- Layout: SVG, lanes top-to-bottom as in the source flow (R&D → Agricultural Innovation → Development Handoff → Product Development / Regulatory / Quality & Food Safety in parallel → Production → Supply Chain → Market Access → Commercialization → Market → Farmers/Customers → Market Feedback → Future Product), with a labeled return arrow to R&D. The three parallel functions render side by side with equal visual weight.
- A stage node is clickable to its page or category; its badge shows the count of published products only, never a percentage, progress color or "completion" indicator.
- The four commercialization routes are a switchable overlay driven by `route_mix`; routes with zero handoffs render as structure with "No published handoffs yet".
- When there is no published data, render the structure only, labeled "Process overview", with no counts. Once any product or handoff is published, counts appear. The loop arrow badge shows `insight_count` and links to `product-stewardship`.
- Required: keyboard navigation, focus order following the flow, `aria-label` per node ("Quality & Food Safety, 2 published products"), `prefers-reduced-motion` respected, and a "table view" toggle listing stages and counts as text. No static image. Revalidated via tag `safs-lifecycle` on any publish.

## 10. SEO

Per-page and per-product `seo_meta` (title, description, OG image, canonical without trailing slash). JSON-LD: `BreadcrumbList` on every page; `Organization` (sub-brand of InnovaSci, from CMS) on Home; `CollectionPage`+`ItemList` on portfolio; `Product` only for commercial products and only name, description, image and category: never offers, price, ratings, reviews, certifications or regulatory/safety statements. Sitemap and `robots`: published pages and products only; never restricted data, feedback endpoints or admin. Farmer/customer pages have plain-language meta descriptions. Revalidation by Database Webhook → Edge Function → `/api/revalidate` with tags `safs`, `safs-product:<slug>`, `safs-lifecycle`, `nav`.

## 11. Acceptance checklist

- [ ] Every route in §2 renders from `pages` + SAFSMS tables; Quality & Food Safety sits at the same nav level as Product Development and Regulatory & Compliance.
- [ ] No route, nav item, topic, page or component describes ISA&FS as a laboratory; the trigger rejects lab-named paths; AgriIntelliX Dry Lab and Autonomous Wet Laboratory appear only as cross-links to the Institute.
- [ ] Cross-breeding appears only as validated varieties plus handoff status, always attributed to the Institute.
- [ ] A testing-laboratory claim renders only with a published `innovasci_rd_facility` or `owned_lab` provider row (CI test with and without the row).
- [ ] Every handoff has `source_project_id` referencing a real `research_projects` row and a `handoff_route` of exactly one of the four routes; route 4 requires `receiving_entity`.
- [ ] No product is shown at a stage without `stage_confirmed_at`; `/products` lists only `commercial_confirmed_at` products; no regulatory, safety or farmer/customer safety text is published without the §7 sign-off (trigger tests).
- [ ] Restricted tables are unreadable by anon, Content Admin, System Admin and undesignated Super Admin (pgTAP); complaint data never appears in any public view, sitemap, JSON-LD, analytics or log.
- [ ] Insights are the only public stewardship content and render in aggregate form.
- [ ] Lifecycle visualization changes after publishing a product or handoff and has a table-view alternative.
- [ ] Empty states everywhere; no demo data in production; a new portfolio category or lifecycle stage works with no code change.
- [ ] Lighthouse performance ≥ 90 and accessibility ≥ 95; axe clean; plain-language review gate works.

## 12. Anti-patterns (do not do)

- Do not model `ISA&FS → Labs`, or list, link-as-owned or describe AgriIntelliX Dry Lab/Wet Lab as branch assets.
- Do not present breeding or any research as ISA&FS activity. Do not copy Institute or Platforms text.
- Do not claim a testing laboratory, accreditation, certification, regulatory approval, partner, product or testimonial without a signed-off record. Do not infer commercial availability from stage.
- Do not demote Quality & Food Safety under another section.
- Do not hard-code lifecycle stages, categories, claims, routes or topic text in components.
- Do not expose individual complaint or safety data anywhere public, or let Super Admin role alone read it.
- Do not add roles beyond the three `app_role`s: sign-off authority is a designation row.
- Do not use the service role in public render paths; do not write AWS/S3/Cognito code; do not skip RLS.
