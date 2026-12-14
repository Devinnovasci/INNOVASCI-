-- PAGE 04 — PIPELINES. Canonical owner of the foundation's pipelines table.
-- Platforms remain the single source of platform records; this module only
-- references platform_id and never creates or edits a platform.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'program_status'
  ) then
    create type public.program_status as enum (
      'active', 'paused', 'completed', 'partnered', 'licensed', 'discontinued', 'confidential'
    );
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
      and t.typname = 'partnership_status'
  ) then
    create type public.partnership_status as enum (
      'internal', 'strategic_partnership', 'available_for_partnership',
      'available_for_licensing', 'licensed', 'confidential'
    );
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
      and t.typname = 'milestone_state'
  ) then
    create type public.milestone_state as enum ('completed', 'active', 'upcoming');
  end if;
end;
$$;

create table if not exists public.pipeline_stage_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  platform_id uuid references public.platforms(id) on delete cascade,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.pipeline_stage_template_stages (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.pipeline_stage_templates(id) on delete cascade,
  position int not null,
  key text not null check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text not null,
  filter_group text,
  is_advanced boolean not null default false,
  unique (template_id, position) deferrable initially deferred,
  unique (template_id, key)
);
create index if not exists pipeline_stage_template_stages_idx
  on public.pipeline_stage_template_stages(template_id, position);

alter table public.pipelines drop constraint if exists pipelines_slug_key;
alter table public.pipelines drop constraint if exists pipelines_platform_id_fkey;
alter table public.pipelines alter column platform_id set not null;
alter table public.pipelines
  add constraint pipelines_platform_id_fkey
    foreign key (platform_id) references public.platforms(id) on delete cascade;
alter table public.pipelines
  add column if not exists stage_template_id uuid references public.pipeline_stage_templates(id),
  add column if not exists domain text,
  add column if not exists domain_slug text check (domain_slug is null or domain_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  add column if not exists pipeline_type text,
  add column if not exists end_product_type text,
  add column if not exists description text,
  add column if not exists hero_image_id uuid references public.media_assets(id),
  add column if not exists featured boolean not null default false,
  add column if not exists display_order int not null default 0;
alter table public.pipelines drop constraint if exists pipelines_domain_pair_chk;
alter table public.pipelines drop constraint if exists pipelines_published_template_chk;
alter table public.pipelines
  add constraint pipelines_domain_pair_chk check ((domain is null) = (domain_slug is null)),
  add constraint pipelines_published_template_chk check (status <> 'published' or stage_template_id is not null);
create unique index if not exists pipelines_platform_slug_uq on public.pipelines(platform_id, slug);
create unique index if not exists pipelines_one_domainless_uq
  on public.pipelines(platform_id) where domain_slug is null;

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  pipeline_id uuid not null references public.pipelines(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete cascade,
  name text not null,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  program_type text,
  scientific_domain text[] not null default '{}',
  description text,
  current_stage_key text,
  status public.program_status not null default 'active',
  priority int not null default 0,
  featured boolean not null default false,
  is_visible boolean not null default true,
  is_demo boolean not null default false,
  product_type text,
  domain_metadata jsonb not null default '{}'::jsonb
    check (jsonb_typeof(domain_metadata) = 'object'),
  detail_sections jsonb not null default '[]'::jsonb
    check (jsonb_typeof(detail_sections) = 'array'),
  partnership_status public.partnership_status,
  licensing_status text,
  partnership_confirmed_by uuid references public.profiles(id),
  partnership_confirmed_at timestamptz,
  show_in_public_lists boolean not null default true,
  status_content public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (pipeline_id, slug),
  check (partnership_status is null or (partnership_confirmed_by is not null and partnership_confirmed_at is not null))
);
create index if not exists programs_pipeline_idx on public.programs(pipeline_id, priority desc);
create index if not exists programs_stage_idx on public.programs(pipeline_id, current_stage_key);
create index if not exists programs_platform_idx on public.programs(platform_id);

create table if not exists public.program_milestones (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  stage_key text not null,
  state public.milestone_state not null default 'upcoming',
  event_date date,
  title text,
  description text,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create index if not exists program_milestones_idx on public.program_milestones(program_id, stage_key);

create table if not exists public.program_links (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  link_type text not null check (link_type in ('publication', 'platform_technology', 'related_model', 'partner', 'media')),
  ref_id uuid,
  label text,
  url text check (url is null or url ~ '^https://'),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create index if not exists program_links_idx on public.program_links(program_id, link_type);

-- ---------------------------------------------------------------------------
-- Guards
-- ---------------------------------------------------------------------------

create or replace function public.pipeline_publish_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' then
    if not exists (
      select 1 from public.platforms p
      where p.id = new.platform_id and p.status = 'published' and p.archived_at is null
    ) then
      raise exception 'A pipeline cannot publish without a published platform'
        using errcode = '23514';
    end if;
    if new.stage_template_id is null then
      raise exception 'A pipeline cannot publish without a stage template'
        using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.pipeline_stage_templates t
      where t.id = new.stage_template_id and t.status = 'published'
    ) then
      raise exception 'A pipeline cannot publish with a draft stage template'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.pipeline_template_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.stage_template_id is distinct from old.stage_template_id
     and exists (select 1 from public.programs g where g.pipeline_id = old.id) then
    if new.stage_template_id is null then
      raise exception 'A pipeline with programs needs a stage template'
        using errcode = '23514';
    end if;
    if exists (
      select 1
      from public.programs g
      where g.pipeline_id = old.id
        and g.current_stage_key is not null
        and not exists (
          select 1 from public.pipeline_stage_template_stages s
          where s.template_id = new.stage_template_id and s.key = g.current_stage_key
        )
    ) then
      raise exception 'Every program stage must exist in the new template'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.program_integrity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_platform_id uuid;
  v_template_id uuid;
  v_domain_slug text;
begin
  select p.platform_id, p.stage_template_id
    into v_platform_id, v_template_id
  from public.pipelines p
  where p.id = new.pipeline_id;

  if v_platform_id is null then
    raise exception 'A program needs a pipeline' using errcode = '23514';
  end if;

  new.platform_id := v_platform_id;

  if new.current_stage_key is not null then
    if v_template_id is null or not exists (
      select 1 from public.pipeline_stage_template_stages s
      where s.template_id = v_template_id and s.key = new.current_stage_key
    ) then
      raise exception 'Program stage % is not in the pipeline template', new.current_stage_key
        using errcode = '23514';
    end if;
  end if;

  select p.domain_slug into v_domain_slug
  from public.pipelines p
  where p.platform_id = v_platform_id and p.domain_slug = new.slug
  limit 1;

  if v_domain_slug is not null then
    raise exception 'Program slug % is reserved by a domain pipeline', new.slug
      using errcode = '23514';
  end if;

  if new.status_content = 'published' and not exists (
    select 1 from public.pipelines p
    where p.id = new.pipeline_id and p.status = 'published' and p.archived_at is null
  ) then
    raise exception 'A program cannot publish under an unpublished pipeline'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create or replace function public.program_milestone_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_template_id uuid;
begin
  select p.stage_template_id into v_template_id
  from public.programs g
  join public.pipelines p on p.id = g.pipeline_id
  where g.id = new.program_id;

  if v_template_id is null or not exists (
    select 1 from public.pipeline_stage_template_stages s
    where s.template_id = v_template_id and s.key = new.stage_key
  ) then
    raise exception 'Milestone stage % is not in the program template', new.stage_key
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.partnership_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role public.app_role := public.current_app_role();
begin
  if public.is_privileged() then
    if new.partnership_status is not null then
      new.partnership_confirmed_by := coalesce(new.partnership_confirmed_by, auth.uid());
      new.partnership_confirmed_at := coalesce(new.partnership_confirmed_at, now());
    else
      new.partnership_confirmed_by := null;
      new.partnership_confirmed_at := null;
    end if;
    return new;
  end if;

  if v_role = 'system_admin' then
    raise exception 'System Admin cannot edit program content'
      using errcode = '42501';
  end if;

  if v_role = 'content_admin' then
    if tg_op = 'INSERT' and (
      new.partnership_status is not null
      or new.licensing_status is not null
      or new.status_content <> 'draft'
    ) then
      raise exception 'Content Admin may only create a draft program without governance fields'
        using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and (
      new.partnership_status is distinct from old.partnership_status
      or new.licensing_status is distinct from old.licensing_status
      or new.status_content in ('approved', 'published', 'archived')
    ) then
      raise exception 'Content Admin cannot change licensing, partnership or publish state'
        using errcode = '42501';
    end if;
    if new.status_content not in ('draft', 'in_review') then
      raise exception 'Content Admin may only keep a program in draft or in_review'
        using errcode = '42501';
    end if;
  end if;

  if (
      (tg_op = 'UPDATE' and (
        new.partnership_status is distinct from old.partnership_status
        or new.licensing_status is distinct from old.licensing_status
      ))
      or (tg_op = 'INSERT' and (new.partnership_status is not null or new.licensing_status is not null))
      or new.status_content in ('approved', 'published', 'archived')
     ) and not public.is_super_admin() then
    raise exception 'Only a Super Admin may change licensing, partnership or publish state'
      using errcode = '42501';
  end if;

  if new.partnership_status is not null then
    new.partnership_confirmed_by := coalesce(new.partnership_confirmed_by, auth.uid());
    new.partnership_confirmed_at := coalesce(new.partnership_confirmed_at, now());
  else
    new.partnership_confirmed_by := null;
    new.partnership_confirmed_at := null;
  end if;

  if new.status_content = 'published'
     and not public.has_approved_signoff('programs', new.id, 'system_admin') then
    raise exception 'A program needs a System Admin sign-off before publishing'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists pipeline_stage_templates_updated_at on public.pipeline_stage_templates;
create trigger pipeline_stage_templates_updated_at before update on public.pipeline_stage_templates
  for each row execute function public.set_updated_at();
drop trigger if exists programs_updated_at on public.programs;
create trigger programs_updated_at before update on public.programs
  for each row execute function public.set_updated_at();
drop trigger if exists program_milestones_updated_at on public.program_milestones;
create trigger program_milestones_updated_at before update on public.program_milestones
  for each row execute function public.set_updated_at();
drop trigger if exists program_links_updated_at on public.program_links;
create trigger program_links_updated_at before update on public.program_links
  for each row execute function public.set_updated_at();

drop trigger if exists pipelines_publish_guard on public.pipelines;
create trigger pipelines_publish_guard before insert or update on public.pipelines
  for each row execute function public.pipeline_publish_guard();
drop trigger if exists pipelines_publish_transition on public.pipelines;
create trigger pipelines_publish_transition before insert or update on public.pipelines
  for each row execute function public.guard_publish_transition();
drop trigger if exists pipelines_template_guard on public.pipelines;
create trigger pipelines_template_guard before update on public.pipelines
  for each row execute function public.pipeline_template_guard();
drop trigger if exists programs_integrity on public.programs;
create trigger programs_integrity before insert or update on public.programs
  for each row execute function public.program_integrity();
drop trigger if exists programs_partnership_guard on public.programs;
create trigger programs_partnership_guard before insert or update on public.programs
  for each row execute function public.partnership_guard();
drop trigger if exists program_milestones_guard on public.program_milestones;
create trigger program_milestones_guard before insert or update on public.program_milestones
  for each row execute function public.program_milestone_guard();

drop trigger if exists pipeline_stage_templates_audit on public.pipeline_stage_templates;
create trigger pipeline_stage_templates_audit after insert or update or delete on public.pipeline_stage_templates
  for each row execute function public.audit_row();
drop trigger if exists pipeline_stage_template_stages_audit on public.pipeline_stage_template_stages;
create trigger pipeline_stage_template_stages_audit after insert or update or delete on public.pipeline_stage_template_stages
  for each row execute function public.audit_row();
drop trigger if exists programs_audit on public.programs;
create trigger programs_audit after insert or update or delete on public.programs
  for each row execute function public.audit_row();
drop trigger if exists program_milestones_audit on public.program_milestones;
create trigger program_milestones_audit after insert or update or delete on public.program_milestones
  for each row execute function public.audit_row();
drop trigger if exists program_links_audit on public.program_links;
create trigger program_links_audit after insert or update or delete on public.program_links
  for each row execute function public.audit_row();
drop trigger if exists pipelines_revision on public.pipelines;
create trigger pipelines_revision after insert or update on public.pipelines
  for each row execute function public.snapshot_revision();
drop trigger if exists pipeline_stage_templates_revision on public.pipeline_stage_templates;
create trigger pipeline_stage_templates_revision after insert or update on public.pipeline_stage_templates
  for each row execute function public.snapshot_revision();
drop trigger if exists programs_revision on public.programs;
create trigger programs_revision after insert or update on public.programs
  for each row execute function public.snapshot_revision();

-- ---------------------------------------------------------------------------
-- Public views
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'v_public_pipelines'
      and c.relkind = 'v'
  ) then
    create or replace view public.v_public_pipelines
    with (security_invoker = true)
    as
    select
      p.id,
      p.platform_id,
      pl.name as platform_name,
      pl.slug as platform_slug,
      p.name,
      p.slug,
      p.domain,
      p.domain_slug,
      p.pipeline_type,
      p.end_product_type,
      p.description,
      p.hero_image_id,
      p.featured,
      p.display_order,
      p.stage_template_id,
      p.updated_at
    from public.pipelines p
    join public.platforms pl on pl.id = p.platform_id
    where p.status = 'published'
      and p.is_visible
      and p.archived_at is null
      and not p.is_demo
      and pl.status = 'published'
      and pl.is_visible
      and pl.archived_at is null
      and not pl.is_demo;
  end if;
end;
$$;

create or replace view public.v_public_programs
with (security_invoker = true)
as
select
  g.id,
  g.pipeline_id,
  g.platform_id,
  pl.name as platform_name,
  pl.slug as platform_slug,
  p.name as pipeline_name,
  p.slug as pipeline_slug,
  p.domain,
  p.domain_slug,
  g.name,
  g.slug,
  g.program_type,
  g.scientific_domain,
  g.description,
  g.current_stage_key,
  s.label as current_stage_label,
  s.position as current_stage_position,
  s.filter_group as stage_filter_group,
  s.is_advanced as stage_is_advanced,
  g.status,
  g.priority,
  g.featured,
  g.product_type,
  g.domain_metadata,
  g.detail_sections,
  case
    when g.partnership_status is not null
      and g.partnership_confirmed_by is not null
      and g.partnership_confirmed_at is not null
    then g.partnership_status
  end as partnership_status,
  case
    when g.licensing_status is not null
      and g.partnership_confirmed_by is not null
      and g.partnership_confirmed_at is not null
    then g.licensing_status
  end as licensing_status,
  g.updated_at
from public.programs g
join public.pipelines p on p.id = g.pipeline_id
join public.platforms pl on pl.id = g.platform_id
left join public.pipeline_stage_template_stages s
  on s.template_id = p.stage_template_id and s.key = g.current_stage_key
where g.status_content = 'published'
  and g.is_visible
  and g.archived_at is null
  and not g.is_demo
  and g.show_in_public_lists
  and g.status <> 'confidential'
  and p.status = 'published'
  and p.is_visible
  and p.archived_at is null
  and not p.is_demo
  and pl.status = 'published'
  and pl.is_visible
  and pl.archived_at is null
  and not pl.is_demo;

do $guard$
begin
  if not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'public_pipeline_summary'
  ) then
    create or replace function public.public_pipeline_summary()
    returns table (
      pipeline_id uuid,
      platform_id uuid,
      platform_name text,
      platform_slug text,
      pipeline_name text,
      pipeline_slug text,
      domain text,
      domain_slug text,
      end_product_type text,
      program_count int,
      active_count int,
      advanced_count int,
      progress_position int,
      display_order int,
      updated_at timestamptz
    )
    language sql
    stable
    security invoker
    set search_path = ''
    as $$
      select
        p.id,
        p.platform_id,
        p.platform_name,
        p.platform_slug,
        p.name,
        p.slug,
        p.domain,
        p.domain_slug,
        p.end_product_type,
        count(g.id)::int,
        count(g.id) filter (where g.status = 'active')::int,
        count(g.id) filter (where g.stage_is_advanced)::int,
        coalesce(max(g.current_stage_position), 0)::int,
        p.display_order,
        p.updated_at
      from public.v_public_pipelines p
      left join public.v_public_programs g on g.pipeline_id = p.id
      group by p.id, p.platform_id, p.platform_name, p.platform_slug, p.name, p.slug,
        p.domain, p.domain_slug, p.end_product_type, p.display_order, p.updated_at
      order by p.platform_slug, p.display_order, p.name;
    $$;
  end if;
end;
$guard$;

drop function if exists public.search_programs(text, text, text, text, public.program_status);
create or replace function public.search_programs(
  p_q text default null,
  p_platform text default null,
  p_domain text default null,
  p_stage text default null,
  p_status public.program_status default null
)
returns table (
  id uuid,
  pipeline_id uuid,
  slug text,
  name text,
  description text,
  platform_slug text,
  platform_name text,
  pipeline_slug text,
  pipeline_name text,
  domain text,
  domain_slug text,
  program_type text,
  product_type text,
  current_stage_key text,
  current_stage_label text,
  current_stage_position int,
  stage_filter_group text,
  status public.program_status,
  featured boolean,
  partnership_status public.partnership_status,
  scientific_domain text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    g.id, g.pipeline_id, g.slug, g.name, g.description, g.platform_slug, g.platform_name,
    g.pipeline_slug, g.pipeline_name, g.domain, g.domain_slug, g.program_type,
    g.product_type, g.current_stage_key, g.current_stage_label,
    g.current_stage_position, g.stage_filter_group, g.status, g.featured,
    g.partnership_status, g.scientific_domain
  from public.v_public_programs g
  where (p_platform is null or p_platform = '' or g.platform_slug = p_platform)
    and (p_domain is null or p_domain = '' or g.domain_slug = p_domain)
    and (p_stage is null or p_stage = '' or g.stage_filter_group = p_stage)
    and (p_status is null or g.status = p_status)
    and (
      p_q is null or btrim(p_q) = ''
      or g.name ilike '%' || p_q || '%'
      or coalesce(g.description, '') ilike '%' || p_q || '%'
      or array_to_string(g.scientific_domain, ' ') ilike '%' || p_q || '%'
    )
  order by g.featured desc, g.priority desc, g.name;
$$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.pipeline_stage_templates enable row level security;
alter table public.pipeline_stage_template_stages enable row level security;
alter table public.programs enable row level security;
alter table public.program_milestones enable row level security;
alter table public.program_links enable row level security;

drop policy if exists pipelines_public_read on public.pipelines;
drop policy if exists pipelines_admin_read on public.pipelines;
drop policy if exists pipelines_insert on public.pipelines;
drop policy if exists pipelines_update on public.pipelines;

drop policy if exists pipelines_public on public.pipelines;
create policy pipelines_public on public.pipelines
  for select to anon, authenticated
  using (
    status = 'published' and is_visible and archived_at is null and not is_demo
    and exists (
      select 1 from public.platforms p
      where p.id = platform_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
    )
  );
drop policy if exists pipelines_admin_read on public.pipelines;
create policy pipelines_admin_read on public.pipelines
  for select to authenticated using (public.is_admin());
drop policy if exists pipelines_super_write on public.pipelines;
create policy pipelines_super_write on public.pipelines
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists templates_public on public.pipeline_stage_templates;
create policy templates_public on public.pipeline_stage_templates
  for select to anon, authenticated using (status = 'published');
drop policy if exists templates_admin_read on public.pipeline_stage_templates;
create policy templates_admin_read on public.pipeline_stage_templates
  for select to authenticated using (public.is_admin());
drop policy if exists templates_super_write on public.pipeline_stage_templates;
create policy templates_super_write on public.pipeline_stage_templates
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists stages_public on public.pipeline_stage_template_stages;
create policy stages_public on public.pipeline_stage_template_stages
  for select to anon, authenticated
  using (exists (
    select 1 from public.pipeline_stage_templates t
    where t.id = template_id and t.status = 'published'
  ));
drop policy if exists stages_admin_read on public.pipeline_stage_template_stages;
create policy stages_admin_read on public.pipeline_stage_template_stages
  for select to authenticated using (public.is_admin());
drop policy if exists stages_super_write on public.pipeline_stage_template_stages;
create policy stages_super_write on public.pipeline_stage_template_stages
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists programs_public on public.programs;
create policy programs_public on public.programs
  for select to anon, authenticated
  using (
    status_content = 'published' and is_visible and archived_at is null and not is_demo
    and show_in_public_lists and status <> 'confidential'
    and exists (
      select 1 from public.pipelines p
      join public.platforms pl on pl.id = p.platform_id
      where p.id = pipeline_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
        and pl.status = 'published' and pl.is_visible and pl.archived_at is null and not pl.is_demo
    )
  );
drop policy if exists programs_admin_read on public.programs;
create policy programs_admin_read on public.programs
  for select to authenticated using (public.is_admin());
drop policy if exists programs_content_insert on public.programs;
create policy programs_content_insert on public.programs
  for insert to authenticated
  with check (
    public.is_super_admin()
    or (public.has_role('content_admin') and status_content = 'draft')
  );
drop policy if exists programs_content_update on public.programs;
create policy programs_content_update on public.programs
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (
    public.is_super_admin()
    or (public.has_role('content_admin') and status_content in ('draft', 'in_review'))
  );
drop policy if exists programs_super_write on public.programs;
create policy programs_super_write on public.programs
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists milestones_public on public.program_milestones;
create policy milestones_public on public.program_milestones
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.programs g
      where g.id = program_id and g.status_content = 'published'
    )
  );
drop policy if exists milestones_admin_read on public.program_milestones;
create policy milestones_admin_read on public.program_milestones
  for select to authenticated using (public.is_admin());
drop policy if exists milestones_super_write on public.program_milestones;
create policy milestones_super_write on public.program_milestones
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists program_links_public on public.program_links;
create policy program_links_public on public.program_links
  for select to anon, authenticated
  using (exists (
    select 1 from public.programs g
    where g.id = program_id and g.status_content = 'published'
  ));
drop policy if exists program_links_admin_read on public.program_links;
create policy program_links_admin_read on public.program_links
  for select to authenticated using (public.is_admin());
drop policy if exists program_links_super_write on public.program_links;
create policy program_links_super_write on public.program_links
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- SEO rows for pipelines/programs are public only when the owning record is public.
drop policy if exists seo_meta_pipelines_public_read on public.seo_meta;
create policy seo_meta_pipelines_public_read on public.seo_meta
  for select to anon, authenticated
  using (
    content_type = 'pipelines'
    and exists (select 1 from public.v_public_pipelines p where p.id = content_id)
  );
drop policy if exists seo_meta_programs_public_read on public.seo_meta;
create policy seo_meta_programs_public_read on public.seo_meta
  for select to anon, authenticated
  using (
    content_type = 'programs'
    and exists (select 1 from public.v_public_programs g where g.id = content_id)
  );

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.pipeline_stage_templates, public.pipeline_stage_template_stages,
  public.programs, public.program_milestones, public.program_links
  from anon, authenticated;

grant select on public.pipeline_stage_templates, public.pipeline_stage_template_stages,
  public.programs, public.program_milestones, public.program_links,
  public.v_public_pipelines, public.v_public_programs
  to anon, authenticated;

grant select, insert, update on public.pipelines to authenticated;
grant select, insert, update, delete on public.pipeline_stage_templates,
  public.pipeline_stage_template_stages, public.programs,
  public.program_milestones, public.program_links to authenticated;
grant select on public.pipelines, public.v_public_pipelines, public.v_public_programs to anon;

grant execute on function public.public_pipeline_summary() to anon, authenticated;
grant execute on function public.search_programs(text, text, text, text, public.program_status)
  to anon, authenticated;

grant select on public.pipeline_stage_templates, public.pipeline_stage_template_stages,
  public.programs, public.program_milestones, public.program_links,
  public.v_public_pipelines, public.v_public_programs to service_role;
grant all on public.pipelines, public.pipeline_stage_templates,
  public.pipeline_stage_template_stages, public.programs,
  public.program_milestones, public.program_links to service_role;
