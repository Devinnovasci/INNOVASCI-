# BRANCH 01 — INNOVASCI INSTITUTE OF R&D (IIR&D) (`/research/iird`) — SINGLE MASTER PROMPT

Read `00_FOUNDATION.md` first. It is binding for the stack, brand tokens, navigation, conflict decisions, roles, workflow states and shared core tables. This prompt does not repeat them. Do not ask clarifying questions. This single prompt replaces the source's 28 sub-master prompts, its 8-phase plan and its AWS notes (translated to Vercel + Supabase). Style reference: `PAGE_03_PLATFORMS.md`.

## 1. Role & goal

You are the principal full-stack engineer for InnovaSci AI Labs. Build the **InnovaSci Institute of Research & Development (IIR&D)**, an INTERNAL built-in sub-website of the main site, and its private **Research Management System (RMS)** module in `apps/admin`. IIR&D is a living research ecosystem, not a brochure: Departments → Laboratories → Research Programs / Teams / Projects, Scientists, Publications, IP, Partnerships and Technology Transfer. Every entity on the public site traces to an RMS record. Super Admin can add a fourth Department with its own Laboratory, Programs, Teams and Projects through RMS alone, with zero frontend code change.

IIR&D is the **canonical owner** of `departments`, `research_projects` and `publications` (the foundation's shared core tables). `research_projects` is the foreign-key target of the Pharmaceuticals `development_handoffs.source_project_id`. Deliver migrations, RLS, RMS, public pages, the Research Explorer, the data-driven lifecycle visualization, SEO, tests and a README.

## 2. Full route tree

Base path `/research/iird` (INTERNAL branch destination; the foundation's `/research` page links here and never duplicates content). Lowercase, no trailing slash (308 redirect from trailing-slash variants, including the source's `/research/iird/`). Every dynamic route is generated from published rows.

```
/research/iird                                  Institute home
/research/iird/about                            Overview, Mission, Vision, Research Philosophy, Scientific Strategy,
                                                Leadership, Organizational Structure, Facilities, Governance (sections, anchored)
/research/iird/departments                      Research Departments index
/research/iird/departments/[department-slug]
/research/iird/areas/[area-slug]                Research Area
/research/iird/programs                         index  ·  /programs/[program-slug]
/research/iird/projects                         index  ·  /projects/[project-slug]
/research/iird/portfolio                        Research Portfolio (projects grouped by status)
/research/iird/laboratories                     index  ·  /laboratories/[lab-slug]
/research/iird/researchers                      Scientists index  ·  /researchers/[researcher-slug]
/research/iird/teams                            index  ·  /teams/[team-slug]
/research/iird/leadership                       Scientific Leadership
/research/iird/facilities                       Shared Research Facilities
/research/iird/resources                        Datasets, Models, Software, Workflows, Protocols, Knowledge Graphs, Reports, Tools
/research/iird/resources/[resource-slug]
/research/iird/technology                       Technology & Innovation index  ·  /technology/[technology-slug]
/research/iird/technology/transfer              Three technology-transfer routes
/research/iird/lifecycle                        Research Lifecycle (full diagram)
/research/iird/publications                     index  ·  /publications/[publication-slug]
/research/iird/partnerships
/research/iird/ip
/research/iird/news-events                      News, Research Updates, Events, Conferences, Hackathons, Docathons
/research/iird/news-events/[post-slug]
/research/iird/careers                          Research Positions, Scientific Internships, Students, Collaborators
/research/iird/explore                          Research Explorer (faceted)
```

Primary nav of the sub-site, in this order: HOME · ABOUT THE INSTITUTE · RESEARCH · LABORATORIES · SCIENTISTS & TEAMS · SCIENTIFIC RESOURCES · TECHNOLOGY & INNOVATION · PUBLICATIONS · PARTNERSHIPS · INTELLECTUAL PROPERTY · NEWS & EVENTS · CAREERS. Shared Research Facilities appears in the navigation directly after the three Research Departments (under RESEARCH). The RESEARCH menu is generated from `departments`, never hard-coded to three. "Cross-Functional Teams" does not exist as a nav item.

## 3. Locked boundaries (preserve every rule; each is a test)

**Three-way distinction.** DEPARTMENT = organizational research unit. LABORATORY = physical or digital research environment. COMMERCIAL BRANCH = separate business arm under Branches, never the same entity as a same-named Institute department.

**Locked seed (structural rows, editable only via RMS).** Exactly three Departments, each following Department → Laboratory/Laboratories → Programs / Teams / Projects:
1. Department of AI-Powered Drug Discovery & Precision Medicine: LifeSynthara Dry Lab (`dry`), LifeSynthara Autonomous Wet Laboratory (`wet`).
2. Department of Smart Agriculture & Food Systems: AgriIntelliX Dry Lab (`dry`), AgriIntelliX Autonomous Wet Laboratory (`wet`).
3. Department of AI & Scientific Technology (singular, foundation decision 3): AI Laboratory (`ai`), Technology Laboratory (`tech`).

Six laboratories, six individual lab pages. Research Areas, capability lists and team examples from the source are data entered through RMS, not seeded copy. A fourth Department is created through RMS only. No fourth organizational layer exists. "Cross-Functional Research Teams" is retired. Cross-department collaboration is modeled only as `project_team_members` (a researcher from any department joins a project of any department).

**Platform boundaries.**
- The labs stay under the Institute. LifeSynthara™ and AgriIntelliX™ are platforms the labs USE, never departments. Platform links come only from `laboratory_platform_links` rows pointing at the `platforms` table (single source of truth, Platforms page).
- ISCF is never an Institute sub-lab and is never in `shared_facilities`. Its only permitted relation to the Institute is "provides compute", shown as `relation='compute_from'` on a lab link. The schema has no "owns" relation. A trigger rejects any shared facility named like ISCF / Scientific Compute Fabric.
- Technology Laboratory platforms are **Materia42™** and **LabSynape** (foundation decision 2). Never MateriaX or Materon.OS. They appear only if `platforms` rows exist and a link row exists. Compute reaches the lab from ISCF; models reach the lab from ModelForge via ModelGateway (`relation='models_via'`). ModelForge is never depicted as an engine of LifeSynthara, AgriIntelliX, Materia42 or any department capability. Model-building inside a department is its own capability.
- The AI Laboratory produces general scientific models and technologies. It never replaces or absorbs LifeSynthara or AgriIntelliX domain research. Flow wording: AI Laboratory → Research Model → Validation → Internal Scientific Technology → LifeSynthara / AgriIntelliX.
- Virtual Labs appears on IIR&D only if a `laboratory_platform_links` row to it exists (foundation decision 5). Never hard-code.

**Department ≠ commercial branch.** Department of AI & Scientific Technology (Institute, internal research) is never conflated with InnovaSci AI & Scientific Technologies (IAI&ST, commercial). They are related by technology transfer only. Branch display names always come from `branches.name`, never retyped.

**IAI&ST scope (foundation decision 1, overrides the IIR&D source).** IAI&ST commercializes advanced-materials products only (Solar PV, Batteries, Sensor Devices). AI models, APIs and SDKs are NOT IAI&ST products. The Technology route therefore has two receivers: IAI&ST for advanced-materials/device outputs, and the **ModelGateway platform** for AI model/API/SDK outputs. The source's "Technology Transfer → IAI&ST → Model, API, SDK, Software" is replaced accordingly. `technology_transfers` enforces this in the database (§5).

**No commercialization claims for in-progress research.** The Institute is a discovery and innovation engine, never a commercial business. No clinical, regulatory or commercial claim appears about in-progress research. Project statuses `transferred` and `commercialized` render only as "Transferred to <branch name>" with a link to the branch. Status `commercialized` can be set only when a `technology_transfers` row for the project is `completed` AND approved through `publish_approvals`. Public pages never say a product is marketed.

**Three transfer routes, visually distinct** (different color token, icon and label, never merged): Therapeutic (Institute → Therapeutic Candidate → Development Handoff → Pharmaceuticals), Agriculture (→ Seed/Crop/Agricultural Product → InnovaSci Smart Agriculture & Food Safety, ISA&FS), Technology (→ Research Technology → IP/Open Research → IAI&ST for materials, or ModelGateway for models/APIs). Discovery never implies product commercialization: show an explicit "Technology Transfer" step between discovery and each receiver.

**IP/partnership governance.** Only Super Admin sets IP/patent status, licensing status or partnership agreement terms. Content Admin has no write path to those columns (DB trigger, not only UI). No fourth role. A delegated "Research Admin" is NOT implemented; it remains a future extension point.

**IIR&D Home Page / Research page link.** IIR&D Partnerships is the Institute-level detail behind the global Collaborations & Partnerships teaser: cross-link, never duplicate.

**No fabrication.** Every entity (program, project, researcher, publication, patent, dataset, partnership) must be an RMS row, `status='published'` and `is_demo=false`. Empty departments/labs render an honest empty state ("No published research programs yet"). The source's examples (Project LS-001, "Dr. X", sample programs and teams) are illustrations only and must never be seeded. The hero example text is CMS copy, not hard-coded.

## 4. Sections, with data sources

Every page = `pages` row (slug `research/iird[/…]`) + ordered `page_sections` + the typed tables below. All copy lives in the DB.

| Route | Section (locked order) | Data source |
|---|---|---|
| Home | 01 Hero (CMS text + Question → Discovery → Validation → Innovation → Translation → Impact strip) | `page_sections` type `hero` |
| Home | 02 What We Research | `research_areas` (published, grouped by department) |
| Home | 03 Research Departments | `departments` |
| Home | 04 Research Lifecycle (compact) | `lifecycle_nodes`, `lifecycle_edges`, `lifecycle_node_counts` |
| Home | 05 Featured Research Programs | `research_programs` where `featured` |
| Home | 06 Active Research Projects | `research_projects` where `status='active'` and not confidential |
| Home | 07 Our Laboratories | `laboratories` |
| Home | 08 Scientific Technologies | `research_technologies` |
| Home | 09 Researchers | `researchers` where `featured` |
| Home | 10 Publications | `publications` (latest published) |
| Home | 11 Partnerships | `iird_partnerships` (published only) |
| Home | 12 Research-to-Impact (three routes) | `technology_transfers`, `transfer_route_targets`, `branches` |
| Home | 13 Latest News & Events | `iird_posts` |
| About | Overview…Governance | `page_sections`; Leadership from `researchers` where `is_leader`; Facilities from `shared_facilities` |
| Department | Areas, Laboratories, Programs, Teams, Projects, Publications | `research_areas`, `laboratories`, `research_programs`, `research_teams`, `research_projects`, `publications` filtered by `department_id` |
| Laboratory | Overview · Capabilities · Platforms/Infrastructure · Projects · Teams · Publications · Technologies. Dry: Computational Infrastructure. Wet: Automation, Robotic Systems, Experimental Capabilities, Experiments, Data. AI: AI Model R&D, Model Training, Scientific AI. Technology: Materials Discovery R&D (Solar PV, High-Performance Battery, Sensor Instrument Materials), Laboratory Operating & Orchestration, Platforms (Materia42™, LabSynape), Infrastructure (compute via ISCF, models via ModelForge through ModelGateway) | `laboratories`, `laboratory_capabilities`, `laboratory_platform_links` → `platforms`, plus joins on `laboratory_id` |
| Program | Lead, Department, Participating Teams, Laboratories, Projects, Objectives, Milestones, Publications, Datasets, Outputs | `research_programs`, `program_milestones`, `program_teams`, `program_laboratories`, `scientific_resources` |
| Project | Overview, Research Question, Hypothesis, Objectives, Program, Department, Laboratory, Team, PI, Collaborators, Workflows, Experiments, Datasets, Models, Results, Publications, IP, Status | `research_projects`, `project_team_members`, `scientific_resources` (by `project_id`), `publications`, `ip_assets`. `results` and `experiments` are public only from published rows of those resources. No free-text results field |
| Researcher | Name, Role, Department, Areas, Teams, Projects, Publications, Patents, Datasets, Technologies, ORCID, external profiles | `researchers`, `researcher_links`, `research_team_members`, `project_team_members`, `publication_authors`, `ip_inventors` |
| Resources | Datasets · Scientific Models · Research Software · Workflows · Protocols · Knowledge Graphs · Reports · Tools (Owner, Program, Project, Version, License, Access Level, Citation, Related Publications) | `scientific_resources` |
| Technology | AI for Science, Scientific Foundation Models, Computational Discovery, Autonomous Experimentation, Scientific Robotics, Digital Twins, Scientific Simulation, Knowledge Graphs, Research AI Agents, Scientific Data Technologies | `research_technologies` (rows only; the list is not hard-coded) |
| Technology Transfer | Three routes (§9), explicit transfer step, receiver cards | `lifecycle_*`, `technology_transfers` (public only when published and approved) |
| Publications | Peer-Reviewed, Preprints, Conference, Technical Reports, White Papers, Research Notes, Scientific Communications | `publications`, `publication_authors` |
| IP | Patents, Applications, Inventions, Proprietary Technologies, Software IP, Scientific Models; Licensing/Technology Transfer | `ip_assets` (public columns only) |
| Partnerships | Universities, Research Institutes, Pharma, Biotech, Agricultural, Technology, Clinical, Government; partner lifecycle | `iird_partnerships` |
| Shared Facilities | Scientific Computing, AI & Data Research, Robotics & Automation, Imaging & Characterization, Molecular Analysis, Experimental Support | `shared_facilities` (rows only). A note "InnovaSci Scientific Compute Fabric (ISCF) provides compute to Institute platforms" renders from a `laboratory_platform_links` compute_from row, never as a facility |
| News & Events | News, Research Updates, Events, Conferences, Hackathons, Docathons | `iird_posts` |
| Careers | Research Positions, Internships, Students, Collaborators | `iird_positions`; apply through the global Careers application flow (foundation `cv-uploads` + Edge Function), never a separate form |

## 5. Supabase DDL (migration `supabase/migrations/0500_iird.sql`)

Run after the foundation, branches (0200) and platforms (0300) migrations. Assumes `branches(id, slug, name)` and `platforms(id, slug)`. Slugs assumed `pharmaceuticals`, `smart-agriculture-food-safety`, `ai-scientific-technologies`, `modelgateway` (adjust only the seed lookup).

```sql
do $$ begin create type public.content_status as enum ('draft','in_review','approved','published','archived'); exception when duplicate_object then null; end $$;
create type public.lab_type as enum ('dry','wet','ai','tech');
create type public.project_status as enum ('proposed','approved','active','validation','completed','transferred','published','commercialized');
create type public.pub_type as enum ('peer_reviewed','preprint','conference','technical_report','white_paper','research_note','scientific_communication');
create type public.resource_type as enum ('dataset','model','software','workflow','protocol','knowledge_graph','report','tool');
create type public.access_level as enum ('public','registered','restricted');
create type public.ip_type as enum ('patent','patent_application','invention','proprietary_technology','software_ip','scientific_model');
create type public.ip_status as enum ('invention_disclosed','application_filed','published','granted','abandoned');
create type public.licensing_status as enum ('not_licensed','available','under_negotiation','licensed','transferred');
create type public.partner_type as enum ('university','research_institute','pharmaceutical','biotechnology','agricultural','technology','clinical','government');
create type public.partner_stage as enum ('discovery','evaluation','proposal','agreement','joint_research','data_technology_exchange','results','publication_ip_commercialization');
create type public.transfer_route as enum ('therapeutic','agriculture','technology');
create type public.transfer_status as enum ('proposed','in_review','agreed','completed','withdrawn');
create type public.transfer_output as enum ('therapeutic_candidate','agricultural_product','advanced_material','solar_pv','battery','sensor_device','ai_model','api','sdk');
create type public.platform_relation as enum ('uses','compute_from','models_via');
create type public.post_kind as enum ('news','research_update','event','conference','hackathon','docathon');
create type public.position_kind as enum ('research_position','internship','student','collaborator');

-- shared helpers (create or replace; identical to foundation/Investors definitions where they exist)
create or replace function public.stamp_row() returns trigger language plpgsql security definer set search_path='' as $$
begin if tg_op='INSERT' then new.created_by:=coalesce(new.created_by,auth.uid()); end if;
 new.updated_at:=now(); new.updated_by:=auth.uid(); return new; end $$;
create or replace function public.assert_publish_approved(p_type text,p_id uuid,p_editor uuid) returns void language plpgsql security definer set search_path='' as $$
begin if not exists (select 1 from public.publish_approvals pa where pa.content_type=p_type and pa.content_id=p_id and pa.status::text='approved'
   and pa.approved_by is not null and pa.approved_by is distinct from p_editor and pa.required_signoff_role='super_admin') then
 raise exception 'second sign-off required for % %',p_type,p_id using errcode='42501'; end if; end $$;
create or replace function public.gate_publish() returns trigger language plpgsql security definer set search_path='' as $$
begin if new.status::text='published' and (tg_op='INSERT' or old.status::text is distinct from 'published') then
 perform public.assert_publish_approved(tg_argv[0],new.id,new.updated_by); end if; return new; end $$;
create or replace function public.block_published_edit() returns trigger language plpgsql set search_path='' as $$
begin if old.status::text='published' and new.status::text='published'
   and (to_jsonb(new)-'updated_at'-'updated_by') is distinct from (to_jsonb(old)-'updated_at'-'updated_by') then
 raise exception 'published row is immutable: set status in_review to edit (re-approval required)' using errcode='42501'; end if; return new; end $$;
create or replace function public.guard_super_only_cols() returns trigger language plpgsql security definer set search_path='' as $$
declare c text; begin
 if tg_op='UPDATE' and not public.is_super_admin() and current_user not in ('postgres','service_role') then
  foreach c in array tg_argv loop
   if to_jsonb(new)->c is distinct from to_jsonb(old)->c then raise exception 'column % is Super Admin only',c using errcode='42501'; end if; end loop; end if;
 return new; end $$;

create table public.departments (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, description text,
  display_order int not null default 0, status public.content_status not null default 'draft');
create table public.research_areas (
  id uuid primary key default gen_random_uuid(), department_id uuid not null references public.departments(id) on delete restrict,
  slug text not null unique, name text not null, description text, display_order int not null default 0,
  status public.content_status not null default 'draft');
create table public.laboratories (
  id uuid primary key default gen_random_uuid(), department_id uuid not null references public.departments(id) on delete restrict,
  slug text not null unique, name text not null, lab_type public.lab_type not null, overview text,
  display_order int not null default 0, status public.content_status not null default 'draft');
create table public.laboratory_capabilities (
  id uuid primary key default gen_random_uuid(), laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  group_label text, label text not null, description text, display_order int not null default 0,
  status public.content_status not null default 'draft');
create table public.laboratory_platform_links (          -- platforms a lab USES; no ownership relation exists
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete restrict,
  relation public.platform_relation not null default 'uses', display_order int not null default 0,
  status public.content_status not null default 'draft', primary key (laboratory_id, platform_id, relation));
create table public.shared_facilities (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, description text,
  display_order int not null default 0, status public.content_status not null default 'draft',
  check (name !~* '(iscf|scientific compute fabric)'));
create table public.researchers (
  id uuid primary key default gen_random_uuid(), slug text not null unique, full_name text not null, role_title text,
  department_id uuid references public.departments(id) on delete set null, bio text, photo_id uuid references public.media_assets(id),
  orcid text check (orcid is null or orcid ~ '^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$'),
  is_leader boolean not null default false, featured boolean not null default false,
  status public.content_status not null default 'draft');
create table public.researcher_links (
  id uuid primary key default gen_random_uuid(), researcher_id uuid not null references public.researchers(id) on delete cascade,
  kind text not null check (kind in ('google_scholar','orcid','linkedin','github','website','other')),
  url text not null check (url ~ '^https://'), status public.content_status not null default 'draft');
create table public.research_teams (
  id uuid primary key default gen_random_uuid(), department_id uuid not null references public.departments(id) on delete restrict,
  slug text not null unique, name text not null, description text, status public.content_status not null default 'draft');
create table public.research_team_members (
  team_id uuid references public.research_teams(id) on delete cascade, researcher_id uuid references public.researchers(id) on delete cascade,
  role text, primary key (team_id, researcher_id));
create table public.research_programs (
  id uuid primary key default gen_random_uuid(), department_id uuid not null references public.departments(id) on delete restrict,
  slug text not null unique, name text not null, description text, objectives text,
  program_lead_id uuid references public.researchers(id) on delete set null, featured boolean not null default false,
  status public.content_status not null default 'draft');
create table public.program_milestones (
  id uuid primary key default gen_random_uuid(), program_id uuid not null references public.research_programs(id) on delete cascade,
  label text not null, description text, display_order int not null default 0, status public.content_status not null default 'draft');
create table public.program_teams (program_id uuid references public.research_programs(id) on delete cascade, team_id uuid references public.research_teams(id) on delete cascade, primary key (program_id, team_id));
create table public.program_laboratories (program_id uuid references public.research_programs(id) on delete cascade, laboratory_id uuid references public.laboratories(id) on delete cascade, primary key (program_id, laboratory_id));

create table public.research_projects (                  -- CANONICAL FK TARGET for development_handoffs.source_project_id
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null,
  program_id uuid references public.research_programs(id) on delete set null,
  department_id uuid not null references public.departments(id) on delete restrict,
  laboratory_id uuid references public.laboratories(id) on delete set null,
  research_question text, hypothesis text, objectives text, public_summary text,
  principal_investigator_id uuid references public.researchers(id) on delete set null,
  project_status public.project_status not null default 'proposed',
  is_confidential boolean not null default false,          -- confidential: never public, never in sitemap; still FK-able by handoffs
  featured boolean not null default false, status public.content_status not null default 'draft');
create index research_projects_dept_idx on public.research_projects(department_id, project_status);
create index research_projects_fts on public.research_projects using gin (to_tsvector('simple', coalesce(name,'')||' '||coalesce(research_question,'')||' '||coalesce(public_summary,'')));
create table public.project_areas (project_id uuid references public.research_projects(id) on delete cascade, area_id uuid references public.research_areas(id) on delete cascade, primary key (project_id, area_id));
create table public.project_team_members (               -- cross-department collaboration lives ONLY here
  id uuid primary key default gen_random_uuid(), project_id uuid not null references public.research_projects(id) on delete cascade,
  researcher_id uuid not null references public.researchers(id) on delete cascade,
  team_id uuid references public.research_teams(id) on delete set null, role text,
  unique (project_id, researcher_id));

create table public.publications (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null,
  pub_type public.pub_type not null, doi text check (doi is null or doi ~ '^10\.\d{4,9}/\S+$'), journal text, published_on date,
  department_id uuid references public.departments(id) on delete set null, project_id uuid references public.research_projects(id) on delete set null,
  program_id uuid references public.research_programs(id) on delete set null, abstract text,
  related_data_code_url text check (related_data_code_url is null or related_data_code_url ~ '^https://'),
  status public.content_status not null default 'draft');
create table public.publication_authors (
  publication_id uuid references public.publications(id) on delete cascade, position int not null,
  researcher_id uuid references public.researchers(id) on delete set null, author_name text not null,
  orcid text check (orcid is null or orcid ~ '^\d{4}-\d{4}-\d{4}-\d{3}[\dX]$'), primary key (publication_id, position));
create table public.scientific_resources (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, resource_type public.resource_type not null,
  owner_researcher_id uuid references public.researchers(id) on delete set null, program_id uuid references public.research_programs(id) on delete set null,
  project_id uuid references public.research_projects(id) on delete set null, version text, license text, citation text,
  access_level public.access_level not null default 'registered', external_url text check (external_url is null or external_url ~ '^https://'),
  served_via_platform_id uuid references public.platforms(id) on delete set null,   -- AI models/APIs are served via ModelGateway, not IAI&ST
  status public.content_status not null default 'draft');
create table public.resource_publications (resource_id uuid references public.scientific_resources(id) on delete cascade, publication_id uuid references public.publications(id) on delete cascade, primary key (resource_id, publication_id));
create table public.research_technologies (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, summary text,
  department_id uuid references public.departments(id) on delete set null, project_id uuid references public.research_projects(id) on delete set null,
  display_order int not null default 0, status public.content_status not null default 'draft');

create table public.ip_assets (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, ip_type public.ip_type not null,
  ip_status public.ip_status not null default 'invention_disclosed', licensing_status public.licensing_status not null default 'not_licensed',
  department_id uuid references public.departments(id) on delete set null, project_id uuid references public.research_projects(id) on delete set null,
  filing_date date, public_summary text, status public.content_status not null default 'draft');
create table public.ip_inventors (ip_id uuid references public.ip_assets(id) on delete cascade, researcher_id uuid references public.researchers(id) on delete cascade, primary key (ip_id, researcher_id));
create table public.ip_asset_private (ip_id uuid primary key references public.ip_assets(id) on delete cascade, notes text, document_path text);  -- Super Admin only; never public

create table public.iird_partnerships (
  id uuid primary key default gen_random_uuid(), slug text not null unique, partner_name text not null, partner_type public.partner_type not null,
  partner_stage public.partner_stage not null default 'discovery', related_department_id uuid references public.departments(id) on delete set null,
  agreement_date date, public_summary text, terms_summary text,   -- terms_summary never public
  status public.content_status not null default 'draft');

create table public.transfer_route_targets (             -- Super Admin-configured: which receiver each route/output may use
  route public.transfer_route not null, output public.transfer_output not null,
  branch_id uuid references public.branches(id), platform_id uuid references public.platforms(id),
  primary key (route, output), check ((branch_id is null) <> (platform_id is null)));
create table public.technology_transfers (
  id uuid primary key default gen_random_uuid(), project_id uuid not null references public.research_projects(id) on delete restrict,
  route public.transfer_route not null, output public.transfer_output not null,
  receiving_branch_id uuid references public.branches(id), receiving_platform_id uuid references public.platforms(id),
  ip_asset_id uuid references public.ip_assets(id) on delete set null,
  handoff_id uuid,                                       -- FK added by the Pharmaceuticals migration (route='therapeutic')
  transfer_status public.transfer_status not null default 'proposed', public_summary text, completed_on date,
  status public.content_status not null default 'draft',
  check ((receiving_branch_id is null) <> (receiving_platform_id is null)),
  check ((output in ('ai_model','api','sdk')) = (receiving_platform_id is not null)),
  check (route <> 'therapeutic' or output = 'therapeutic_candidate'),
  check (route <> 'agriculture' or output = 'agricultural_product'),
  check (route <> 'technology' or output in ('advanced_material','solar_pv','battery','sensor_device','ai_model','api','sdk')),
  check (transfer_status <> 'completed' or completed_on is not null));
create or replace function public.validate_transfer() returns trigger language plpgsql set search_path='' as $$
begin if not exists (select 1 from public.transfer_route_targets t where t.route=new.route and t.output=new.output
   and t.branch_id is not distinct from new.receiving_branch_id and t.platform_id is not distinct from new.receiving_platform_id) then
  raise exception 'receiver not allowed for route/output (IAI&ST = advanced materials only; AI models/APIs/SDKs go to ModelGateway)'; end if;
 return new; end $$;
create trigger tt_validate before insert or update on public.technology_transfers for each row execute function public.validate_transfer();
-- project_status 'commercialized' requires a completed + approved transfer; 'transferred' requires at least a transfer row
create or replace function public.guard_project_status() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.project_status in ('transferred','commercialized') and new.project_status is distinct from old.project_status then
  if not exists (select 1 from public.technology_transfers t where t.project_id=new.id and (new.project_status='transferred' or
      (t.transfer_status='completed' and exists (select 1 from public.publish_approvals pa where pa.content_type='technology_transfer' and pa.content_id=t.id and pa.status::text='approved' and pa.approved_by is not null))))
  then raise exception 'project_status % requires a matching technology transfer (completed + approved for commercialized)',new.project_status using errcode='42501'; end if; end if;
 return new; end $$;
create trigger rp_status_guard before update on public.research_projects for each row execute function public.guard_project_status();
create trigger rp_status_super before update on public.research_projects for each row execute function public.guard_super_only_cols('project_status');

create table public.iird_posts (
  id uuid primary key default gen_random_uuid(), slug text not null unique, kind public.post_kind not null, title text not null, body jsonb,
  starts_at timestamptz, ends_at timestamptz, location text, department_id uuid references public.departments(id) on delete set null,
  published_at timestamptz, status public.content_status not null default 'draft');
create table public.iird_positions (
  id uuid primary key default gen_random_uuid(), slug text not null unique, kind public.position_kind not null, title text not null,
  department_id uuid references public.departments(id) on delete set null, description text, closes_on date,
  careers_posting_id uuid,                               -- optional pointer to the global Careers posting
  status public.content_status not null default 'draft');

-- data-driven lifecycle (structure is data; see §9)
create table public.lifecycle_nodes (
  key text primary key, label text not null, kind text not null check (kind in ('step','fork','branch','route')),
  col int not null, lane int not null default 0, route public.transfer_route, link_href text, status public.content_status not null default 'published');
create table public.lifecycle_edges (
  from_key text references public.lifecycle_nodes(key) on delete cascade, to_key text references public.lifecycle_nodes(key) on delete cascade,
  primary key (from_key, to_key));

-- standard columns, triggers and RLS applied uniformly
do $$ declare t text; begin
 foreach t in array array['departments','research_areas','laboratories','laboratory_capabilities','laboratory_platform_links','shared_facilities','researchers','researcher_links',
  'research_teams','research_programs','program_milestones','research_projects','publications','scientific_resources','research_technologies','ip_assets','iird_partnerships',
  'technology_transfers','iird_posts','iird_positions'] loop
  execute format('alter table public.%I add column if not exists is_demo boolean not null default false, add column if not exists archived_at timestamptz,
    add column if not exists created_at timestamptz not null default now(), add column if not exists updated_at timestamptz not null default now(),
    add column if not exists created_by uuid references public.profiles(id), add column if not exists updated_by uuid references public.profiles(id)', t);
  execute format('create trigger %I before insert or update on public.%I for each row execute function public.stamp_row()', t||'_stamp', t);
  execute format('create trigger %I before update on public.%I for each row execute function public.block_published_edit()', t||'_immut', t);
  execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_row()', t||'_audit', t);
  execute format('alter table public.%I enable row level security', t);
  execute format($p$create policy pub_read on public.%I for select to anon, authenticated using (status='published' and archived_at is null and not is_demo)$p$, t);
  execute format($p$create policy staff_read on public.%I for select to authenticated using (public.is_admin())$p$, t);
  execute format($p$create policy cadmin_ins on public.%I for insert to authenticated with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))$p$, t);
  execute format($p$create policy cadmin_upd on public.%I for update to authenticated using (public.is_super_admin() or public.has_role('content_admin'))
    with check (public.is_super_admin() or status in ('draft','in_review'))$p$, t);
  execute format($p$create policy super_del on public.%I for delete to authenticated using (public.is_super_admin())$p$, t);
 end loop; end $$;
```

Additional SQL to include (write it in full):
- Child/link tables without the loop (`project_areas`, `project_team_members`, `research_team_members`, `program_teams`, `program_laboratories`, `publication_authors`, `resource_publications`, `ip_inventors`, `lifecycle_edges`): enable RLS; anon SELECT only when the parent row is published (`exists` on parent with `status='published' and not is_demo`); write by `is_super_admin() or has_role('content_admin')`. `ip_inventors` and `ip_asset_private`: Super Admin write; `ip_asset_private` has NO anon/content_admin policy.
- `lifecycle_nodes`: anon read where `status='published'`; Super Admin write only. `transfer_route_targets`: Super Admin only; anon read through the public transfer view.
- Super-Admin-only column guards: `guard_super_only_cols('ip_status','licensing_status')` on `ip_assets`; `guard_super_only_cols('partner_stage','agreement_date','terms_summary')` on `iird_partnerships`. `technology_transfers`: replace `cadmin_*` policies with Super Admin write only. `research_technologies` etc. remain Content Admin drafts.
- `gate_publish` triggers (`create trigger … before insert or update … execute function public.gate_publish('ip_asset')`) on `ip_assets`, `iird_partnerships` (`'iird_partnership'`), `technology_transfers` (`'technology_transfer'`). Publishing them requires a `publish_approvals` row with `required_signoff_role='super_admin'`, approved by someone other than the last editor.
- Public rendering rules: projects with `is_confidential=true` are excluded by a view `public.v_projects` (`status='published' and not is_confidential and not is_demo`); the public site reads `v_projects`, never the base table. Resources: public site lists only `access_level='public'` rows with a download/link, `registered` rows show metadata only, `restricted` rows show a title and "request access via Contact".
- Explorer facets: `create function public.explorer_search(p_dept uuid, p_area uuid, p_program uuid, p_lab uuid, p_status public.project_status, p_q text, p_limit int default 24, p_offset int default 0) returns setof public.v_projects language sql stable security invoker` filtering v_projects by the facets (`project_areas` join for area, `to_tsvector` match for q); plus `explorer_facets(...)` returning counts per department/area/program/lab/status (`group by` over the same filtered set).
- `lifecycle_node_counts` view (security invoker, published and non-demo only): validation ← projects with `project_status='validation'`; computational ← active projects in `dry`/`ai`/`tech` labs; experimental ← active projects in `wet` labs; publication ← published publications; ip ← published ip_assets; technology_transfer ← completed published transfers; route nodes ← published transfers by `route`. A node with no mapping or zero rows returns no row.
- Seed `seed.sql` (structural only): the 3 departments, 6 laboratories (names exactly as §3, `status='published'` is NOT set; they start `draft` until Super Admin approves), the lifecycle nodes/edges of §9, `transfer_route_targets` rows via slug lookups (therapeutic→pharmaceuticals; agriculture→smart-agriculture-food-safety; technology advanced_material/solar_pv/battery/sensor_device→ai-scientific-technologies; ai_model/api/sdk→ModelGateway platform). No programs, projects, researchers, publications, patents or partners.

## 6. RLS summary

- `anon`: SELECT published, non-archived, non-demo rows only (loop policy `pub_read`); never `ip_asset_private`, `terms_summary` (exclude via a view `public.v_partnerships` that omits it), confidential projects, draft or restricted resources. Public pages read the `v_*` views for projects, partnerships and transfers.
- `content_admin`: create and edit drafts (`draft`/`in_review`) of researchers, publications, authors, resources, technologies, programs, teams, posts and positions. Cannot set `ip_status`, `licensing_status`, `partner_stage`, `agreement_date`, `terms_summary` or `project_status` (column triggers), cannot write `technology_transfers`, cannot approve or publish.
- `system_admin`: read all, operations/config and review (moves `in_review` rows; no content write).
- `super_admin`: approve/publish, IP/licensing/partnership terms, project status, transfers, departments and laboratories, role management.
- Published rows are immutable (`block_published_edit`); an edit sets `in_review`, snapshots into `content_revisions`, and needs re-approval.
- Audit log (`audit_row`) on every table in the loop, specifically publish events, `project_status` changes and IP/partnership status changes.
- pgTAP: assert each rule above (anon cannot read drafts/confidential/private tables; content_admin update of `ip_status` raises 42501; `commercialized` without an approved transfer raises; an `ai_model` transfer to IAI&ST raises; a shared facility named "ISCF" raises).

## 7. Publish-approval gates

Foundation `publish_approvals` is used (`content_type`, `content_id`, `required_signoff_role='super_admin'`, `status`, `approved_by`, `approved_at`). Gated `content_type` values: `ip_asset`, `iird_partnership`, `technology_transfer`, plus any `research_projects` publish whose `project_status` is `transferred` or `commercialized` (enforce with a `gate_publish('research_project_transfer')` conditional trigger). Approver must differ from `updated_by`. Other types follow the ordinary workflow (Content Admin submits, Super Admin approves and publishes). Departments, laboratories, publications, researchers, programs and projects do not need a second sign-off beyond Super Admin publish.

## 8. Admin module (RMS, `apps/admin/rms`)

Generic module pattern from the foundation (list/filter, editor with Section Builder, draft preview with signed token, revision history, submit → review → approve → publish, audit viewer, MFA TOTP mandatory). Screens: Departments · Laboratories (capabilities, platform links picklist from `platforms`) · Research Areas · Programs (milestones, teams, labs) · Projects (status lifecycle, PI, team members including cross-department, areas) · Teams · Researchers (links, ORCID validation) · Publications (authors, DOI check) · Scientific Resources · Research Technologies · IP (public fields vs Super-Admin private fields) · Partnerships · Technology Transfers (route and output pickers filtered by `transfer_route_targets`) · Shared Facilities · Lifecycle Editor (nodes and edges, Super Admin) · News & Events · Positions · Media · SEO · Approvals inbox · Analytics (privacy-safe page-view counts). Locked-field UI: IP status, licensing, partner stage and project status controls are disabled for Content Admin and show "Super Admin only"; the DB is the real guard. Adding a fourth Department must work end to end from these screens with no deploy.

## 9. Data-driven lifecycle visualization

Component `<ResearchLifecycle mode="compact|full">` renders from `lifecycle_nodes`, `lifecycle_edges` and `lifecycle_node_counts`; the diagram is not a static image. Seed the unified lifecycle as nodes (col/lane for layout): `question → hypothesis → design`, fork to `computational` (label "Computational Research: Dry Lab, domain-specific") and `experimental` ("Experimental Research: Autonomous Wet Lab"), both → `validation → data_analysis → scientific_evidence → reproduction → discovery`, fork to `publication`, `ip`, `technology` → `technology_transfer`, then three `route` nodes: `route_therapeutic` (Pharmaceuticals), `route_agriculture` (ISA&FS), `route_technology` (IAI&ST for advanced materials, ModelGateway for AI models/APIs). Route nodes carry `route` and link to `/research/iird/technology/transfer`; the receiver labels come from `branches.name` and `platforms.name` via `transfer_route_targets`, never typed.

Behavior: a count badge appears on a node only when `lifecycle_node_counts` returns a row (published, non-demo data); no row means no badge and no highlight. Nodes link to filtered Explorer views (for example `/research/iird/explore?status=validation`). Three route lanes use three distinct color tokens (Cyan therapeutic, Purple agriculture, Deep Blue technology) plus distinct icons and text labels, so color is never the only cue. The diagram stops at the transfer step: it never draws "Market" or "Commercialized" beneath a route. Render as accessible inline SVG with an ordered-list text alternative, keyboard-focusable nodes, a table fallback with `<noscript>`, and `prefers-reduced-motion` (no animated flow). Compact mode (Home) shows the Question → Discovery → Validation → Innovation → Translation → Impact strip from the hero data.

**Research Explorer** (`/research/iird/explore`): server-rendered facet UI over `explorer_search` / `explorer_facets` with URL-state filters (department, area, program, laboratory, status, text). Traversal Department → Area → Program → Project → Laboratory → Researcher → Publication → Dataset/Technology is navigated by cross-links on result cards, all backed by real rows. It works without JavaScript (GET form) and is paginated.

## 10. SEO

- Per page `seo_meta` (title, description, OG image, canonical, JSON-LD) from RMS; sitemap and robots generated from published rows only; breadcrumbs `Home › Research › IIR&D › …`.
- JSON-LD: `ResearchOrganization` with `parentOrganization` InnovaSci AI Labs on the home page; `ScholarlyArticle` per publication (`identifier`/`sameAs` = DOI URL when a DOI exists, authors as `Person` with ORCID `sameAs`); `Person` per researcher (ORCID and external profiles in `sameAs`); `Dataset` for public datasets; `Event` for events; `JobPosting` is owned by the global Careers page (link only). No `Drug`, `Product` or commercial schema anywhere.
- `noindex`: Explorer result pages with more than one active facet, empty departments with no published children, and anything `is_confidential`. `apps/admin` is `noindex`.
- ISR with tags per content type (`iird:projects`, `iird:publications`, …) revalidated by the publish webhook.

## 11. Acceptance checklist

- [ ] All routes of §2 render entirely from RMS rows; deleting a published row removes its page; empty states are honest.
- [ ] Three locked departments and six laboratories exist with the exact names; Super Admin creates a fourth Department with a lab, program, team and project through RMS only.
- [ ] No fourth organizational layer; no "Cross-Functional Teams"; cross-department work exists only as `project_team_members`.
- [ ] ISCF is never a department, lab or facility (DB check passes); it appears only as a `compute_from` relation.
- [ ] LifeSynthara and AgriIntelliX appear only as platforms used by labs; Technology Lab shows Materia42™ and LabSynape only if rows exist; no MateriaX/Materon.OS strings anywhere.
- [ ] Department of AI & Scientific Technology and IAI&ST are never conflated; IAI&ST receives only advanced-materials outputs; AI models/APIs/SDKs route to ModelGateway (DB check rejects the alternative).
- [ ] No page claims clinical, regulatory or commercial status; `commercialized` is impossible without a completed, approved transfer; the diagram stops at transfer.
- [ ] Three transfer routes are visually distinct and labeled by text as well as color.
- [ ] Content Admin cannot change `ip_status`, `licensing_status`, `partner_stage`, `terms_summary`, `project_status` or any transfer (pgTAP).
- [ ] IP, partnerships and transfers cannot publish without an approved second sign-off by a different user.
- [ ] Confidential projects are absent from pages, sitemap, Explorer and search; handoffs can still reference them.
- [ ] `development_handoffs.source_project_id` can reference `research_projects(id)` (the Pharmaceuticals migration applies cleanly on top of 0500).
- [ ] Explorer works with and without JS, with URL-state facets; lifecycle badges come only from real published rows.
- [ ] ORCID/DOI values are format-validated; JSON-LD validates; Lighthouse perf ≥ 90, a11y ≥ 95; axe clean; keyboard navigation of the diagram works.
- [ ] No seeded programs, projects, researchers, publications, patents, partners or metrics; `is_demo` rows never reach production.
- [ ] Service-role key is not in any client bundle; MFA is enforced for all RMS users.

## 12. Anti-patterns (reject in review)

- Hard-coding departments, labs, areas, route receivers or branch/platform names in components.
- Listing LifeSynthara/AgriIntelliX/ISCF/Materia42/LabSynape as departments or sub-labs; any "owns" relation to a platform.
- Using MateriaX, Materon.OS, "Cross-Functional Teams", or the plural "AI & Scientific Technologies" for the department.
- Presenting AI models/APIs/SDKs as IAI&ST products, or ModelForge as an engine of a lab or platform.
- Any "approved", "clinical", "marketed" or "commercial" wording on research pages; fabricated sample programs, "Dr. X", Project LS-001 style demos in production.
- Free-text "results" on projects; copying publication/platform/branch text instead of referencing by FK.
- Granting Content Admin a path to IP, partnership terms or project status; adding a "Research Admin" role.
- Reading base tables from anon pages for projects/partnerships (use the views); exposing `ip_asset_private` or `terms_summary`.
- A static lifecycle image, a diagram that continues to "Market", or count badges not computed from published data.
- Editing schema in the Supabase dashboard; AWS/S3/Aurora/Cognito references; separate API server.
