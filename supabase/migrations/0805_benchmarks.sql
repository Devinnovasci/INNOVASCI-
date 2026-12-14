-- PAGE_08 — Benchmarks (BMS). Scientific evaluation records, taxonomy,
-- approval chain, public read views and role-scoped access.
-- Structure only: no benchmark, dataset, model submission or score is seeded.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'benchmark_type'
  ) then
    create type public.benchmark_type as enum ('public','internal','private','research','production','challenge','experimental');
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
      and t.typname = 'benchmark_status'
  ) then
    create type public.benchmark_status as enum ('draft','internal_testing','validated','published','deprecated','archived');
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
      and t.typname = 'result_visibility'
  ) then
    create type public.result_visibility as enum ('public','partner','research','internal','confidential');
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
      and t.typname = 'governance_status'
  ) then
    create type public.governance_status as enum ('not_run','in_progress','passed','failed');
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
      and t.typname = 'eval_stage'
  ) then
    create type public.eval_stage as enum ('security_validation','interface_validation','benchmark_selection','iscf_job','benchmark_runner','metrics_engine','quality_checks','human_review','results');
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
      and t.typname = 'eval_state'
  ) then
    create type public.eval_state as enum ('queued','running','succeeded','failed','rejected');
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
      and t.typname = 'evaluation_kind'
  ) then
    create type public.evaluation_kind as enum ('offline','online','agentic','end_to_end');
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
      and t.typname = 'modality'
  ) then
    create type public.modality as enum ('text','sequence','structure','image','tabular','multimodal');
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
      and t.typname = 'benchmark_approval_stage'
  ) then
    create type public.benchmark_approval_stage as enum ('scientific_reviewer','technical_reviewer','super_admin');
  end if;
end;
$$;

-- Dataset kinds are a table, not an enum, so a Super Admin can add one from
-- BMS without a code or migration change.
create table if not exists public.dataset_kinds (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  display_order int not null default 0,
  status public.content_status not null default 'published'
);

create table if not exists public.benchmark_domains (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  platform_id uuid references public.platforms(id),
  description text,
  display_order int not null default 0,
  is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.benchmark_categories (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.benchmark_domains(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  related_engine_id uuid references public.platform_components(id),
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (domain_id, slug)
);

create table if not exists public.datasets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null references public.dataset_kinds(slug),
  version text not null,
  provenance text not null,
  licensing text not null,
  access_level text not null,
  privacy_notes text,
  security_notes text,
  usage_restrictions text,
  quality_notes text,
  leakage_check_status public.governance_status not null default 'not_run',
  decontamination_status public.governance_status not null default 'not_run',
  data_fabric_platform_id uuid references public.platform_components(id),
  data_fabric_platform_ref uuid references public.platforms(id),
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (name, version)
);

create table if not exists public.metrics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  metric_type text not null,
  version text not null default '1',
  description text,
  higher_is_better boolean not null default true,
  applicable_domain_ids uuid[] not null default '{}',
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (name, version)
);

create table if not exists public.evaluation_protocols (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  steps jsonb not null default '[]'::jsonb,
  statistical_testing_method text,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.leaderboard_dimensions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  is_overall boolean not null default false,
  display_order int not null default 0
);

create table if not exists public.benchmarks (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.benchmark_domains(id) on delete restrict,
  category_id uuid not null references public.benchmark_categories(id) on delete restrict,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  acronym text,
  benchmark_type public.benchmark_type not null,
  evaluation_kind public.evaluation_kind not null default 'offline',
  modality public.modality,
  task text,
  description text,
  scientific_problem text,
  task_definition text,
  methodology text,
  limitations text,
  citation text,
  dataset_id uuid references public.datasets(id),
  protocol_id uuid references public.evaluation_protocols(id),
  version text not null default '1.0',
  requires_experimental_validation boolean not null default false,
  related_platform_id uuid references public.platforms(id),
  featured boolean not null default false,
  display_order int not null default 0,
  status public.benchmark_status not null default 'draft',
  content_status public.content_status not null default 'draft',
  published_at timestamptz,
  is_demo boolean not null default false,
  archived_at timestamptz,
  seo_title text,
  seo_description text,
  canonical_path text,
  og_image_id uuid references public.media_assets(id),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (domain_id, slug),
  check (status <> 'published' or published_at is not null)
);
create index if not exists benchmarks_domain_idx on public.benchmarks(domain_id, category_id, display_order) where archived_at is null;
create index if not exists benchmarks_public_idx on public.benchmarks(status, content_status, benchmark_type) where archived_at is null;

create table if not exists public.benchmark_metrics (
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade,
  metric_id uuid not null references public.metrics(id) on delete restrict,
  is_primary boolean not null default false,
  primary key (benchmark_id, metric_id)
);
create unique index if not exists benchmark_one_primary_metric on public.benchmark_metrics(benchmark_id) where is_primary;

create table if not exists public.benchmark_dimensions (
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade,
  dimension_id uuid not null references public.leaderboard_dimensions(id) on delete restrict,
  primary key (benchmark_id, dimension_id)
);

create table if not exists public.benchmark_baselines (
  id uuid primary key default gen_random_uuid(),
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade,
  label text not null,
  description text,
  score numeric,
  metric_id uuid references public.metrics(id),
  created_at timestamptz not null default now()
);

create table if not exists public.benchmark_versions (
  id uuid primary key default gen_random_uuid(),
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade,
  version text not null,
  changelog text,
  released_at timestamptz,
  unique (benchmark_id, version)
);

create table if not exists public.benchmark_related (
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade,
  related_id uuid not null references public.benchmarks(id) on delete cascade,
  primary key (benchmark_id, related_id),
  check (benchmark_id <> related_id)
);

create table if not exists public.methodology_sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  body jsonb,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.model_submissions (
  id uuid primary key default gen_random_uuid(),
  model_name text not null,
  model_version text not null,
  developer text not null,
  model_type text not null,
  api_endpoint text check (api_endpoint is null or api_endpoint ~ '^https://'),
  artifact_path text,
  license text,
  domain_ids uuid[] not null default '{}',
  capabilities text,
  contact_email text not null check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  consent_given boolean not null default false,
  status text not null default 'received' check (status in ('received','security_failed','accepted','rejected','withdrawn')),
  status_token_hash text not null,
  security_notes text,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (api_endpoint is not null or artifact_path is not null),
  check (consent_given)
);

create table if not exists public.submission_benchmarks (
  submission_id uuid not null references public.model_submissions(id) on delete cascade,
  benchmark_id uuid not null references public.benchmarks(id) on delete restrict,
  primary key (submission_id, benchmark_id)
);

create table if not exists public.evaluation_jobs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.model_submissions(id) on delete cascade,
  benchmark_id uuid not null references public.benchmarks(id) on delete restrict,
  iscf_job_reference text,
  stage public.eval_stage not null default 'security_validation',
  state public.eval_state not null default 'queued',
  stage_log jsonb not null default '[]'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists evaluation_jobs_state_idx on public.evaluation_jobs(state, stage);

create table if not exists public.benchmark_results (
  id uuid primary key default gen_random_uuid(),
  benchmark_id uuid not null references public.benchmarks(id) on delete restrict,
  submission_id uuid not null references public.model_submissions(id) on delete restrict,
  evaluation_job_id uuid references public.evaluation_jobs(id) on delete set null,
  metric_id uuid not null references public.metrics(id) on delete restrict,
  score numeric not null,
  confidence_interval jsonb,
  benchmark_version text not null,
  dataset_version text not null,
  evaluation_code_version text not null,
  model_version text not null,
  metric_version text not null,
  evaluation_environment text not null,
  evaluated_on date not null,
  model_leakage_check public.governance_status not null default 'not_run',
  experimental_validation_ref text,
  corrects_result_id uuid references public.benchmark_results(id) on delete set null,
  correction_note text,
  result_visibility public.result_visibility not null default 'internal',
  status public.content_status not null default 'draft',
  published_at timestamptz,
  is_demo boolean not null default false,
  model_name text not null,
  developer text not null,
  model_type text not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (benchmark_id, submission_id, metric_id, benchmark_version),
  check (status <> 'published' or published_at is not null),
  check (corrects_result_id is null or nullif(btrim(correction_note), '') is not null)
);
create index if not exists results_board_idx on public.benchmark_results(benchmark_id, metric_id, score desc) where status = 'published';

create table if not exists public.benchmark_approvals (
  id uuid primary key default gen_random_uuid(),
  content_type text not null check (content_type in ('benchmark','benchmark_result')),
  content_id uuid not null,
  stage public.benchmark_approval_stage not null,
  reviewer_id uuid not null references public.profiles(id) on delete restrict,
  comments text not null,
  approved_at timestamptz not null default now(),
  unique (content_type, content_id, stage)
);

create table if not exists public.benchmark_reviewer_scopes (
  user_id uuid not null references public.profiles(id) on delete cascade,
  scope text not null check (scope in ('researcher','scientific_reviewer','technical_reviewer','confidential_access')),
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now(),
  primary key (user_id, scope)
);

create table if not exists public.benchmark_views (
  benchmark_id uuid not null references public.benchmarks(id) on delete cascade,
  day date not null default current_date,
  views int not null default 0,
  primary key (benchmark_id, day)
);

-- ---------------------------------------------------------------------------
-- Helpers and guards
-- ---------------------------------------------------------------------------

create or replace function public.has_bench_scope(p_scope text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.benchmark_reviewer_scopes s
    where s.user_id = auth.uid() and s.scope = p_scope
  );
$$;

create or replace function public.benchmark_approval_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_created_by uuid;
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.reviewer_id is null or nullif(btrim(new.comments), '') is null then
    raise exception 'Benchmark approvals need a reviewer and comments' using errcode = '23514';
  end if;

  if new.stage = 'super_admin' then
    if not public.is_super_admin() then
      raise exception 'Only a Super Admin can sign the final benchmark stage' using errcode = '42501';
    end if;
  elsif not public.has_bench_scope(new.stage::text) then
    raise exception 'Reviewer lacks the % scope', new.stage using errcode = '42501';
  end if;

  if exists (
    select 1 from public.benchmark_approvals a
    where a.content_type = new.content_type
      and a.content_id = new.content_id
      and a.reviewer_id = new.reviewer_id
      and a.stage <> new.stage
  ) then
    raise exception 'One user cannot sign two approval stages' using errcode = '23514';
  end if;

  if new.content_type = 'benchmark' then
    select b.created_by into v_created_by from public.benchmarks b where b.id = new.content_id;
  else
    select b.created_by into v_created_by
    from public.benchmark_results r
    join public.benchmarks b on b.id = r.benchmark_id
    where r.id = new.content_id;
  end if;

  if v_created_by is not null and v_created_by = new.reviewer_id then
    raise exception 'The researcher who created the item cannot approve it' using errcode = '42501';
  end if;

  if new.stage = 'technical_reviewer' and not exists (
    select 1 from public.benchmark_approvals a
    where a.content_type = new.content_type and a.content_id = new.content_id
      and a.stage = 'scientific_reviewer'
  ) then
    raise exception 'Scientific review must be signed before technical review' using errcode = '23514';
  end if;

  if new.stage = 'super_admin' and not exists (
    select 1 from public.benchmark_approvals a
    where a.content_type = new.content_type and a.content_id = new.content_id
      and a.stage = 'technical_reviewer'
  ) then
    raise exception 'Technical review must be signed before final approval' using errcode = '23514';
  end if;

  new.approved_at := coalesce(new.approved_at, now());
  return new;
end;
$$;

create or replace function public.benchmark_publish_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_leak public.governance_status;
  v_decon public.governance_status;
begin
  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published')
     and not public.is_privileged() then
    if not public.is_super_admin() then
      raise exception 'Only a Super Admin can publish a benchmark' using errcode = '42501';
    end if;
    if new.dataset_id is null then
      raise exception 'A published benchmark needs a dataset' using errcode = '23514';
    end if;
    select d.leakage_check_status, d.decontamination_status
      into v_leak, v_decon
      from public.datasets d where d.id = new.dataset_id;
    if v_leak is distinct from 'passed' or v_decon is distinct from 'passed' then
      raise exception 'Dataset leakage and decontamination checks must pass before publication' using errcode = '23514';
    end if;
    if new.protocol_id is null or not exists (
      select 1 from public.evaluation_protocols ep where ep.id = new.protocol_id and ep.status = 'published' and ep.archived_at is null
    ) then
      raise exception 'A published benchmark needs a published evaluation protocol' using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.benchmark_metrics bm join public.metrics mt on mt.id = bm.metric_id
      where bm.benchmark_id = new.id and bm.is_primary and mt.status = 'published' and mt.archived_at is null
    ) then
      raise exception 'A published benchmark needs a published primary metric' using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.datasets ds where ds.id = new.dataset_id and ds.status = 'published' and ds.archived_at is null
    ) then
      raise exception 'A published benchmark needs a published dataset' using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.benchmark_dimensions bd
      join public.leaderboard_dimensions ld on ld.id = bd.dimension_id
      where bd.benchmark_id = new.id and not ld.is_overall
    ) then
      raise exception 'A benchmark needs at least one non-overall leaderboard dimension' using errcode = '23514';
    end if;
    if (select count(distinct a.reviewer_id) from public.benchmark_approvals a
        where a.content_type = 'benchmark' and a.content_id = new.id
          and a.stage in ('scientific_reviewer','technical_reviewer','super_admin')) < 3 then
      raise exception 'The full scientific, technical and Super Admin approval chain is required' using errcode = '42501';
    end if;
    if exists (
      select 1 from public.benchmark_approvals a
      where a.content_type = 'benchmark' and a.content_id = new.id
        and a.reviewer_id = new.created_by
    ) then
      raise exception 'The creating researcher cannot approve their own benchmark' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.result_publish_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_leak public.governance_status;
  v_decon public.governance_status;
  v_type public.benchmark_type;
  v_status public.benchmark_status;
  v_content_status public.content_status;
  v_requires_exp boolean;
  v_created_by uuid;
begin
  if tg_op = 'UPDATE' and old.status = 'published' then
    if new.score is distinct from old.score
       or new.metric_id is distinct from old.metric_id
       or new.benchmark_id is distinct from old.benchmark_id
       or new.submission_id is distinct from old.submission_id
       or new.benchmark_version is distinct from old.benchmark_version
       or new.dataset_version is distinct from old.dataset_version then
      raise exception 'Published scores are immutable; create a corrected result row' using errcode = '23514';
    end if;
  end if;

  if new.corrects_result_id is not null and nullif(btrim(coalesce(new.correction_note, '')), '') is null then
    raise exception 'A corrected result needs a correction note' using errcode = '23514';
  end if;

  if new.status = 'published'
     and (tg_op = 'INSERT' or old.status is distinct from 'published')
     and not public.is_privileged() then
    if not public.is_super_admin() then
      raise exception 'Only a Super Admin can publish a result' using errcode = '42501';
    end if;
    if new.model_leakage_check is distinct from 'passed' then
      raise exception 'Model leakage check must pass before a result is published' using errcode = '23514';
    end if;
    select d.leakage_check_status, d.decontamination_status,
           b.benchmark_type, b.status, b.content_status, b.requires_experimental_validation, b.created_by
      into v_leak, v_decon, v_type, v_status, v_content_status, v_requires_exp, v_created_by
      from public.benchmarks b
      join public.datasets d on d.id = b.dataset_id
      where b.id = new.benchmark_id;
    if v_leak is distinct from 'passed' or v_decon is distinct from 'passed' then
      raise exception 'Dataset leakage and decontamination checks must pass before a result is published' using errcode = '23514';
    end if;
    if new.benchmark_version is null or new.dataset_version is null
       or new.evaluation_code_version is null or new.model_version is null
       or new.metric_version is null or new.evaluation_environment is null
       or new.evaluated_on is null then
      raise exception 'Every published result needs complete reproducibility metadata' using errcode = '23514';
    end if;
    if new.result_visibility = 'public'
       and (v_type is distinct from 'public' or v_status is distinct from 'published' or v_content_status is distinct from 'published') then
      raise exception 'A public result requires a published public benchmark' using errcode = '23514';
    end if;
    if v_requires_exp and new.experimental_validation_ref is null then
      raise exception 'This benchmark requires a LabSynape experimental validation reference' using errcode = '23514';
    end if;
    if (select count(distinct a.reviewer_id) from public.benchmark_approvals a
        where a.content_type = 'benchmark_result' and a.content_id = new.id
          and a.stage in ('scientific_reviewer','technical_reviewer','super_admin')) < 3 then
      raise exception 'The full scientific, technical and Super Admin approval chain is required for results' using errcode = '42501';
    end if;
    if exists (
      select 1 from public.benchmark_approvals a
      where a.content_type = 'benchmark_result' and a.content_id = new.id
        and a.reviewer_id = v_created_by
    ) then
      raise exception 'The creating researcher cannot approve their own result' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists benchmark_domains_updated_at on public.benchmark_domains;
create trigger benchmark_domains_updated_at before update on public.benchmark_domains
  for each row execute function public.set_updated_at();
drop trigger if exists benchmark_categories_updated_at on public.benchmark_categories;
create trigger benchmark_categories_updated_at before update on public.benchmark_categories
  for each row execute function public.set_updated_at();
drop trigger if exists datasets_updated_at on public.datasets;
create trigger datasets_updated_at before update on public.datasets
  for each row execute function public.set_updated_at();
drop trigger if exists metrics_updated_at on public.metrics;
create trigger metrics_updated_at before update on public.metrics
  for each row execute function public.set_updated_at();
drop trigger if exists evaluation_protocols_updated_at on public.evaluation_protocols;
create trigger evaluation_protocols_updated_at before update on public.evaluation_protocols
  for each row execute function public.set_updated_at();
drop trigger if exists benchmarks_updated_at on public.benchmarks;
create trigger benchmarks_updated_at before update on public.benchmarks
  for each row execute function public.set_updated_at();
drop trigger if exists methodology_sections_updated_at on public.methodology_sections;
create trigger methodology_sections_updated_at before update on public.methodology_sections
  for each row execute function public.set_updated_at();
drop trigger if exists model_submissions_updated_at on public.model_submissions;
create trigger model_submissions_updated_at before update on public.model_submissions
  for each row execute function public.set_updated_at();
drop trigger if exists evaluation_jobs_updated_at on public.evaluation_jobs;
create trigger evaluation_jobs_updated_at before update on public.evaluation_jobs
  for each row execute function public.set_updated_at();
drop trigger if exists benchmark_results_updated_at on public.benchmark_results;
create trigger benchmark_results_updated_at before update on public.benchmark_results
  for each row execute function public.set_updated_at();

drop trigger if exists benchmark_publish_guard on public.benchmarks;
create trigger benchmark_publish_guard before insert or update on public.benchmarks
  for each row execute function public.benchmark_publish_guard();
drop trigger if exists benchmark_result_publish_guard on public.benchmark_results;
create trigger benchmark_result_publish_guard before insert or update on public.benchmark_results
  for each row execute function public.result_publish_guard();

create or replace function public.benchmark_dimension_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_benchmark_id uuid;
  v_published boolean;
begin
  v_benchmark_id := case when tg_op = 'DELETE' then old.benchmark_id else new.benchmark_id end;

  select b.status = 'published' into v_published
  from public.benchmarks b where b.id = v_benchmark_id;

  if coalesce(v_published, false) and not exists (
    select 1
    from public.benchmark_dimensions bd
    join public.leaderboard_dimensions ld on ld.id = bd.dimension_id
    where bd.benchmark_id = v_benchmark_id and not ld.is_overall
  ) then
    raise exception 'A published benchmark needs at least one non-overall leaderboard dimension' using errcode = '23514';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists benchmark_dimension_guard on public.benchmark_dimensions;
create trigger benchmark_dimension_guard before insert or update or delete on public.benchmark_dimensions
  for each row execute function public.benchmark_dimension_guard();
drop trigger if exists benchmark_approval_guard on public.benchmark_approvals;
create trigger benchmark_approval_guard before insert or update on public.benchmark_approvals
  for each row execute function public.benchmark_approval_guard();

-- ---------------------------------------------------------------------------
-- Public views
-- ---------------------------------------------------------------------------

create or replace view public.v_public_benchmarks
with (security_invoker = true)
as
select
  b.id, b.slug, b.name, b.acronym, b.benchmark_type, b.evaluation_kind, b.modality,
  b.task, b.description, b.scientific_problem, b.task_definition, b.methodology,
  b.limitations, b.citation, b.version, b.featured, b.display_order, b.published_at,
  b.seo_title, b.seo_description, b.canonical_path, b.requires_experimental_validation,
  d.id as domain_id, d.slug as domain_slug, d.name as domain_name,
  c.id as category_id, c.slug as category_slug, c.name as category_name,
  ds.id as dataset_id, ds.name as dataset_name, ds.version as dataset_version,
  ds.licensing as dataset_license, ds.kind as dataset_kind,
  ds.provenance as dataset_provenance, ds.access_level as dataset_access_level,
  ds.privacy_notes as dataset_privacy_notes, ds.security_notes as dataset_security_notes,
  ds.usage_restrictions as dataset_usage_restrictions, ds.quality_notes as dataset_quality_notes,
  ds.leakage_check_status as dataset_leakage_check_status,
  ds.decontamination_status as dataset_decontamination_status,
  m.id as metric_id, m.name as metric_name, m.version as metric_version,
  m.higher_is_better as metric_higher_is_better,
  p.id as protocol_id, p.name as protocol_name, p.description as protocol_description,
  p.steps as protocol_steps, p.statistical_testing_method as protocol_statistical_testing,
  d.platform_id as platform_id, dp.slug as platform_slug, dp.name as platform_name,
  c.related_engine_id as engine_id, eng.name as engine_name, ep.slug as engine_platform_slug
from public.benchmarks b
join public.benchmark_domains d on d.id = b.domain_id
join public.benchmark_categories c on c.id = b.category_id
join public.datasets ds on ds.id = b.dataset_id
left join public.benchmark_metrics bm on bm.benchmark_id = b.id and bm.is_primary
left join public.metrics m on m.id = bm.metric_id and m.status = 'published'
left join public.evaluation_protocols p on p.id = b.protocol_id and p.status = 'published'
left join public.platforms dp on dp.id = d.platform_id
left join public.platform_components eng on eng.id = c.related_engine_id
left join public.platforms ep on ep.id = eng.parent_platform_id
where b.status = 'published'
  and b.content_status = 'published'
  and b.benchmark_type = 'public'
  and b.archived_at is null
  and not b.is_demo
  and d.status = 'published' and d.is_visible and d.archived_at is null
  and c.status = 'published' and c.archived_at is null
  and ds.status = 'published' and ds.archived_at is null;

create or replace view public.v_public_results
with (security_invoker = true)
as
select
  r.id, r.submission_id, r.benchmark_id, b.slug as benchmark_slug, b.name as benchmark_name,
  b.version as benchmark_version, b.domain_id, d.slug as domain_slug, d.name as domain_name,
  b.category_id, c.slug as category_slug, c.name as category_name,
  ds.name as dataset_name, ds.version as dataset_version,
  m.id as metric_id, m.name as metric_name, m.version as metric_version,
  m.higher_is_better,
  r.score, r.confidence_interval, r.evaluation_code_version,
  r.model_name, r.model_version, r.developer, r.model_type,
  r.metric_version as result_metric_version,
  r.evaluation_environment, r.evaluated_on, r.published_at, r.result_visibility,
  r.corrects_result_id, r.correction_note
from public.benchmark_results r
join public.benchmarks b on b.id = r.benchmark_id
join public.benchmark_domains d on d.id = b.domain_id
join public.benchmark_categories c on c.id = b.category_id
join public.datasets ds on ds.id = b.dataset_id
join public.metrics m on m.id = r.metric_id
where r.status = 'published'
  and r.result_visibility = 'public'
  and r.model_leakage_check = 'passed'
  and not r.is_demo
  and b.status = 'published'
  and b.content_status = 'published'
  and b.benchmark_type = 'public'
  and b.archived_at is null
  and not b.is_demo
  and ds.leakage_check_status = 'passed'
  and ds.decontamination_status = 'passed';

create or replace view public.v_public_leaderboard
with (security_invoker = true)
as
select
  ld.id as dimension_id, ld.slug as dimension_slug, ld.name as dimension_name,
  ld.is_overall, ld.display_order as dimension_order,
  r.*,
  dense_rank() over (
    partition by ld.id, r.benchmark_id, r.metric_id, r.domain_id, r.category_id, r.model_type
    order by
      case when r.higher_is_better then r.score end desc nulls last,
      case when not r.higher_is_better then r.score end asc nulls last,
      r.model_name, r.model_version
  ) as rank
from public.v_public_results r
join public.benchmark_dimensions bd on bd.benchmark_id = r.benchmark_id
join public.leaderboard_dimensions ld on ld.id = bd.dimension_id;

create or replace function public.search_benchmarks(
  p_query text default null,
  p_domain text default null,
  p_category text default null,
  p_modality text default null,
  p_evaluation_kind text default null
)
returns setof public.v_public_benchmarks
language sql
stable
security invoker
set search_path = ''
as $$
  select b.*
  from public.v_public_benchmarks b
  where (coalesce(p_query, '') = '' or b.name ilike '%' || p_query || '%' or coalesce(b.acronym,'') ilike '%' || p_query || '%' or coalesce(b.task,'') ilike '%' || p_query || '%')
    and (coalesce(p_domain, '') = '' or b.domain_slug = p_domain)
    and (coalesce(p_category, '') = '' or b.category_slug = p_category)
    and (coalesce(p_modality, '') = '' or b.modality::text = p_modality)
    and (coalesce(p_evaluation_kind, '') = '' or b.evaluation_kind::text = p_evaluation_kind)
  order by b.domain_name, b.category_name, b.display_order, b.name;
$$;

create or replace function public.refresh_leaderboard_cache()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_notify('benchmark_leaderboard_refresh', now()::text);
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.dataset_kinds enable row level security;
alter table public.benchmark_domains enable row level security;
alter table public.benchmark_categories enable row level security;
alter table public.datasets enable row level security;
alter table public.metrics enable row level security;
alter table public.evaluation_protocols enable row level security;
alter table public.leaderboard_dimensions enable row level security;
alter table public.benchmarks enable row level security;
alter table public.benchmark_metrics enable row level security;
alter table public.benchmark_dimensions enable row level security;
alter table public.benchmark_baselines enable row level security;
alter table public.benchmark_versions enable row level security;
alter table public.benchmark_related enable row level security;
alter table public.methodology_sections enable row level security;
alter table public.model_submissions enable row level security;
alter table public.submission_benchmarks enable row level security;
alter table public.evaluation_jobs enable row level security;
alter table public.benchmark_results enable row level security;
alter table public.benchmark_approvals enable row level security;
alter table public.benchmark_reviewer_scopes enable row level security;
alter table public.benchmark_views enable row level security;

drop policy if exists dataset_kinds_public on public.dataset_kinds;
create policy dataset_kinds_public on public.dataset_kinds for select to anon, authenticated
  using (status = 'published');
drop policy if exists dataset_kinds_admin on public.dataset_kinds;
create policy dataset_kinds_admin on public.dataset_kinds for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin());

drop policy if exists benchmark_domains_public on public.benchmark_domains;
create policy benchmark_domains_public on public.benchmark_domains for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null);
drop policy if exists benchmark_domains_admin on public.benchmark_domains;
create policy benchmark_domains_admin on public.benchmark_domains for select to authenticated using (public.is_admin());
drop policy if exists benchmark_domains_write on public.benchmark_domains;
create policy benchmark_domains_write on public.benchmark_domains for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists benchmark_categories_public on public.benchmark_categories;
create policy benchmark_categories_public on public.benchmark_categories for select to anon, authenticated
  using (status = 'published' and archived_at is null and exists (
    select 1 from public.benchmark_domains d where d.id = domain_id
      and d.status = 'published' and d.is_visible and d.archived_at is null));
drop policy if exists benchmark_categories_admin on public.benchmark_categories;
create policy benchmark_categories_admin on public.benchmark_categories for select to authenticated using (public.is_admin());
drop policy if exists benchmark_categories_write on public.benchmark_categories;
create policy benchmark_categories_write on public.benchmark_categories for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists datasets_public on public.datasets;
create policy datasets_public on public.datasets for select to anon, authenticated
  using (status = 'published' and archived_at is null);
drop policy if exists datasets_admin on public.datasets;
create policy datasets_admin on public.datasets for select to authenticated using (public.is_admin());
drop policy if exists datasets_write on public.datasets;
create policy datasets_write on public.datasets for all to authenticated
  using (public.is_super_admin() or public.has_role('system_admin')) with check (public.is_super_admin() or public.has_role('system_admin'));

drop policy if exists metrics_public on public.metrics;
create policy metrics_public on public.metrics for select to anon, authenticated
  using (status = 'published' and archived_at is null);
drop policy if exists metrics_admin on public.metrics;
create policy metrics_admin on public.metrics for select to authenticated using (public.is_admin());
drop policy if exists metrics_write on public.metrics;
create policy metrics_write on public.metrics for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists protocols_public on public.evaluation_protocols;
create policy protocols_public on public.evaluation_protocols for select to anon, authenticated
  using (status = 'published' and archived_at is null);
drop policy if exists protocols_admin on public.evaluation_protocols;
create policy protocols_admin on public.evaluation_protocols for select to authenticated using (public.is_admin());
drop policy if exists protocols_write on public.evaluation_protocols;
create policy protocols_write on public.evaluation_protocols for all to authenticated
  using (public.is_super_admin() or public.has_role('system_admin')) with check (public.is_super_admin() or public.has_role('system_admin'));

drop policy if exists dimensions_public on public.leaderboard_dimensions;
create policy dimensions_public on public.leaderboard_dimensions for select to anon, authenticated using (true);
drop policy if exists dimensions_admin on public.leaderboard_dimensions;
create policy dimensions_admin on public.leaderboard_dimensions for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists benchmarks_public on public.benchmarks;
create policy benchmarks_public on public.benchmarks for select to anon, authenticated
  using (status = 'published' and content_status = 'published' and benchmark_type = 'public'
    and archived_at is null and not is_demo);
drop policy if exists benchmarks_admin on public.benchmarks;
create policy benchmarks_admin on public.benchmarks for select to authenticated using (public.is_admin());
drop policy if exists benchmarks_content_insert on public.benchmarks;
create policy benchmarks_content_insert on public.benchmarks for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and content_status = 'draft' and status = 'draft'));
drop policy if exists benchmarks_content_update on public.benchmarks;
create policy benchmarks_content_update on public.benchmarks for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and content_status in ('draft','in_review') and status in ('draft','internal_testing')));
drop policy if exists benchmarks_super_delete on public.benchmarks;
create policy benchmarks_super_delete on public.benchmarks for delete to authenticated using (public.is_super_admin());

drop policy if exists benchmark_metrics_public on public.benchmark_metrics;
create policy benchmark_metrics_public on public.benchmark_metrics for select to anon, authenticated
  using (exists (select 1 from public.benchmarks b where b.id = benchmark_id
    and b.status = 'published' and b.content_status = 'published' and b.benchmark_type = 'public'
    and b.archived_at is null and not b.is_demo));
drop policy if exists benchmark_metrics_admin on public.benchmark_metrics;
create policy benchmark_metrics_admin on public.benchmark_metrics for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin());

drop policy if exists benchmark_dimensions_public on public.benchmark_dimensions;
create policy benchmark_dimensions_public on public.benchmark_dimensions for select to anon, authenticated
  using (exists (select 1 from public.benchmarks b where b.id = benchmark_id
    and b.status = 'published' and b.content_status = 'published' and b.benchmark_type = 'public'
    and b.archived_at is null and not b.is_demo));
drop policy if exists benchmark_dimensions_admin on public.benchmark_dimensions;
create policy benchmark_dimensions_admin on public.benchmark_dimensions for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin());

drop policy if exists benchmark_baselines_public on public.benchmark_baselines;
create policy benchmark_baselines_public on public.benchmark_baselines for select to anon, authenticated
  using (exists (select 1 from public.benchmarks b where b.id = benchmark_id
    and b.status = 'published' and b.content_status = 'published' and b.benchmark_type = 'public'
    and b.archived_at is null and not b.is_demo));
drop policy if exists benchmark_baselines_admin on public.benchmark_baselines;
create policy benchmark_baselines_admin on public.benchmark_baselines for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin());

drop policy if exists benchmark_versions_public on public.benchmark_versions;
create policy benchmark_versions_public on public.benchmark_versions for select to anon, authenticated
  using (exists (select 1 from public.benchmarks b where b.id = benchmark_id
    and b.status = 'published' and b.content_status = 'published' and b.benchmark_type = 'public'
    and b.archived_at is null and not b.is_demo));
drop policy if exists benchmark_versions_admin on public.benchmark_versions;
create policy benchmark_versions_admin on public.benchmark_versions for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin());

drop policy if exists benchmark_related_public on public.benchmark_related;
create policy benchmark_related_public on public.benchmark_related for select to anon, authenticated
  using (exists (select 1 from public.benchmarks b where b.id = benchmark_id
    and b.status = 'published' and b.content_status = 'published' and b.benchmark_type = 'public'
    and b.archived_at is null and not b.is_demo));
drop policy if exists benchmark_related_admin on public.benchmark_related;
create policy benchmark_related_admin on public.benchmark_related for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin());

drop policy if exists methodology_public on public.methodology_sections;
create policy methodology_public on public.methodology_sections for select to anon, authenticated
  using (status = 'published' and archived_at is null);
drop policy if exists methodology_admin on public.methodology_sections;
create policy methodology_admin on public.methodology_sections for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin());

drop policy if exists model_submissions_admin on public.model_submissions;
create policy model_submissions_admin on public.model_submissions for select to authenticated using (public.is_admin());
drop policy if exists model_submissions_super_update on public.model_submissions;
create policy model_submissions_super_update on public.model_submissions for update to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists submission_benchmarks_admin on public.submission_benchmarks;
create policy submission_benchmarks_admin on public.submission_benchmarks for select to authenticated using (public.is_admin());

drop policy if exists evaluation_jobs_admin on public.evaluation_jobs;
create policy evaluation_jobs_admin on public.evaluation_jobs for select to authenticated using (public.is_admin());
drop policy if exists evaluation_jobs_insert on public.evaluation_jobs;
create policy evaluation_jobs_insert on public.evaluation_jobs for insert to authenticated
  with check (public.is_super_admin() or public.has_role('system_admin'));
drop policy if exists evaluation_jobs_system on public.evaluation_jobs;
create policy evaluation_jobs_system on public.evaluation_jobs for update to authenticated
  using (public.is_super_admin() or public.has_role('system_admin'))
  with check (public.is_super_admin() or public.has_role('system_admin'));

drop policy if exists benchmark_results_public on public.benchmark_results;
create policy benchmark_results_public on public.benchmark_results for select to anon, authenticated
  using (status = 'published' and result_visibility = 'public' and model_leakage_check = 'passed'
    and exists (select 1 from public.benchmarks b where b.id = benchmark_id
      and b.status = 'published' and b.content_status = 'published' and b.benchmark_type = 'public'
      and b.archived_at is null and not b.is_demo));
drop policy if exists benchmark_results_restricted on public.benchmark_results;
create policy benchmark_results_restricted on public.benchmark_results for select to authenticated
  using (
    (result_visibility in ('internal','confidential') and public.has_bench_scope('confidential_access'))
    or (result_visibility in ('partner','research') and public.is_admin())
  );
drop policy if exists benchmark_results_admin on public.benchmark_results;
create policy benchmark_results_admin on public.benchmark_results for select to authenticated
  using (public.is_admin() and (result_visibility not in ('internal','confidential') or public.has_bench_scope('confidential_access')));
drop policy if exists benchmark_results_content_insert on public.benchmark_results;
create policy benchmark_results_content_insert on public.benchmark_results for insert to authenticated
  with check (
    (result_visibility not in ('internal','confidential') or public.has_bench_scope('confidential_access'))
    and (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'))
  );
drop policy if exists benchmark_results_content_update on public.benchmark_results;
create policy benchmark_results_content_update on public.benchmark_results for update to authenticated
  using (
    (result_visibility not in ('internal','confidential') or public.has_bench_scope('confidential_access'))
    and (public.is_super_admin() or public.has_role('content_admin'))
  )
  with check (
    (result_visibility not in ('internal','confidential') or public.has_bench_scope('confidential_access'))
    and (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))
  );

drop policy if exists benchmark_approvals_admin on public.benchmark_approvals;
create policy benchmark_approvals_admin on public.benchmark_approvals for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists benchmark_approvals_reviewer_read on public.benchmark_approvals;
create policy benchmark_approvals_reviewer_read on public.benchmark_approvals for select to authenticated
  using (reviewer_id = auth.uid());
drop policy if exists benchmark_approvals_reviewer_insert on public.benchmark_approvals;
create policy benchmark_approvals_reviewer_insert on public.benchmark_approvals for insert to authenticated
  with check (
    reviewer_id = auth.uid()
    and (
      (stage = 'super_admin' and public.is_super_admin())
      or (stage <> 'super_admin' and public.has_bench_scope(stage::text))
    )
  );

drop policy if exists scopes_self on public.benchmark_reviewer_scopes;
create policy scopes_self on public.benchmark_reviewer_scopes for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
drop policy if exists scopes_super_write on public.benchmark_reviewer_scopes;
create policy scopes_super_write on public.benchmark_reviewer_scopes for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists benchmark_views_deny on public.benchmark_views;
create policy benchmark_views_deny on public.benchmark_views for all to anon, authenticated
  using (false) with check (false);

-- ---------------------------------------------------------------------------
-- Audit every content, lifecycle, visibility, score and decision change.
do $$
declare t text; tables text[] := array['benchmark_domains', 'benchmark_categories', 'datasets', 'metrics', 'evaluation_protocols', 'benchmarks', 'benchmark_metrics', 'benchmark_dimensions', 'benchmark_baselines', 'benchmark_versions', 'benchmark_related', 'methodology_sections', 'model_submissions', 'submission_benchmarks', 'evaluation_jobs', 'benchmark_results', 'benchmark_approvals', 'benchmark_reviewer_scopes', 'publish_approvals'];
begin
  foreach t in array tables loop
    execute format('drop trigger if exists %I_audit on public.%I', t, t);
    execute format('drop trigger if exists %I_audit on public.%I', t, t);
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_row()', t, t);
  end loop;
end;
$$;


-- Retention: rejected or withdrawn model submissions are purged after 90 days.
create or replace function public.purge_rejected_model_submissions()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.model_submissions
  where status in ('rejected','withdrawn','security_failed')
    and updated_at < now() - interval '90 days';
$$;

revoke all on function public.purge_rejected_model_submissions() from public, anon, authenticated;
grant execute on function public.purge_rejected_model_submissions() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $cron$select cron.schedule('purge-rejected-model-submissions', '30 3 * * *', 'select public.purge_rejected_model_submissions()')$cron$;
  end if;
end;
$$;

-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.dataset_kinds, public.benchmark_domains, public.benchmark_categories,
  public.datasets, public.metrics, public.evaluation_protocols, public.leaderboard_dimensions,
  public.benchmarks, public.benchmark_metrics, public.benchmark_dimensions,
  public.benchmark_baselines, public.benchmark_versions, public.benchmark_related,
  public.methodology_sections, public.model_submissions, public.submission_benchmarks,
  public.evaluation_jobs, public.benchmark_results, public.benchmark_approvals,
  public.benchmark_reviewer_scopes, public.benchmark_views from anon, authenticated;

grant select on public.dataset_kinds, public.benchmark_domains, public.benchmark_categories,
  public.datasets, public.metrics, public.evaluation_protocols, public.leaderboard_dimensions,
  public.benchmarks, public.benchmark_metrics, public.benchmark_dimensions,
  public.benchmark_baselines, public.benchmark_versions, public.benchmark_related,
  public.methodology_sections, public.benchmark_results to anon, authenticated;
grant select on public.model_submissions, public.submission_benchmarks, public.evaluation_jobs,
  public.benchmark_approvals, public.benchmark_reviewer_scopes to authenticated;
grant insert, update on public.benchmarks, public.benchmark_metrics, public.benchmark_dimensions,
  public.benchmark_baselines, public.benchmark_versions, public.benchmark_related,
  public.methodology_sections, public.benchmark_results, public.benchmark_approvals,
  public.benchmark_reviewer_scopes to authenticated;
grant insert on public.benchmark_domains, public.benchmark_categories, public.datasets,
  public.metrics, public.evaluation_protocols, public.leaderboard_dimensions to authenticated;
grant update on public.benchmark_domains, public.benchmark_categories, public.datasets,
  public.metrics, public.evaluation_protocols, public.leaderboard_dimensions to authenticated;
grant update on public.model_submissions, public.evaluation_jobs to authenticated;

grant select on public.v_public_benchmarks, public.v_public_results, public.v_public_leaderboard to anon, authenticated;
grant execute on function public.search_benchmarks(text, text, text, text, text) to anon, authenticated;
grant execute on function public.has_bench_scope(text) to authenticated;
grant execute on function public.refresh_leaderboard_cache() to authenticated, service_role;

grant all on public.dataset_kinds, public.benchmark_domains, public.benchmark_categories,
  public.datasets, public.metrics, public.evaluation_protocols, public.leaderboard_dimensions,
  public.benchmarks, public.benchmark_metrics, public.benchmark_dimensions,
  public.benchmark_baselines, public.benchmark_versions, public.benchmark_related,
  public.methodology_sections, public.model_submissions, public.submission_benchmarks,
  public.evaluation_jobs, public.benchmark_results, public.benchmark_approvals,
  public.benchmark_reviewer_scopes, public.benchmark_views to service_role;

-- ---------------------------------------------------------------------------
-- Structural seed
-- ---------------------------------------------------------------------------

insert into public.dataset_kinds (slug, name, display_order, status) values
  ('public', 'Public', 1, 'published'),
  ('proprietary', 'Proprietary', 2, 'published'),
  ('experimental', 'Experimental', 3, 'published'),
  ('synthetic', 'Synthetic', 4, 'published'),
  ('longitudinal', 'Longitudinal', 5, 'published'),
  ('held-out', 'Held-out', 6, 'published'),
  ('ood', 'Out-of-distribution', 7, 'published')
on conflict (slug) do nothing;

insert into public.benchmark_domains (slug, name, platform_id, display_order, status)
select v.slug, v.name, p.id, v.ord, 'published'
from (values
  ('lifesynthara', 'Life Sciences', 'lifesynthara', 1),
  ('agriintellix', 'Agriculture & Food Systems', 'agriintellix', 2),
  ('cross-domain', 'Cross-Domain Scientific AI', null, 3)
) as v(slug, name, platform_slug, ord)
left join public.platforms p on p.slug = v.platform_slug
on conflict (slug) do nothing;

insert into public.benchmark_categories (domain_id, slug, name, display_order, status)
select d.id, v.slug, v.name, v.ord, 'published'
from (values
  ('lifesynthara', 'disease-biology', 'Disease Biology', 1),
  ('lifesynthara', 'target-identification', 'Target Identification', 2),
  ('lifesynthara', 'target-validation', 'Target Validation', 3),
  ('lifesynthara', 'biomarker-prediction', 'Biomarker Prediction', 4),
  ('lifesynthara', 'multi-omics-analysis', 'Multi-Omics Analysis', 5),
  ('lifesynthara', 'protein-intelligence', 'Protein Intelligence', 6),
  ('lifesynthara', 'molecular-generation', 'Molecular Generation', 7),
  ('lifesynthara', 'molecular-property-prediction', 'Molecular Property Prediction', 8),
  ('lifesynthara', 'molecular-optimization', 'Molecular Optimization', 9),
  ('lifesynthara', 'drug-target-interaction', 'Drug-Target Interaction', 10),
  ('lifesynthara', 'binding-affinity-prediction', 'Binding/Affinity Prediction', 11),
  ('lifesynthara', 'admet-safety', 'ADMET/Safety', 12),
  ('lifesynthara', 'pharmacokinetics', 'Pharmacokinetics', 13),
  ('lifesynthara', 'pharmacology', 'Pharmacology', 14),
  ('lifesynthara', 'clinical-prediction', 'Clinical Prediction', 15),
  ('lifesynthara', 'precision-medicine', 'Precision Medicine', 16),
  ('lifesynthara', 'drug-repurposing', 'Drug Repurposing', 17),
  ('lifesynthara', 'scientific-literature-reasoning', 'Scientific Literature Reasoning', 18),
  ('lifesynthara', 'end-to-end-drug-discovery', 'End-to-End Drug Discovery', 19),
  ('agriintellix', 'plant-biology', 'Plant Biology', 1),
  ('agriintellix', 'crop-intelligence', 'Crop Intelligence', 2),
  ('agriintellix', 'crop-disease-detection', 'Crop Disease Detection', 3),
  ('agriintellix', 'plant-phenotyping', 'Plant Phenotyping', 4),
  ('agriintellix', 'soil-intelligence', 'Soil Intelligence', 5),
  ('agriintellix', 'soil-health-prediction', 'Soil Health Prediction', 6),
  ('agriintellix', 'crop-yield-prediction', 'Crop Yield Prediction', 7),
  ('agriintellix', 'climate-environmental-prediction', 'Climate/Environmental Prediction', 8),
  ('agriintellix', 'agricultural-genomics', 'Agricultural Genomics', 9),
  ('agriintellix', 'plant-breeding-intelligence', 'Plant Breeding Intelligence', 10),
  ('agriintellix', 'trait-prediction', 'Trait Prediction', 11),
  ('agriintellix', 'plant-biotechnology', 'Plant Biotechnology', 12),
  ('agriintellix', 'agricultural-molecular-design', 'Agricultural Molecular Design', 13),
  ('agriintellix', 'agricultural-bioinformatics', 'Agricultural Bioinformatics', 14),
  ('agriintellix', 'pest-pathogen-intelligence', 'Pest/Pathogen Intelligence', 15),
  ('agriintellix', 'food-safety', 'Food Safety', 16),
  ('agriintellix', 'food-quality-prediction', 'Food Quality Prediction', 17),
  ('agriintellix', 'supply-chain-intelligence', 'Supply-Chain Intelligence', 18),
  ('agriintellix', 'end-to-end-agricultural-decision-intelligence', 'End-to-End Agricultural Decision Intelligence', 19),
  ('cross-domain', 'scientific-reasoning', 'Scientific Reasoning', 1),
  ('cross-domain', 'scientific-question-answering', 'Scientific Question Answering', 2),
  ('cross-domain', 'scientific-literature-understanding', 'Scientific Literature Understanding', 3),
  ('cross-domain', 'multimodal-scientific-intelligence', 'Multimodal Scientific Intelligence', 4),
  ('cross-domain', 'scientific-code-generation', 'Scientific Code Generation', 5),
  ('cross-domain', 'scientific-agent-evaluation', 'Scientific Agent Evaluation', 6),
  ('cross-domain', 'tool-use-evaluation', 'Tool-Use Evaluation', 7),
  ('cross-domain', 'planning-reasoning', 'Planning & Reasoning', 8),
  ('cross-domain', 'scientific-workflow-execution', 'Scientific Workflow Execution', 9),
  ('cross-domain', 'data-analysis', 'Data Analysis', 10),
  ('cross-domain', 'hypothesis-generation', 'Hypothesis Generation', 11),
  ('cross-domain', 'experimental-planning', 'Experimental Planning', 12),
  ('cross-domain', 'scientific-decision-making', 'Scientific Decision-Making', 13)
) as v(domain_slug, slug, name, ord)
join public.benchmark_domains d on d.slug = v.domain_slug
on conflict (domain_id, slug) do nothing;

insert into public.metrics (name, metric_type, version, higher_is_better, status)
select v.name, v.metric_type, '1', v.higher, 'published'
from (values
  ('Accuracy', 'classification', true),
  ('Precision', 'classification', true),
  ('Recall', 'classification', true),
  ('F1', 'classification', true),
  ('AUROC', 'ranking', true),
  ('AUPRC', 'ranking', true),
  ('RMSE', 'regression', false),
  ('MAE', 'regression', false),
  ('R2', 'regression', true),
  ('Correlation', 'statistical', true),
  ('Ranking Metrics', 'ranking', true),
  ('Calibration', 'statistical', true),
  ('Robustness', 'reliability', true),
  ('Uncertainty', 'reliability', true),
  ('Generalization', 'reliability', true),
  ('OOD Performance', 'reliability', true),
  ('Safety', 'safety', true),
  ('Task-Specific Metrics', 'task', true),
  ('Validity', 'generative', true),
  ('Novelty', 'generative', true),
  ('Uniqueness', 'generative', true),
  ('Diversity', 'generative', true),
  ('Property Optimization', 'generative', true),
  ('Constraint Satisfaction', 'generative', true),
  ('Scientific Validity', 'scientific', true)
) as v(name, metric_type, higher)
on conflict (name, version) do nothing;

insert into public.leaderboard_dimensions (slug, name, is_overall, display_order) values
  ('overall', 'Overall', true, 1),
  ('biology', 'Biology', false, 2),
  ('chemistry', 'Chemistry', false, 3),
  ('agriculture', 'Agriculture', false, 4),
  ('reasoning', 'Reasoning', false, 5),
  ('multimodal', 'Multimodal', false, 6),
  ('agents', 'Agents', false, 7),
  ('robustness', 'Robustness', false, 8)
on conflict (slug) do nothing;

insert into public.methodology_sections (slug, title, body, display_order, status) values
  ('benchmark-design-principles', 'Benchmark Design Principles', '{}'::jsonb, 1, 'published'),
  ('dataset-construction', 'Dataset Construction', '{}'::jsonb, 2, 'published'),
  ('data-leakage-prevention', 'Data Leakage Prevention', '{}'::jsonb, 3, 'published'),
  ('train-test-separation', 'Train/Test Separation', '{}'::jsonb, 4, 'published'),
  ('ood-evaluation', 'OOD Evaluation', '{}'::jsonb, 5, 'published'),
  ('baseline-selection', 'Baseline Selection', '{}'::jsonb, 6, 'published'),
  ('metrics', 'Metrics', '{}'::jsonb, 7, 'published'),
  ('statistical-testing', 'Statistical Testing', '{}'::jsonb, 8, 'published'),
  ('reproducibility', 'Reproducibility', '{}'::jsonb, 9, 'published'),
  ('model-evaluation-protocol', 'Model Evaluation Protocol', '{}'::jsonb, 10, 'published'),
  ('scientific-validation', 'Scientific Validation', '{}'::jsonb, 11, 'published'),
  ('limitations', 'Limitations', '{}'::jsonb, 12, 'published')
on conflict (slug) do nothing;

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('benchmarks', '/benchmarks', 'Benchmarks', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select p.id, v.type, v.ord, v.data, 'published'
from public.pages p
join (values
  ('hero', 1, jsonb_build_object(
    'eyebrow', 'BENCHMARKS',
    'heading', 'BENCHMARKS — Measuring the intelligence, reliability, and scientific performance of AI systems.',
    'body', 'Scientific AI evaluation infrastructure for models, agents, workflows and scientific systems.',
    'primary_cta_label', 'Explore Benchmarks',
    'primary_cta_href', '/benchmarks/explorer',
    'secondary_cta_label', 'View Leaderboard',
    'secondary_cta_href', '/benchmarks/leaderboard'
  )),
  ('categories', 2, '{"heading":"BENCHMARK CATEGORIES"}'::jsonb),
  ('featured', 3, '{"heading":"FEATURED BENCHMARKS"}'::jsonb),
  ('explorer', 4, '{"heading":"BENCHMARK EXPLORER"}'::jsonb),
  ('leaderboard', 5, '{"heading":"LEADERBOARD"}'::jsonb),
  ('comparison', 6, '{"heading":"MODEL COMPARISON"}'::jsonb),
  ('methodology', 7, '{"heading":"METHODOLOGY"}'::jsonb),
  ('submit', 8, '{"heading":"SUBMIT A MODEL"}'::jsonb),
  ('cta', 9, '{"heading":"EVALUATE WITH INNOVASCI"}'::jsonb)
) as v(type, ord, data) on true
where p.slug = 'benchmarks'
  and not exists (
    select 1 from public.page_sections s
    where s.page_id = p.id and s.type = v.type and s.archived_at is null
  );

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    begin
      perform cron.schedule(
        'refresh_benchmark_leaderboard_cache',
        '*/15 * * * *',
        'select public.refresh_leaderboard_cache()'
      );
    exception when others then
      raise notice 'pg_cron schedule skipped: %', sqlerrm;
    end;
  end if;
end;
$$;
