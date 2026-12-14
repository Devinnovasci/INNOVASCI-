-- PAGE 11 — Careers. Database-driven talent ecosystem; no jobs, people,
-- benefits, offices or claims are seeded.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'listing_kind'
  ) then
    create type public.listing_kind as enum ('job','research_opportunity','internship','fellowship');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'employment_type'
  ) then
    create type public.employment_type as enum ('full_time','part_time','internship','fellowship','contract');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'work_mode'
  ) then
    create type public.work_mode as enum ('on_site','hybrid','remote');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'experience_level'
  ) then
    create type public.experience_level as enum ('entry','mid','senior','lead','executive');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'application_status'
  ) then
    create type public.application_status as enum ('submitted','under_review','shortlisted','assessment','interview','final_review','offer','hired','rejected','withdrawn','talent_pool');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'stage_result'
  ) then
    create type public.stage_result as enum ('pending','passed','failed','skipped');
  end if;
end;
$$;
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'scan_status'
  ) then
    create type public.scan_status as enum ('pending','clean','infected','failed');
  end if;
end;
$$;

create table if not exists public.career_areas (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  archived_at timestamptz
);

create table if not exists public.job_locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  country text,
  display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create table if not exists public.assessment_pipelines (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  status public.content_status not null default 'draft'
);

create table if not exists public.assessment_stages (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.assessment_pipelines(id) on delete cascade,
  position int not null,
  label text not null,
  stage_type text not null check (stage_type in ('application','technical','scientific','coding','system_design','interview','research_discussion','commercial','leadership','final')),
  unique (pipeline_id, position)
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  listing_kind public.listing_kind not null default 'job',
  branch_id uuid not null references public.branches(id),
  department_id uuid references public.departments(id) on delete set null,
  pharma_function_id uuid references public.pharma_departments(id) on delete set null,
  career_area_id uuid not null references public.career_areas(id),
  location_id uuid references public.job_locations(id),
  employment_type public.employment_type not null,
  work_mode public.work_mode not null,
  experience_level public.experience_level not null,
  short_description text,
  full_description text,
  responsibilities text,
  required_qualifications text,
  preferred_qualifications text,
  technical_skills text[] not null default '{}',
  scientific_skills text[] not null default '{}',
  what_youll_build text,
  who_youll_work_with text,
  reporting_structure text,
  application_requirements text,
  salary_visibility boolean not null default false,
  compensation_text text,
  compensation_confirmed_by uuid references public.profiles(id),
  application_deadline date,
  assessment_pipeline_id uuid references public.assessment_pipelines(id),
  featured boolean not null default false,
  display_order int not null default 0,
  is_demo boolean not null default false,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (department_id is null or pharma_function_id is null),
  check (not salary_visibility or compensation_text is not null),
  check (status <> 'published' or assessment_pipeline_id is not null)
);
create index if not exists jobs_filter_idx on public.jobs(status, listing_kind, branch_id, career_area_id);
create index if not exists jobs_fts on public.jobs using gin (to_tsvector('simple', coalesce(title,'')||' '||coalesce(short_description,'')));

create table if not exists public.job_platforms (
  job_id uuid references public.jobs(id) on delete cascade,
  platform_id uuid references public.platforms(id) on delete restrict,
  primary key (job_id, platform_id)
);

create table if not exists public.application_questions (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  position int not null,
  prompt text not null,
  required boolean not null default false,
  max_length int not null default 2000
);

create table if not exists public.job_reviewers (
  job_id uuid references public.jobs(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete cascade,
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now(),
  primary key (job_id, profile_id)
);

create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  email_hash text not null unique,
  phone text,
  country text,
  areas_of_interest uuid[] not null default '{}',
  skills text[] not null default '{}',
  research_interests text,
  preferred_location text,
  work_preference public.work_mode,
  portfolio_url text check (portfolio_url is null or portfolio_url ~ '^https://'),
  github_url text check (github_url is null or github_url ~ '^https://'),
  linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://'),
  in_talent_pool boolean not null default false,
  comms_opt_in boolean not null default false,
  is_public_profile boolean not null default false check (is_public_profile = false),
  retention_until date,
  anonymized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists candidates_skills_gin on public.candidates using gin (skills);
create index if not exists candidates_fts on public.candidates using gin (to_tsvector('simple', coalesce(research_interests,'')));

create table if not exists public.candidate_consents (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  purpose text not null check (purpose in ('application','talent_community','communications')),
  notice_version text not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz
);

create sequence if not exists public.application_ref_seq;
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('APP-'||extract(year from now())::int||'-'||lpad(nextval('public.application_ref_seq')::text,6,'0')),
  candidate_id uuid not null references public.candidates(id) on delete restrict,
  job_id uuid not null references public.jobs(id) on delete restrict,
  education jsonb,
  experience jsonb,
  publications jsonb,
  research_projects jsonb,
  cover_letter text,
  references_info jsonb,
  answers jsonb,
  application_status public.application_status not null default 'submitted',
  assigned_reviewer uuid references public.profiles(id),
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (candidate_id, job_id)
);

create table if not exists public.application_events (
  id bigint generated always as identity primary key,
  application_id uuid not null references public.applications(id) on delete cascade,
  from_status public.application_status,
  to_status public.application_status not null,
  note text,
  actor uuid references public.profiles(id),
  at timestamptz not null default now()
);

create table if not exists public.application_stage_results (
  application_id uuid references public.applications(id) on delete cascade,
  stage_id uuid references public.assessment_stages(id),
  result public.stage_result not null default 'pending',
  notes text,
  reviewer uuid references public.profiles(id),
  decided_at timestamptz,
  primary key (application_id, stage_id)
);

create table if not exists public.candidate_documents (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates(id) on delete cascade,
  application_id uuid references public.applications(id) on delete cascade,
  kind text not null check (kind in ('cv','portfolio','cover_letter','other')),
  storage_path text not null,
  mime text not null,
  size_bytes int not null check (size_bytes <= 10485760),
  scan_status public.scan_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.candidate_access_log (
  id bigint generated always as identity primary key,
  candidate_id uuid,
  application_id uuid,
  document_id uuid,
  actor uuid references public.profiles(id),
  action text not null,
  at timestamptz not null default now()
);

create table if not exists public.career_benefits (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create table if not exists public.life_items (
  id uuid primary key default gen_random_uuid(),
  group_key text not null check (group_key in ('research','ai_tech','laboratory','other')),
  title text not null,
  body text,
  media_id uuid references public.media_assets(id),
  display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create table if not exists public.team_profiles (
  id uuid primary key default gen_random_uuid(),
  researcher_id uuid references public.researchers(id) on delete set null,
  name text,
  role_title text,
  department_id uuid references public.departments(id) on delete set null,
  people_group text not null check (people_group in ('scientists','engineers','researchers','technologists','product','commercial')),
  expertise text,
  linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://'),
  website_url text check (website_url is null or website_url ~ '^https://'),
  consented_public boolean not null default false,
  consent_recorded_at timestamptz,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  check (researcher_id is not null or name is not null),
  check (status <> 'published' or (consented_public and consent_recorded_at is not null))
);

create table if not exists public.application_transitions (
  from_status public.application_status not null,
  to_status public.application_status not null,
  primary key (from_status, to_status)
);
insert into public.application_transitions (from_status, to_status) values
  ('submitted','under_review'), ('submitted','rejected'), ('submitted','withdrawn'), ('submitted','talent_pool'),
  ('under_review','shortlisted'), ('under_review','rejected'), ('under_review','withdrawn'), ('under_review','talent_pool'),
  ('shortlisted','assessment'), ('shortlisted','rejected'), ('shortlisted','withdrawn'), ('shortlisted','talent_pool'),
  ('assessment','interview'), ('assessment','rejected'), ('assessment','withdrawn'), ('assessment','talent_pool'),
  ('interview','final_review'), ('interview','rejected'), ('interview','withdrawn'), ('interview','talent_pool'),
  ('final_review','offer'), ('final_review','rejected'), ('final_review','withdrawn'), ('final_review','talent_pool'),
  ('offer','hired'), ('offer','rejected'), ('offer','withdrawn'), ('offer','talent_pool')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Guards, RPCs and public views
-- ---------------------------------------------------------------------------

create or replace function public.jobs_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_privileged() then return new; end if;
  if new.status = 'published' and new.assessment_pipeline_id is null then
    raise exception 'A published job requires an assessment pipeline' using errcode = '23514';
  end if;
  if new.salary_visibility and new.compensation_text is null then
    raise exception 'Compensation text is required when salary visibility is enabled' using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.block_application_status_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if public.is_privileged() or current_setting('innovasci.application_transition', true) = 'on' then
    return new;
  end if;
  if new.application_status is distinct from old.application_status then
    raise exception 'Application status changes must use advance_application()' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.advance_application(p_app uuid, p_to public.application_status, p_note text)
returns public.application_status language plpgsql security definer set search_path = '' as $$
declare
  v_from public.application_status;
  v_job uuid;
  v_candidate uuid;
begin
  select a.application_status, a.job_id, a.candidate_id into v_from, v_job, v_candidate
  from public.applications a where a.id = p_app for update;
  if v_from is null then raise exception 'Application not found' using errcode = 'P0002'; end if;
  if not public.is_super_admin() and not exists (select 1 from public.job_reviewers r where r.job_id = v_job and r.profile_id = auth.uid()) then
    raise exception 'Not authorized for this application' using errcode = '42501';
  end if;
  if not exists (select 1 from public.application_transitions t where t.from_status = v_from and t.to_status = p_to) then
    raise exception 'Invalid application transition' using errcode = '23514';
  end if;
  perform set_config('innovasci.application_transition', 'on', true);
  update public.applications set application_status = p_to, updated_by = auth.uid(), updated_at = now() where id = p_app;
  perform set_config('innovasci.application_transition', 'off', true);
  insert into public.application_events (application_id, from_status, to_status, note, actor) values (p_app, v_from, p_to, p_note, auth.uid());
  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, 'application_status', 'applications', p_app::text, jsonb_build_object('from', v_from, 'to', p_to, 'note', p_note));
  if p_to = 'talent_pool' and exists (select 1 from public.candidate_consents c where c.candidate_id = v_candidate and c.purpose = 'talent_community' and c.withdrawn_at is null) then
    update public.candidates set in_talent_pool = true where id = v_candidate;
  end if;
  return p_to;
end;
$$;

create or replace function public.public_careers_counts()
returns table(open_positions int, research_opportunities int, internship_programs int)
language sql stable security definer set search_path = '' as $$
  select
    count(*) filter (where listing_kind = 'job')::int,
    count(*) filter (where listing_kind = 'research_opportunity')::int,
    count(*) filter (where listing_kind in ('internship','fellowship'))::int
  from public.jobs
  where status = 'published' and not is_demo and archived_at is null
    and (application_deadline is null or application_deadline >= current_date);
$$;

create or replace function public.search_talent(p_skills text[] default '{}', p_interests uuid[] default '{}', p_q text default '', p_limit int default 50)
returns setof public.candidates language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_super_admin() or exists (select 1 from public.job_reviewers r where r.profile_id = auth.uid())) then
    raise exception 'Talent search is restricted' using errcode = '42501';
  end if;
  insert into public.candidate_access_log (actor, action) values (auth.uid(), 'talent_search');
  return query
  select c.* from public.candidates c
  where c.in_talent_pool and c.anonymized_at is null
    and exists (select 1 from public.candidate_consents cc where cc.candidate_id = c.id and cc.purpose = 'talent_community' and cc.withdrawn_at is null)
    and (coalesce(array_length(p_skills, 1), 0) = 0 or c.skills && p_skills)
    and (coalesce(array_length(p_interests, 1), 0) = 0 or c.areas_of_interest && p_interests)
    and (coalesce(p_q, '') = '' or c.research_interests ilike '%' || p_q || '%')
  order by c.updated_at desc limit greatest(1, least(coalesce(p_limit, 50), 200));
end;
$$;

create or replace function public.erase_candidate(p_candidate uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_super_admin() then raise exception 'Only a Super Admin can erase a candidate' using errcode = '42501'; end if;
  update public.candidates set full_name = 'Erased candidate', email = concat('erased+', id, '@invalid.local'), phone = null, country = null,
    research_interests = null, preferred_location = null, portfolio_url = null, github_url = null, linkedin_url = null,
    skills = '{}', areas_of_interest = '{}', anonymized_at = now()
  where id = p_candidate;
  insert into public.candidate_access_log (candidate_id, actor, action) values (p_candidate, auth.uid(), 'erasure');
  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, 'erase_candidate', 'candidates', p_candidate::text, '{}'::jsonb);
end;
$$;

create or replace view public.v_public_jobs as
select j.id, j.slug, j.title, j.listing_kind, j.branch_id, b.name as branch_name, b.slug as branch_slug, b.category_id as branch_category_id,
       j.department_id, coalesce(d.name, pd.name) as department_name,
       j.career_area_id, ca.name as career_area_name, ca.slug as career_area_slug,
       j.location_id, l.label as location_label, j.employment_type, j.work_mode, j.experience_level,
       j.short_description, j.full_description, j.responsibilities, j.required_qualifications, j.preferred_qualifications,
       j.technical_skills, j.scientific_skills, j.what_youll_build, j.who_youll_work_with, j.reporting_structure,
       j.application_requirements, case when j.salary_visibility then j.compensation_text else null end as compensation_text,
       j.salary_visibility, j.application_deadline, j.assessment_pipeline_id, j.featured, j.display_order, j.published_at,
       (j.application_deadline is null or j.application_deadline >= current_date) as is_open
from public.jobs j
join public.branches b on b.id = j.branch_id and b.status = 'published' and b.archived_at is null
join public.career_areas ca on ca.id = j.career_area_id and ca.status = 'published' and ca.archived_at is null
left join public.departments d on d.id = j.department_id
left join public.pharma_departments pd on pd.id = j.pharma_function_id
left join public.job_locations l on l.id = j.location_id and l.status = 'published'
where j.status = 'published' and j.archived_at is null and not j.is_demo;

create or replace view public.v_public_job_platforms as
select jp.job_id, jp.platform_id, p.slug as platform_slug, p.name as platform_name
from public.job_platforms jp
join public.jobs j on j.id = jp.job_id and j.status = 'published' and j.archived_at is null and not j.is_demo
join public.platforms p on p.id = jp.platform_id and p.status = 'published' and p.archived_at is null;

create or replace view public.v_public_application_questions as
select q.id, q.job_id, q.position, q.prompt, q.required, q.max_length
from public.application_questions q
join public.jobs j on j.id = q.job_id and j.status = 'published' and j.archived_at is null and not j.is_demo;

create or replace view public.v_public_career_areas as
select id, slug, name, description, display_order from public.career_areas
where status = 'published' and archived_at is null;

create or replace view public.v_public_job_locations as
select id, slug, label, country, display_order from public.job_locations where status = 'published';

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.career_areas enable row level security;
alter table public.job_locations enable row level security;
alter table public.assessment_pipelines enable row level security;
alter table public.assessment_stages enable row level security;
alter table public.jobs enable row level security;
alter table public.job_platforms enable row level security;
alter table public.application_questions enable row level security;
alter table public.job_reviewers enable row level security;
alter table public.candidates enable row level security;
alter table public.candidate_consents enable row level security;
alter table public.applications enable row level security;
alter table public.application_events enable row level security;
alter table public.application_stage_results enable row level security;
alter table public.candidate_documents enable row level security;
alter table public.candidate_access_log enable row level security;
alter table public.career_benefits enable row level security;
alter table public.life_items enable row level security;
alter table public.team_profiles enable row level security;
alter table public.application_transitions enable row level security;

drop policy if exists career_areas_public on public.career_areas;
create policy career_areas_public on public.career_areas for select to anon, authenticated using (status = 'published' and archived_at is null);
drop policy if exists career_areas_admin on public.career_areas;
create policy career_areas_admin on public.career_areas for select to authenticated using (public.is_admin());
drop policy if exists career_areas_write on public.career_areas;
create policy career_areas_write on public.career_areas for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists job_locations_public on public.job_locations;
create policy job_locations_public on public.job_locations for select to anon, authenticated using (status = 'published');
drop policy if exists job_locations_admin on public.job_locations;
create policy job_locations_admin on public.job_locations for select to authenticated using (public.is_admin());
drop policy if exists job_locations_write on public.job_locations;
create policy job_locations_write on public.job_locations for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists pipelines_admin on public.assessment_pipelines;
create policy pipelines_admin on public.assessment_pipelines for select to authenticated using (public.is_admin());
drop policy if exists pipelines_write on public.assessment_pipelines;
create policy pipelines_write on public.assessment_pipelines for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists stages_admin on public.assessment_stages;
create policy stages_admin on public.assessment_stages for select to authenticated using (public.is_admin());
drop policy if exists stages_write on public.assessment_stages;
create policy stages_write on public.assessment_stages for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists jobs_admin on public.jobs;
create policy jobs_admin on public.jobs for select to authenticated using (public.is_admin());
drop policy if exists jobs_write on public.jobs;
create policy jobs_write on public.jobs for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists job_platforms_admin on public.job_platforms;
create policy job_platforms_admin on public.job_platforms for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists questions_admin on public.application_questions;
create policy questions_admin on public.application_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists reviewers_admin on public.job_reviewers;
create policy reviewers_admin on public.job_reviewers for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists candidates_reviewer on public.candidates;
create policy candidates_reviewer on public.candidates for select to authenticated
  using (public.is_super_admin() or exists (
    select 1 from public.applications a join public.job_reviewers r on r.job_id = a.job_id
    where a.candidate_id = candidates.id and r.profile_id = auth.uid()
  ));
drop policy if exists consents_reviewer on public.candidate_consents;
create policy consents_reviewer on public.candidate_consents for select to authenticated
  using (public.is_super_admin() or exists (
    select 1 from public.applications a join public.job_reviewers r on r.job_id = a.job_id
    where a.candidate_id = candidate_consents.candidate_id and r.profile_id = auth.uid()
  ));
drop policy if exists applications_reviewer on public.applications;
create policy applications_reviewer on public.applications for select to authenticated
  using (public.is_super_admin() or exists (select 1 from public.job_reviewers r where r.job_id = applications.job_id and r.profile_id = auth.uid()));
drop policy if exists applications_reviewer_update on public.applications;
create policy applications_reviewer_update on public.applications for update to authenticated
  using (public.is_super_admin() or exists (select 1 from public.job_reviewers r where r.job_id = applications.job_id and r.profile_id = auth.uid()))
  with check (public.is_super_admin() or exists (select 1 from public.job_reviewers r where r.job_id = applications.job_id and r.profile_id = auth.uid()));
drop policy if exists events_reviewer on public.application_events;
create policy events_reviewer on public.application_events for select to authenticated
  using (public.is_super_admin() or exists (select 1 from public.applications a join public.job_reviewers r on r.job_id = a.job_id where a.id = application_events.application_id and r.profile_id = auth.uid()));
drop policy if exists stage_results_reviewer on public.application_stage_results;
create policy stage_results_reviewer on public.application_stage_results for all to authenticated
  using (public.is_super_admin() or exists (select 1 from public.applications a join public.job_reviewers r on r.job_id = a.job_id where a.id = application_stage_results.application_id and r.profile_id = auth.uid()))
  with check (public.is_super_admin() or exists (select 1 from public.applications a join public.job_reviewers r on r.job_id = a.job_id where a.id = application_stage_results.application_id and r.profile_id = auth.uid()));
drop policy if exists candidate_docs_reviewer on public.candidate_documents;
create policy candidate_docs_reviewer on public.candidate_documents for select to authenticated
  using (public.is_super_admin() or exists (select 1 from public.applications a join public.job_reviewers r on r.job_id = a.job_id where a.candidate_id = candidate_documents.candidate_id and r.profile_id = auth.uid()));
drop policy if exists access_log_admin on public.candidate_access_log;
create policy access_log_admin on public.candidate_access_log for select to authenticated using (public.is_super_admin());
drop policy if exists transitions_read on public.application_transitions;
create policy transitions_read on public.application_transitions for select to authenticated using (public.is_admin());

drop policy if exists benefits_public on public.career_benefits;
create policy benefits_public on public.career_benefits for select to anon, authenticated using (status = 'published');
drop policy if exists benefits_admin on public.career_benefits;
create policy benefits_admin on public.career_benefits for select to authenticated using (public.is_admin());
drop policy if exists benefits_write on public.career_benefits;
create policy benefits_write on public.career_benefits for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists life_public on public.life_items;
create policy life_public on public.life_items for select to anon, authenticated using (status = 'published');
drop policy if exists life_admin on public.life_items;
create policy life_admin on public.life_items for select to authenticated using (public.is_admin());
drop policy if exists life_write on public.life_items;
create policy life_write on public.life_items for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists team_public on public.team_profiles;
create policy team_public on public.team_profiles for select to anon, authenticated using (status = 'published' and consented_public);
drop policy if exists team_admin on public.team_profiles;
create policy team_admin on public.team_profiles for select to authenticated using (public.is_admin());
drop policy if exists team_write on public.team_profiles;
create policy team_write on public.team_profiles for all to authenticated using (public.is_super_admin() or public.has_role('content_admin')) with check (public.is_super_admin() or public.has_role('content_admin'));

drop trigger if exists career_areas_audit on public.career_areas;
create trigger career_areas_audit after insert or update or delete on public.career_areas for each row execute function public.audit_row();
drop trigger if exists jobs_audit on public.jobs;
create trigger jobs_audit after insert or update or delete on public.jobs for each row execute function public.audit_row();
drop trigger if exists jobs_guard on public.jobs;
create trigger jobs_guard before insert or update on public.jobs for each row execute function public.jobs_guard();
drop trigger if exists jobs_publish on public.jobs;
create trigger jobs_publish before insert or update on public.jobs for each row execute function public.gate_publish('job');
drop trigger if exists applications_updated_at on public.applications;
create trigger applications_updated_at before update on public.applications for each row execute function public.set_updated_at();
drop trigger if exists applications_status_guard on public.applications;
create trigger applications_status_guard before update on public.applications for each row execute function public.block_application_status_update();
drop trigger if exists candidates_updated_at on public.candidates;
create trigger candidates_updated_at before update on public.candidates for each row execute function public.set_updated_at();
drop trigger if exists applications_audit on public.applications;
create trigger applications_audit after insert or update or delete on public.applications for each row execute function public.audit_row();
drop trigger if exists candidates_audit on public.candidates;
create trigger candidates_audit after insert or update or delete on public.candidates for each row execute function public.audit_row();
drop trigger if exists team_profiles_audit on public.team_profiles;
create trigger team_profiles_audit after insert or update or delete on public.team_profiles for each row execute function public.audit_row();
drop trigger if exists benefits_audit on public.career_benefits;
create trigger benefits_audit after insert or update or delete on public.career_benefits for each row execute function public.audit_row();
drop trigger if exists life_audit on public.life_items;
create trigger life_audit after insert or update or delete on public.life_items for each row execute function public.audit_row();

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant select on public.v_public_jobs, public.v_public_job_platforms, public.v_public_application_questions,
  public.v_public_career_areas, public.v_public_job_locations to anon, authenticated;
grant select on public.career_areas, public.job_locations, public.career_benefits, public.life_items, public.team_profiles to anon, authenticated;
grant select, insert, update on public.career_areas, public.job_locations, public.assessment_pipelines,
  public.assessment_stages, public.jobs, public.job_platforms, public.application_questions,
  public.job_reviewers, public.career_benefits, public.life_items, public.team_profiles to authenticated;
grant select, update on public.candidates, public.applications, public.candidate_consents,
  public.application_events, public.application_stage_results, public.candidate_documents to authenticated;
grant select on public.candidate_access_log to authenticated;
grant select on public.application_transitions to authenticated;
grant execute on function public.public_careers_counts() to anon, authenticated;
grant execute on function public.search_talent(text[], uuid[], text, int) to authenticated;
grant execute on function public.advance_application(uuid, public.application_status, text) to authenticated;
grant execute on function public.erase_candidate(uuid) to authenticated;

revoke update, delete on public.application_events from public, anon, authenticated;
revoke update, delete on public.candidate_access_log from public, anon, authenticated;
revoke insert, delete on public.candidates from public, anon, authenticated;
revoke insert, delete on public.applications from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Structural seeds (no jobs, benefits, people or life stories)
-- ---------------------------------------------------------------------------

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('careers', '/careers', 'Careers', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select p.id, v.type, v.position, v.data, 'published'
from public.pages p
cross join (values
  ('hero', 1, jsonb_build_object('eyebrow', 'CAREERS', 'heading', 'Build the future of science with InnovaSci', 'primary_cta_label', 'View Open Positions', 'primary_cta_href', '/careers/jobs', 'secondary_cta_label', 'Explore Research Opportunities', 'secondary_cta_href', '/careers/research', 'strip', jsonb_build_array('Scientific Discovery','AI & Computing','Engineering','Laboratory Science','Technology','Commercialization'))),
  ('why', 2, jsonb_build_object('heading', 'WHY INNOVASCI')),
  ('career_areas', 3, jsonb_build_object('heading', 'CAREER AREAS')),
  ('open_positions', 4, jsonb_build_object('heading', 'OPEN POSITIONS')),
  ('research_opportunities', 5, jsonb_build_object('heading', 'RESEARCH OPPORTUNITIES')),
  ('internships_fellowships', 6, jsonb_build_object('heading', 'INTERNSHIPS & FELLOWSHIPS')),
  ('platforms', 7, jsonb_build_object('heading', 'WORK WITH OUR PLATFORMS')),
  ('branches', 8, jsonb_build_object('heading', 'WORK WITH OUR BRANCHES')),
  ('life', 9, jsonb_build_object('heading', 'LIFE AT INNOVASCI')),
  ('people', 10, jsonb_build_object('heading', 'OUR PEOPLE')),
  ('talent_community', 11, jsonb_build_object('heading', 'DON''T SEE YOUR ROLE?', 'body', 'Join our private Talent Community and tell us what you want to build.')),
  ('benefits', 12, jsonb_build_object('heading', 'WHAT WE OFFER')),
  ('contact', 13, jsonb_build_object('heading', 'CONTACT'))
) as v(type, position, data)
where p.slug = 'careers'
  and not exists (select 1 from public.page_sections s where s.page_id = p.id and s.type = v.type and s.archived_at is null);

insert into public.seo_meta (content_type, content_id, title, description, canonical_path)
select 'pages', p.id, 'Careers', 'Build the future of science with InnovaSci AI Labs.', '/careers'
from public.pages p where p.slug = 'careers'
on conflict (content_type, content_id) do nothing;

insert into public.career_areas (slug, name, display_order, status)
select v.slug, v.name, v.ord, 'published'
from (values
  ('ai-machine-learning','AI & ML',1), ('scientific-computing','Scientific Computing',2),
  ('computational-life-sciences','Computational Life Sciences',3), ('computational-agriculture','Computational Agriculture',4),
  ('bioinformatics','Bioinformatics',5), ('cheminformatics','Cheminformatics',6),
  ('drug-discovery','Drug Discovery',7), ('pharmacology','Pharmacology',8),
  ('plant-agricultural-science','Plant & Agricultural Science',9), ('food-science-safety','Food Science & Food Safety',10),
  ('robotics-autonomous-laboratories','Robotics & Autonomous Laboratories',11), ('software-engineering','Software Engineering',12),
  ('data-engineering','Data Engineering',13), ('mlops-ai-infrastructure','MLOps / AI Infrastructure',14),
  ('cloud-hpc-gpu-computing','Cloud / HPC / GPU Computing',15), ('scientific-product-engineering','Scientific Product Engineering',16),
  ('product-design','Product & Design',17), ('business-development','Business Development',18),
  ('technology-commercialization','Technology Commercialization',19), ('regulatory-quality','Regulatory / Quality',20),
  ('operations-corporate-functions','Operations & Corporate Functions',21)
) as v(slug, name, ord)
on conflict (slug) do nothing;

insert into public.contact_routes (route_key, label, display_order, status)
values ('recruitment', 'Recruitment', 11, 'draft')
on conflict (route_key) do nothing;
