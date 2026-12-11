# PAGE 11 — CAREERS (`/careers`) — SINGLE MASTER PROMPT

Obey `00_FOUNDATION.md` (stack, brand tokens, IA, conflict decisions, shared data layer, admin pattern, output contract). It is not repeated here. Foundation tables, helpers (`is_super_admin()`, `is_admin()`, `has_role()`), buckets (`cv-uploads`, `submissions`), `publish_approvals`, `audit_log`, `form_submissions`, `rate_limits`, Turnstile, `scan-upload` and Resend conventions are reused. Do not ask clarifying questions. This single prompt replaces the source's 26 sub-master prompts, 7-phase plan and AWS notes (Vercel + Supabase). Style reference: `PAGE_03_PLATFORMS.md`.

## 1. Role & goal

You are the principal engineer building **Careers**: a governed talent-acquisition and research-opportunity ecosystem, not a job board. Every job carries real foreign keys into Branches, Departments, Platforms and Career Areas. It is managed by the private **Career Management System (CaMS)** in `apps/admin`. Deliver migrations, RLS, CaMS, public pages, the structured application system with role-specific assessment pipelines, the private Talent Community, the Home teaser RPC, SEO (`JobPosting`), tests and a README.

## 2. Routes & nav

Nav label `CAREERS` → `/careers` (position 10). Routes (no trailing slash; the source's trailing slashes are normalized and 308-redirected):
```
/careers                                landing (locked order, §4)
/careers/jobs                           Open Positions (search + filters, URL-synced, pagination 12)
/careers/jobs/[job-slug]                Job detail + application form
/careers/research                       Research Opportunities (listing_kind='research_opportunity')
/careers/internships-fellowships        Early career (listing_kind in ('internship','fellowship'))
/careers/platforms/[platform-slug]      filtered jobs (platform FK)
/careers/branches/[branch-slug]         filtered jobs (branch FK)
/careers/life-at-innovasci
/careers/people
/careers/talent-community               submission form only; never a directory
/careers/apply/confirmation             noindex; shows the reference only
```
Route Handlers: `/api/careers/cv/[id]` (admin only, 60-second signed URL, writes an access-log row). The home Careers teaser reads RPC `public_careers_counts()` (defined below).

## 3. Locked facts & boundaries (preserve exactly)

- **Database-driven ecosystem, not a job board.** A job's Branch, Department/function, Platform(s) and Career Area are FKs into `branches`, `departments` (IIR&D) or `pharma_functions` (Pharmaceuticals), `platforms`, `career_areas`. Labels are never typed on a job. Platform, Branch and Department names always come from their source tables.
- **Talent Community is a private recruitment database.** Never a public page or directory. Submitting a profile is not an application to a specific job. Admins search it privately (example: PyTorch + computational chemistry + GNN) through an access-controlled RPC.
- **No fabricated employer content.** Life at InnovaSci never shows offices, laboratories or images that do not exist; Career Benefits never lists a benefit not confirmed. Both render honest empty states absent real CaMS rows.
- **Education ≠ Careers.** ISOU/ISOA (external independent platforms; launch card plus redirect only) teach; Careers covers employment and research opportunity. Careers may link to ISOU/ISOA training but never merges the systems. Jobs may reference an ISOU/ISOA `branches` row only if such a row exists; apply always stays on this site.
- **Role-specific assessment pipelines.** Not every job follows the same process. `assessment_pipelines` + ordered `assessment_stages` are configurable per job or career area. Reference sequences (data, not code): ML Scientist (Application → Technical Assessment → ML/Scientific Modeling Interview → Research Discussion → Final Interview); Computational Chemist (Application → Scientific Assessment → Research Discussion → Technical Interview → Final Interview); Software Engineer (Application → Coding Assessment → System Design → Technical Interview → Final Interview); Business Development (Application → Commercial Exercise → Business Interview → Leadership Interview). They are examples to enter through CaMS, not seeded copy.
- **No "send CV to email".** Applications go only through the structured Talent Application System.
- **Compensation and benefits** appear only when `salary_visibility` is set and the figures are confirmed in CaMS.
- **Three-role model only** (foundation decision 6 and §6). No "Recruiter" or "Hiring Manager" roles. Recruitment access is data: `job_reviewers` (profile ↔ job) grants application access. Candidate data is not visible to other departments unless a reviewer row shares it.
- **Platforms list is dynamic.** The source lists LifeSynthara™, AgriIntelliX™, ModelForge™, ModelGateway™, ISCF, LabSynape. Render whatever published `platforms` rows have active jobs. Materia42™ and Virtual Labs appear only if they have platform rows and jobs. Never fabricate a job for a platform with no openings (show "No open positions for this platform right now").
- **Branch grouping** (Education, Research & Development, Technology & Commercialization) is presentation from the `branches` table (group field), not hard-coded. ISCF and LabSynape are never branches. IAI&ST roles concern advanced materials only; AI model/API roles attach to the ModelGateway/ModelForge platform FK (foundation decision 1).
- Department name rules: "AI & Scientific Technology" (department) vs "AI & Scientific Technologies" (branch) come from their rows (foundation decision 3).
- Only people who consented appear in Our People. Where a person has an IIR&D `researchers` row, the profile cross-links to it and shows no duplicated bio.
- Candidate and application data is personal data: restricted, audited, retention-limited.

## 4. Page sections (`/careers`), locked order

| # | Section | Data source |
|---|---|---|
| 01 | HERO ("Build the future of science with InnovaSci", CTAs View Open Positions / Explore Research Opportunities; strip Scientific Discovery + AI & Computing + Engineering + Laboratory Science + Technology + Commercialization) | `pages`/`page_sections` (`hero`) |
| 02 | WHY INNOVASCI (Scientific Impact, AI-Native Research, Interdisciplinary Collaboration, Autonomous & Computational Science, Research-to-Technology Environment, Global Collaboration, Continuous Learning + statement) | `page_sections` (`why`) |
| 03 | CAREER AREAS (AI & ML, Scientific Computing, Computational Life Sciences, Computational Agriculture, Bioinformatics, Cheminformatics, Drug Discovery, Pharmacology, Plant & Agricultural Science, Food Science & Food Safety, Robotics & Autonomous Laboratories, Software Engineering, Data Engineering, MLOps / AI Infrastructure, Cloud / HPC / GPU Computing, Scientific Product Engineering, Product & Design, Business Development, Technology Commercialization, Regulatory / Quality, Operations & Corporate Functions) | `career_areas` (taxonomy seed, Super Admin editable); active-job count computed |
| 04 | OPEN POSITIONS (search + filters Department, Career Area, Location, Employment Type, Experience, Work Mode, Branch, Platform) | `jobs` where `listing_kind='job'`, option lists generated from values present in published open jobs |
| 05 | RESEARCH OPPORTUNITIES (Research Scientist, Research Engineer, Research Assistant, Research Intern, Visiting Researcher, Research Fellow, Graduate/Postgraduate Research, Collaborative Research, Scientific Fellowship) | `jobs` where `listing_kind='research_opportunity'`; cross-link to `/research/iird/careers` (never duplicated) |
| 06 | INTERNSHIPS & FELLOWSHIPS (Internships, Student Research, Graduate Research, Fellowships, AI/ML Research Training, Scientific Computing Training, Laboratory Research Training) | `jobs` where `listing_kind in ('internship','fellowship')`; optional link to ISOU/ISOA via `branches` |
| 07 | WORK WITH OUR PLATFORMS ("<Platform> Careers →") | `platforms` joined to `job_platforms` (only platforms with ≥1 open job get an active card) |
| 08 | WORK WITH OUR BRANCHES | `branches` joined to jobs; groups from `branches` |
| 09 | LIFE AT INNOVASCI | `life_items` (+ `media_assets`); empty state if none |
| 10 | OUR PEOPLE (Scientists, Engineers, Researchers, Technologists, Product Teams, Commercial Teams) | `team_profiles` where `consented_public`; optional `researchers` cross-link |
| 11 | TALENT COMMUNITY / DON'T SEE YOUR ROLE? (CTA to `/careers/talent-community`) | `page_sections` |
| 12 | WHAT WE OFFER (Career Benefits) | `career_benefits` (rows only) |
| 13 | CONTACT CTA | `/contact` (routing owned by Contact) |

Job card: title, department/function, career area, location, employment type, experience, platform names, posted date, "View Position →". Job detail: hero (position, department, location, type, work mode, experience), About the Role, Responsibilities, Required and Preferred Qualifications, Technical Skills, Scientific/Domain Skills, What You'll Build, Who You'll Work With, Reporting Structure, Compensation/Benefits (only if confirmed), Application Requirements, application form, Related Opportunities (same career area/platform, computed). Application form fields: personal and contact information, education, experience, scientific/technical skills, CV/resume (PDF/DOCX ≤10 MB), portfolio, GitHub, LinkedIn, publications, research projects, cover letter/statement, references (optional), job-specific `application_questions`, consent* (privacy notice version stored), Turnstile, honeypot. Success shows the application reference (`APP-<year>-<6 digits>`).

## 5. Supabase schema (migration `*_careers.sql`)

Assumes foundation tables plus `branches`, `platforms`, `departments`, `researchers`, `pharma_functions` (the Pharmaceuticals migration must run before this one, or make `pharma_function_id` a plain uuid and add the FK later).

```sql
do $$ begin create type public.content_status as enum ('draft','in_review','approved','published','archived'); exception when duplicate_object then null; end $$;
create type public.listing_kind as enum ('job','research_opportunity','internship','fellowship');
create type public.employment_type as enum ('full_time','part_time','internship','fellowship','contract');
create type public.work_mode as enum ('on_site','hybrid','remote');
create type public.experience_level as enum ('entry','mid','senior','lead','executive');
create type public.application_status as enum ('submitted','under_review','shortlisted','assessment','interview','final_review','offer','hired','rejected','withdrawn','talent_pool');
create type public.stage_result as enum ('pending','passed','failed','skipped');
create type public.scan_status as enum ('pending','clean','infected','failed');

create table public.career_areas (
  id uuid primary key default gen_random_uuid(), slug text not null unique, name text not null, description text,
  display_order int not null default 0, status public.content_status not null default 'draft', archived_at timestamptz);
create table public.job_locations (
  id uuid primary key default gen_random_uuid(), slug text not null unique, label text not null, country text,
  display_order int not null default 0, status public.content_status not null default 'draft');
create table public.assessment_pipelines (
  id uuid primary key default gen_random_uuid(), name text not null unique, description text,
  status public.content_status not null default 'draft');
create table public.assessment_stages (
  id uuid primary key default gen_random_uuid(), pipeline_id uuid not null references public.assessment_pipelines(id) on delete cascade,
  position int not null, label text not null, stage_type text not null check (stage_type in ('application','technical','scientific','coding','system_design','interview','research_discussion','commercial','leadership','final')),
  unique (pipeline_id, position));

create table public.jobs (
  id uuid primary key default gen_random_uuid(), slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null, listing_kind public.listing_kind not null default 'job',
  branch_id uuid not null references public.branches(id),
  department_id uuid references public.departments(id) on delete set null,            -- Institute departments
  pharma_function_id uuid references public.pharma_functions(id) on delete set null,   -- Pharmaceuticals functions
  career_area_id uuid not null references public.career_areas(id),
  location_id uuid references public.job_locations(id), employment_type public.employment_type not null,
  work_mode public.work_mode not null, experience_level public.experience_level not null,
  short_description text, full_description text, responsibilities text, required_qualifications text, preferred_qualifications text,
  technical_skills text[] not null default '{}', scientific_skills text[] not null default '{}',
  what_youll_build text, who_youll_work_with text, reporting_structure text, application_requirements text,
  salary_visibility boolean not null default false, compensation_text text,           -- shown only if salary_visibility and published
  application_deadline date, assessment_pipeline_id uuid references public.assessment_pipelines(id),
  featured boolean not null default false, display_order int not null default 0, is_demo boolean not null default false,
  status public.content_status not null default 'draft', published_at timestamptz, archived_at timestamptz,
  created_at timestamptz not null default now(), created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id),
  check (department_id is null or pharma_function_id is null),
  check (not salary_visibility or compensation_text is not null),
  check (status <> 'published' or assessment_pipeline_id is not null));
create index jobs_filter_idx on public.jobs(status, listing_kind, branch_id, career_area_id);
create index jobs_fts on public.jobs using gin (to_tsvector('simple', coalesce(title,'')||' '||coalesce(short_description,'')||' '||array_to_string(technical_skills||scientific_skills,' ')));
create table public.job_platforms (job_id uuid references public.jobs(id) on delete cascade, platform_id uuid references public.platforms(id) on delete restrict, primary key (job_id, platform_id));
create table public.application_questions (
  id uuid primary key default gen_random_uuid(), job_id uuid not null references public.jobs(id) on delete cascade,
  position int not null, prompt text not null, required boolean not null default false, max_length int not null default 2000);
create table public.job_reviewers (                       -- access grant as DATA (no extra roles)
  job_id uuid references public.jobs(id) on delete cascade, profile_id uuid references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id), granted_at timestamptz not null default now(), primary key (job_id, profile_id));

create table public.candidates (                          -- also the private Talent Community
  id uuid primary key default gen_random_uuid(), full_name text not null, email text not null,
  email_hash text not null unique,                        -- sha256(lower(email)) computed by the Edge Function (digest() is not immutable, so no generated column)
  phone text, country text, areas_of_interest uuid[] not null default '{}', skills text[] not null default '{}',
  research_interests text, preferred_location text, work_preference public.work_mode,
  portfolio_url text check (portfolio_url is null or portfolio_url ~ '^https://'), github_url text, linkedin_url text,
  in_talent_pool boolean not null default false, comms_opt_in boolean not null default false,
  is_public_profile boolean not null default false check (is_public_profile = false),   -- candidates are NEVER public
  retention_until date, anonymized_at timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index candidates_skills_gin on public.candidates using gin (skills);
create index candidates_fts on public.candidates using gin (to_tsvector('simple', coalesce(research_interests,'')||' '||array_to_string(skills,' ')));
create table public.candidate_consents (
  id uuid primary key default gen_random_uuid(), candidate_id uuid not null references public.candidates(id) on delete cascade,
  purpose text not null check (purpose in ('application','talent_community','communications')), notice_version text not null,
  granted_at timestamptz not null default now(), withdrawn_at timestamptz);
create sequence public.application_ref_seq;
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('APP-'||extract(year from now())::int||'-'||lpad(nextval('public.application_ref_seq')::text,6,'0')),
  candidate_id uuid not null references public.candidates(id) on delete restrict, job_id uuid not null references public.jobs(id) on delete restrict,
  education jsonb, experience jsonb, publications jsonb, research_projects jsonb, cover_letter text, references_info jsonb, answers jsonb,
  application_status public.application_status not null default 'submitted', assigned_reviewer uuid references public.profiles(id),
  submitted_at timestamptz not null default now(), updated_at timestamptz not null default now(), updated_by uuid references public.profiles(id),
  unique (candidate_id, job_id));
create table public.application_events (                  -- append-only status history
  id bigint generated always as identity primary key, application_id uuid not null references public.applications(id) on delete cascade,
  from_status public.application_status, to_status public.application_status not null, note text,
  actor uuid references public.profiles(id), at timestamptz not null default now());
create table public.application_stage_results (
  application_id uuid references public.applications(id) on delete cascade, stage_id uuid references public.assessment_stages(id),
  result public.stage_result not null default 'pending', notes text, reviewer uuid references public.profiles(id), decided_at timestamptz,
  primary key (application_id, stage_id));
create table public.candidate_documents (
  id uuid primary key default gen_random_uuid(), candidate_id uuid not null references public.candidates(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade, kind text not null check (kind in ('cv','portfolio','cover_letter','other')),
  storage_path text not null, mime text not null, size_bytes int not null check (size_bytes <= 10485760),
  scan_status public.scan_status not null default 'pending', created_at timestamptz not null default now());
create table public.candidate_access_log (                -- every open of candidate data / CV
  id bigint generated always as identity primary key, candidate_id uuid, application_id uuid, document_id uuid,
  actor uuid references public.profiles(id), action text not null, at timestamptz not null default now());

create table public.career_benefits (id uuid primary key default gen_random_uuid(), label text not null, description text, display_order int not null default 0, status public.content_status not null default 'draft');
create table public.life_items (id uuid primary key default gen_random_uuid(), group_key text not null check (group_key in ('research','ai_tech','laboratory','other')), title text not null, body text, media_id uuid references public.media_assets(id), display_order int not null default 0, status public.content_status not null default 'draft');
create table public.team_profiles (
  id uuid primary key default gen_random_uuid(), researcher_id uuid references public.researchers(id) on delete set null,
  name text, role_title text, department_id uuid references public.departments(id) on delete set null,
  people_group text not null check (people_group in ('scientists','engineers','researchers','technologists','product','commercial')),
  expertise text, linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://'), website_url text,
  consented_public boolean not null default false, consent_recorded_at timestamptz, display_order int not null default 0,
  status public.content_status not null default 'draft',
  check (researcher_id is not null or name is not null), check (status <> 'published' or (consented_public and consent_recorded_at is not null)));
```

Further SQL to write in full:
- Standard `touch_updated_at`, `gate_publish`-style triggers and `audit_row` on every table above. Application status changes only through `public.advance_application(p_app uuid, p_to public.application_status, p_note text)`: SECURITY DEFINER; allowed transitions encoded in a small `application_transitions(from_status,to_status)` table (the source lifecycle: submitted → under_review → shortlisted → assessment → interview → final_review → offer → hired; terminal rejected/withdrawn/talent_pool from any non-terminal); writes `application_events` and `audit_log`; caller must be Super Admin or a `job_reviewers` row; `talent_pool` also sets `candidates.in_talent_pool` only if a `talent_community` consent exists. Direct UPDATE of `application_status` is blocked by trigger.
- `jobs` publish rule: Super Admin publishes; Content Admin drafts and submits (no second sign-off needed, foundation sensitive-type list does not include jobs). A published job is immutable except via `in_review` (revision snapshot).
- RPC `public.public_careers_counts()` (SECURITY DEFINER, returns `open_positions`, `research_opportunities`, `internship_programs` as ints): counts rows with `status='published' and not is_demo and archived_at is null and (application_deadline is null or application_deadline >= current_date)` grouped by `listing_kind` (`internship_programs` = internship + fellowship). Returns 0, not an invented number, when empty; Home hides the stat block when all are 0.
- RPC `public.search_talent(p_skills text[], p_interests uuid[], p_q text, p_limit int)`: SECURITY DEFINER; raises 42501 unless `is_super_admin()` or the caller holds any `job_reviewers` row; writes a `candidate_access_log` row (`action='talent_search'`); returns only `in_talent_pool` candidates with a live `talent_community` consent.
- Retention (pg_cron, values to confirm with counsel): rejected/withdrawn applications and non-pool candidates anonymized after 24 months (`anonymized_at`, PII nulled, documents deleted from Storage via Edge Function); talent-pool profiles expire after 24 months unless consent renewed; erasure RPC `erase_candidate(p_candidate uuid)` (Super Admin) logs and anonymizes.

## 6. RLS

- `anon`: SELECT only `career_areas`, `job_locations`, `career_benefits`, `life_items`, `jobs`, `job_platforms`, `application_questions` (of published jobs), `team_profiles` (published and consented) where `status='published'`, not demo, not archived. `jobs.compensation_text` is exposed through the view `public.v_jobs` only when `salary_visibility` is true. NO access to `candidates`, `applications`, `application_*`, `candidate_*`, `job_reviewers`; every public write goes through Edge Functions with the service role.
- `candidates`, `applications`, `application_events`, `application_stage_results`, `candidate_documents`: SELECT/UPDATE for `is_super_admin()` or a profile with a `job_reviewers` row for the application's job (for `candidates`: via any of their applications, or Super Admin). Content Admin without a reviewer row sees nothing. **System Admin has no policy on candidate tables** (infrastructure only). No DELETE for anyone except through `erase_candidate`. `application_events` and `candidate_access_log` are append-only (`revoke update, delete`).
- Storage: `cv-uploads` has no anon or authenticated policies; CVs are served only by the Route Handler (service role, aal2 check, 60-second signed URL, `candidate_access_log` row).
- Careers content tables: Content Admin drafts and submits; Super Admin approves and publishes; System Admin read and operations.
- pgTAP: anon cannot select candidates/applications; a reviewer of job A cannot read an application to job B; System Admin cannot read candidates; a direct status update raises; a published job with no pipeline cannot exist; `is_public_profile=true` is rejected; a `team_profiles` row without consent cannot be published.

## 7. Publish gates

Jobs, research opportunities, internships, benefits, life items and Career Areas use the standard workflow (draft → in_review → approved → published, Super Admin publishes, revisions + rollback). `team_profiles` additionally require `consented_public` + `consent_recorded_at` (DB check). Compensation text requires `salary_visibility` and Super Admin confirmation (`compensation_confirmed_by` captured via the `publish_approvals` row `content_type='job_compensation'`, `required_signoff_role='super_admin'`, approver ≠ last editor). Careers content never needs Regulatory/Medical sign-off.

## 8. Admin module (CaMS, `apps/admin/cams`)

Screens: Jobs (editor with Section Builder, FK pickers for Branch/Department/Platforms/Career Area/Location/Pipeline, questions, reviewers) · Career Areas · Locations · Assessment Pipelines (ordered stages) · Applications (per-job board by status, stage results, notes, `advance_application`) · Candidates and Talent Community (search by skills/interests, consent and retention view, CV via signed URL) · Research, Internship and Fellowship listings (same editor, `listing_kind`) · Life items · Benefits · Team Profiles (consent capture) · Careers content/SEO · Notifications (templates) · Analytics (privacy-safe: applications per job, funnel counts, time-in-stage; no PII) · Audit viewer. MFA required. Candidate lists are hidden from users without access (routes return 404, not 403).

## 9. Edge Functions & public components

Edge Functions: `job-apply` (Turnstile, honeypot, rate limit 5/hour/IP hash via `rate_limits`, zod validation, duplicate check on `candidate_id+job_id`, files through `scan-upload` into `cv-uploads` and only `clean` files kept, creates candidate + consent + application + `form_submissions` row, Resend confirmation with the reference and notification to the job's reviewers/`contact_routes` recruitment route); `talent-submit` (same hardening; creates a `candidates` row with `talent_community` consent, never an application); `careers-retention` (pg_cron target); `careers-publish-hook` → `/api/revalidate` for `careers-*` tags. Components: `CareersHero`, `CareerAreaGrid`, `JobSearch` (GET form, works without JS), `JobCard`, `JobDetail`, `ApplicationForm` (labelled fields, announced errors, resumable draft in sessionStorage without PII beyond typed fields), `PlatformCareerCards`, `BranchCareerCards`, `LifeGallery`, `PeopleGrid`, `TalentForm`. Empty states: "No open positions right now. Join our Talent Community." / "Nothing to show yet." No placeholder jobs, benefits, offices or people.

## 10. SEO

`seo_meta` per page and per job. JSON-LD: `JobPosting` per open published job (`title`, `description`, `datePosted`, `validThrough` from the deadline, `employmentType`, `hiringOrganization` from the branch row, `jobLocation`/`jobLocationType` for remote, `identifier`, `directApply:true`; `baseSalary` only when `salary_visibility`), `Organization` on the landing page, `BreadcrumbList`. Expired or archived jobs leave the sitemap and return the page with an "closed" notice and `noindex`. `/careers/talent-community`, apply confirmation and filtered-empty pages: `noindex`. Sitemap from published, open rows only.

## 11. Acceptance checklist

- [ ] `/careers` renders the locked order of §4 from the database; routes of §2 resolve.
- [ ] Every job's Branch/Department/Platform/Career Area is an FK; no typed organizational label exists in any table or component.
- [ ] Filter lists come from data; platform and branch filtered views show only genuinely open jobs.
- [ ] Application is structured; no email-CV path exists; files are malware-scanned and only `clean` stored; reference returned; confirmation emailed.
- [ ] Different jobs follow their configured pipelines; a published job without a pipeline is rejected.
- [ ] Status changes only through `advance_application`; events and audit rows written.
- [ ] Talent Community is never publicly queryable; `is_public_profile` cannot be true; admin search works and logs.
- [ ] Reviewer scoping verified: job-A reviewer cannot read job-B applications; System Admin cannot read candidates.
- [ ] Home teaser counts come from `public_careers_counts()`; zero counts hide the block; no hard-coded numbers.
- [ ] Life at InnovaSci, Benefits and Our People are empty states unless real, consented rows exist.
- [ ] `JobPosting` JSON-LD valid; expired jobs drop out; Lighthouse perf ≥ 90, a11y ≥ 95; axe clean.
- [ ] Retention jobs and erasure RPC tested; audit on every status change and candidate-data access.
- [ ] No fourth admin role; service-role key not in client bundles.

## 12. Anti-patterns

Typed branch/department/platform names on jobs; one pipeline for every role; "email your CV"; a public talent directory or public candidate profiles; invented offices, lab photos, benefits or counts; placeholder jobs for platforms with no openings; recruiter/hiring-manager roles; direct anon inserts; CVs behind long-lived or public URLs; showing candidate data to System Admin or to other departments by default; merging ISOU/ISOA teaching with employment; presenting AI model/API roles as IAI&ST jobs; hard-coded filter lists; editing schema in the dashboard.
