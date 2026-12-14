-- PAGE 06 — RESEARCH HUB.
-- The hub is an aggregation layer over the RMS. It owns only the laboratory
-- platform link, the hub content row and read models; research records remain
-- in the RMS tables created by 0520_rms_core.sql.

alter table public.laboratories
  add column if not exists platform_id uuid references public.platforms(id) on delete set null;
create index if not exists laboratories_platform_idx on public.laboratories(platform_id);

create table if not exists public.laboratory_platforms (
  id uuid primary key default gen_random_uuid(),
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete cascade,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  unique (laboratory_id, platform_id)
);
create index if not exists lab_platforms_platform_idx on public.laboratory_platforms(platform_id);

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'research_hub_section'
  ) then
    create type public.research_hub_section as enum
      ('hero', 'overview', 'institute', 'impact', 'cta', 'navigation');
  end if;
end;
$$;

create table if not exists public.research_hub_content (
  id uuid primary key default gen_random_uuid(),
  section_key public.research_hub_section not null,
  content jsonb not null default '{}'::jsonb
    check (jsonb_typeof(content) = 'object'),
  featured_institute_id uuid,
  featured_department_ids uuid[] not null default '{}',
  featured_laboratory_ids uuid[] not null default '{}',
  featured_program_ids uuid[] not null default '{}',
  featured_project_ids uuid[] not null default '{}',
  featured_publication_ids uuid[] not null default '{}',
  featured_researcher_ids uuid[] not null default '{}',
  impact_config jsonb not null default '{}'::jsonb
    check (jsonb_typeof(impact_config) = 'object'),
  is_visible boolean not null default true,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create unique index if not exists research_hub_section_uq
  on public.research_hub_content(section_key) where archived_at is null;

create or replace function public.laboratory_platform_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.platform_id is not null and not exists (
    select 1 from public.platforms p where p.id = new.platform_id
  ) then
    raise exception 'A laboratory can only use an existing platform'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.laboratory_platform_column_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;
  if not public.is_super_admin()
     and new.platform_id is distinct from old.platform_id then
    raise exception 'Only a Super Admin may link a laboratory to a platform'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.research_hub_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_role public.app_role := public.current_app_role();
begin
  if public.is_privileged() then
    return new;
  end if;
  if v_role = 'system_admin' then
    raise exception 'System Admin cannot edit research hub content'
      using errcode = '42501';
  end if;
  if v_role = 'content_admin' then
    if new.featured_institute_id is not null
       and (tg_op = 'INSERT' or new.featured_institute_id is distinct from old.featured_institute_id) then
      raise exception 'Only a Super Admin may select the featured institute'
        using errcode = '42501';
    end if;
    if new.status not in ('draft', 'in_review') then
      raise exception 'Content Admin may only keep hub content in draft or in_review'
        using errcode = '42501';
    end if;
  end if;
  if new.status = 'published' and not public.is_super_admin() then
    raise exception 'Only a Super Admin may publish research hub content'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.research_hub_validate_featured()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from unnest(new.featured_department_ids) as requested(id)
    where not exists (
      select 1 from public.departments d
      where d.id = requested.id and d.status = 'published'
        and d.archived_at is null and not d.is_demo
    )
  ) then
    raise exception 'Featured departments must be published RMS records' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(new.featured_laboratory_ids) as requested(id)
    where not exists (
      select 1 from public.laboratories l
      where l.id = requested.id and l.status = 'published'
        and l.archived_at is null and not l.is_demo
    )
  ) then
    raise exception 'Featured laboratories must be published RMS records' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(new.featured_program_ids) as requested(id)
    where not exists (
      select 1 from public.research_programs p
      where p.id = requested.id and p.status = 'published'
        and p.archived_at is null and not p.is_demo
    )
  ) then
    raise exception 'Featured programs must be published RMS records' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(new.featured_project_ids) as requested(id)
    where not exists (
      select 1 from public.research_projects p
      where p.id = requested.id and p.status = 'published'
        and p.archived_at is null and not p.is_demo
    )
  ) then
    raise exception 'Featured projects must be published RMS records' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(new.featured_publication_ids) as requested(id)
    where not exists (
      select 1 from public.publications p
      where p.id = requested.id and p.status = 'published'
        and p.archived_at is null and not p.is_demo
    )
  ) then
    raise exception 'Featured publications must be published RMS records' using errcode = '23514';
  end if;
  if exists (
    select 1 from unnest(new.featured_researcher_ids) as requested(id)
    where not exists (
      select 1 from public.researchers r
      where r.id = requested.id and r.status = 'published'
        and r.archived_at is null and not r.is_demo and r.consent_public
    )
  ) then
    raise exception 'Featured researchers must be published, consented RMS records' using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.research_hub_cleanup_featured()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if tg_op = 'DELETE' then
    v_id := old.id;
  elsif new.status <> 'published' or new.archived_at is not null or new.is_demo then
    v_id := new.id;
  else
    return null;
  end if;

  update public.research_hub_content
  set featured_department_ids = array_remove(featured_department_ids, v_id),
      featured_laboratory_ids = array_remove(featured_laboratory_ids, v_id),
      featured_program_ids = array_remove(featured_program_ids, v_id),
      featured_project_ids = array_remove(featured_project_ids, v_id),
      featured_publication_ids = array_remove(featured_publication_ids, v_id),
      featured_researcher_ids = array_remove(featured_researcher_ids, v_id)
  where featured_department_ids @> array[v_id]
     or featured_laboratory_ids @> array[v_id]
     or featured_program_ids @> array[v_id]
     or featured_project_ids @> array[v_id]
     or featured_publication_ids @> array[v_id]
     or featured_researcher_ids @> array[v_id];

  return null;
end;
$$;

drop trigger if exists laboratories_platform_guard on public.laboratories;
create trigger laboratories_platform_guard
  before insert or update on public.laboratories
  for each row execute function public.laboratory_platform_guard();
drop trigger if exists laboratories_platform_column_guard on public.laboratories;
create trigger laboratories_platform_column_guard
  before update on public.laboratories
  for each row execute function public.laboratory_platform_column_guard();
drop trigger if exists laboratory_platforms_guard on public.laboratory_platforms;
create trigger laboratory_platforms_guard
  before insert or update on public.laboratory_platforms
  for each row execute function public.laboratory_platform_guard();
drop trigger if exists research_hub_guard on public.research_hub_content;
create trigger research_hub_guard
  before insert or update on public.research_hub_content
  for each row execute function public.research_hub_guard();
drop trigger if exists research_hub_validate_featured on public.research_hub_content;
create trigger research_hub_validate_featured
  before insert or update on public.research_hub_content
  for each row execute function public.research_hub_validate_featured();
drop trigger if exists research_hub_updated_at on public.research_hub_content;
create trigger research_hub_updated_at before update on public.research_hub_content
  for each row execute function public.set_updated_at();
drop trigger if exists research_hub_audit on public.research_hub_content;
create trigger research_hub_audit after insert or update or delete on public.research_hub_content
  for each row execute function public.audit_row();
drop trigger if exists research_hub_revision on public.research_hub_content;
create trigger research_hub_revision after insert or update on public.research_hub_content
  for each row execute function public.snapshot_revision();

drop trigger if exists departments_featured_cleanup on public.departments;
create trigger departments_featured_cleanup after update or delete on public.departments
  for each row execute function public.research_hub_cleanup_featured();
drop trigger if exists laboratories_featured_cleanup on public.laboratories;
create trigger laboratories_featured_cleanup after update or delete on public.laboratories
  for each row execute function public.research_hub_cleanup_featured();
drop trigger if exists research_programs_featured_cleanup on public.research_programs;
create trigger research_programs_featured_cleanup after update or delete on public.research_programs
  for each row execute function public.research_hub_cleanup_featured();
drop trigger if exists research_projects_featured_cleanup on public.research_projects;
create trigger research_projects_featured_cleanup after update or delete on public.research_projects
  for each row execute function public.research_hub_cleanup_featured();
drop trigger if exists publications_featured_cleanup on public.publications;
create trigger publications_featured_cleanup after update or delete on public.publications
  for each row execute function public.research_hub_cleanup_featured();
drop trigger if exists researchers_featured_cleanup on public.researchers;
create trigger researchers_featured_cleanup after update or delete on public.researchers
  for each row execute function public.research_hub_cleanup_featured();

-- Read views --------------------------------------------------------------------
create or replace view public.v_research_departments
with (security_invoker = true)
as
select
  d.id, d.slug, d.name, d.acronym, d.overview, d.research_vision,
  d.research_strategy, d.scientific_domains, d.infrastructure,
  d.display_order, d.updated_at,
  (select count(*) from public.research_programs p
    where p.department_id = d.id and p.status = 'published'
      and p.archived_at is null and not p.is_demo)::int as program_count,
  (select count(*) from public.researchers r
    where r.department_id = d.id and r.status = 'published'
      and r.archived_at is null and not r.is_demo and r.consent_public)::int as researcher_count,
  (select count(*) from public.publications pub
    where pub.department_id = d.id and pub.status = 'published'
      and pub.archived_at is null and not pub.is_demo)::int as publication_count,
  (select count(*) from public.laboratories l
    where l.department_id = d.id and l.status = 'published'
      and l.archived_at is null and not l.is_demo)::int as laboratory_count,
  coalesce((
    select array_agg(a.name order by a.display_order, a.name)
    from public.research_areas a
    where a.department_id = d.id and a.status = 'published'
      and a.archived_at is null and not a.is_demo
  ), '{}') as research_areas,
  coalesce((
    select array_agg(l.name order by l.display_order, l.name)
    from public.laboratories l
    where l.department_id = d.id and l.status = 'published'
      and l.archived_at is null and not l.is_demo
  ), '{}') as laboratory_names
from public.departments d
where d.status = 'published' and d.archived_at is null and not d.is_demo;

create or replace view public.v_research_laboratories
with (security_invoker = true)
as
select
  l.id, l.slug, l.name, l.domain_group, l.overview, l.capabilities,
  l.department_id, d.name as department_name, d.slug as department_slug,
  l.display_order, l.updated_at,
  coalesce((
    select jsonb_agg(jsonb_build_object('id', p.id, 'slug', p.slug, 'name', p.name)
      order by links.display_order, p.name)
    from (
      select links.platform_id, min(links.display_order) as display_order
      from (
        select l.platform_id as platform_id, 0 as display_order
        where l.platform_id is not null
        union all
        select lp.platform_id, lp.display_order
        from public.laboratory_platforms lp
        where lp.laboratory_id = l.id and lp.status = 'published'
      ) links
      group by links.platform_id
    ) links
    join public.platforms p on p.id = links.platform_id
    where p.status = 'published' and p.is_visible and p.archived_at is null and not p.is_demo
  ), '[]'::jsonb) as platforms
from public.laboratories l
join public.departments d on d.id = l.department_id
where l.status = 'published' and l.archived_at is null and not l.is_demo
  and d.status = 'published' and d.archived_at is null and not d.is_demo;

create or replace view public.v_research_programs
with (security_invoker = true)
as
select
  p.id, p.slug, p.name, p.summary, p.objectives, p.featured,
  p.department_id, d.name as department_name, d.slug as department_slug,
  p.display_order, p.updated_at,
  (select count(*) from public.research_projects rp
    where rp.program_id = p.id and rp.status = 'published'
      and rp.archived_at is null and not rp.is_demo)::int as project_count
from public.research_programs p
join public.departments d on d.id = p.department_id
where p.status = 'published' and p.archived_at is null and not p.is_demo
  and d.status = 'published' and d.archived_at is null and not d.is_demo;

create or replace view public.v_research_projects
with (security_invoker = true)
as
select
  p.id, p.slug, p.name, p.summary, p.state, p.collaborative, p.translational,
  p.flagship, p.started_on, p.completed_on, p.display_order, p.updated_at,
  p.department_id, d.name as department_name, d.slug as department_slug,
  p.program_id, rp.name as program_name, rp.slug as program_slug,
  p.laboratory_id, l.name as laboratory_name, l.slug as laboratory_slug
from public.research_projects p
join public.departments d on d.id = p.department_id
left join public.research_programs rp on rp.id = p.program_id
left join public.laboratories l on l.id = p.laboratory_id
where p.status = 'published' and p.archived_at is null and not p.is_demo
  and d.status = 'published' and d.archived_at is null and not d.is_demo;

create or replace view public.v_research_researchers
with (security_invoker = true)
as
select
  r.id, r.slug, r.name, r.role_title, r.researcher_kind, r.bio, r.orcid,
  r.external_links, r.display_order, r.updated_at,
  r.department_id, d.name as department_name, d.slug as department_slug,
  r.laboratory_id, l.name as laboratory_name
from public.researchers r
left join public.departments d on d.id = r.department_id
left join public.laboratories l on l.id = r.laboratory_id
where r.status = 'published' and r.archived_at is null and not r.is_demo
  and r.consent_public
  and (r.department_id is null or (d.status = 'published' and d.archived_at is null and not d.is_demo));

create or replace view public.v_research_publications
with (security_invoker = true)
as
select
  p.id, p.slug, p.title, p.abstract, p.publication_type, p.published_year,
  p.doi, p.url, p.published_at, p.display_order, p.updated_at, p.search_vector,
  p.department_id, d.name as department_name, d.slug as department_slug,
  p.laboratory_id, l.name as laboratory_name, l.slug as laboratory_slug,
  p.research_area_id, a.name as research_area_name,
  coalesce((
    select array_agg(r.name order by pa.position)
    from public.publication_authors pa
    join public.researchers r on r.id = pa.researcher_id
    where pa.publication_id = p.id and r.status = 'published'
      and r.archived_at is null and not r.is_demo and r.consent_public
  ), '{}') as authors,
  coalesce((
    select array_agg(r.slug order by pa.position)
    from public.publication_authors pa
    join public.researchers r on r.id = pa.researcher_id
    where pa.publication_id = p.id and r.status = 'published'
      and r.archived_at is null and not r.is_demo and r.consent_public
  ), '{}') as author_slugs
from public.publications p
left join public.departments d on d.id = p.department_id
left join public.laboratories l on l.id = p.laboratory_id
left join public.research_areas a on a.id = p.research_area_id
where p.status = 'published' and p.archived_at is null and not p.is_demo
  and (p.department_id is null or (d.status = 'published' and d.archived_at is null and not d.is_demo));

create or replace view public.v_research_resources
with (security_invoker = true)
as
select
  s.id, s.slug, s.name, s.resource_type, s.access_level, s.description, s.url,
  s.license, s.display_order, s.updated_at,
  s.department_id, d.name as department_name,
  s.program_id, rp.name as program_name,
  s.project_id, rj.name as project_name
from public.scientific_resources s
left join public.departments d on d.id = s.department_id
left join public.research_programs rp on rp.id = s.program_id
left join public.research_projects rj on rj.id = s.project_id
where s.status = 'published' and s.archived_at is null and not s.is_demo;

create or replace view public.v_research_technologies
with (security_invoker = true)
as
select
  t.id, t.slug, t.name, t.technology_type, t.summary, t.url, t.display_order,
  t.updated_at, t.department_id, d.name as department_name,
  t.platform_id, p.name as platform_name, p.slug as platform_slug
from public.research_technologies t
left join public.departments d on d.id = t.department_id
left join public.platforms p on p.id = t.platform_id
where t.status = 'published' and t.archived_at is null and not t.is_demo
  and (t.platform_id is null or (p.status = 'published' and p.is_visible
    and p.archived_at is null and not p.is_demo));

create or replace view public.v_research_ip
with (security_invoker = true)
as
select
  i.id, i.slug, i.title, i.ip_type, i.summary, i.filed_on, i.granted_on,
  i.published_at, i.display_order, i.updated_at, i.department_id, d.name as department_name
from public.patents_ip i
left join public.departments d on d.id = i.department_id
where i.status = 'published' and i.archived_at is null and not i.is_demo;

create or replace view public.v_research_partnerships
with (security_invoker = true)
as
select
  p.id, p.slug, p.name, p.partner_type, p.country, p.summary,
  p.display_order, p.updated_at, p.department_id, d.name as department_name
from public.partnerships p
left join public.departments d on d.id = p.department_id
where p.status = 'published' and p.archived_at is null and not p.is_demo;

-- Impact materialized view -------------------------------------------------------
create materialized view if not exists public.mv_research_impact as
select 'research_projects'::text as metric, count(*)::bigint as value
from public.research_projects where status = 'published' and archived_at is null and not is_demo
union all
select 'publications', count(*)::bigint
from public.publications where status = 'published' and archived_at is null and not is_demo
union all
select 'researchers', count(*)::bigint
from public.researchers where status = 'published' and archived_at is null and not is_demo and consent_public
union all
select 'collaborations', count(*)::bigint
from public.partnerships where status = 'published' and archived_at is null and not is_demo
union all
select 'patents', count(*)::bigint
from public.patents_ip where status = 'published' and archived_at is null and not is_demo
union all
select 'technologies', count(*)::bigint
from public.research_technologies where status = 'published' and archived_at is null and not is_demo
union all
select 'laboratories', count(*)::bigint
from public.laboratories where status = 'published' and archived_at is null and not is_demo
union all
select 'departments', count(*)::bigint
from public.departments where status = 'published' and archived_at is null and not is_demo
union all
select 'programs', count(*)::bigint
from public.research_programs where status = 'published' and archived_at is null and not is_demo;

create unique index if not exists mv_research_impact_metric_uq on public.mv_research_impact(metric);

create or replace function public.refresh_research_impact()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_reviewer() or public.is_privileged()) then
    raise exception 'Only a Super Admin or System Admin may refresh research impact'
      using errcode = '42501';
  end if;
  refresh materialized view public.mv_research_impact;
end;
$$;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    execute 'create extension if not exists pg_cron with schema extensions';
    execute $cron$
      select cron.schedule(
        'refresh_research_impact',
        '*/15 * * * *',
        'select public.refresh_research_impact()'
      )
    $cron$;
  end if;
exception when others then
  raise notice 'pg_cron schedule skipped: %', sqlerrm;
end;
$$;

create or replace function public.search_research_publications(
  p_q text default null,
  p_department text default null,
  p_laboratory text default null,
  p_area text default null,
  p_year int default null,
  p_type text default null,
  p_author text default null
)
returns table (
  id uuid,
  slug text,
  title text,
  abstract text,
  publication_type public.publication_type,
  published_year int,
  doi text,
  url text,
  published_at timestamptz,
  department_name text,
  department_slug text,
  laboratory_name text,
  laboratory_slug text,
  research_area_name text,
  authors text[],
  author_slugs text[]
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id, p.slug, p.title, p.abstract, p.publication_type, p.published_year,
    p.doi, p.url, p.published_at, p.department_name, p.department_slug,
    p.laboratory_name, p.laboratory_slug, p.research_area_name,
    p.authors, p.author_slugs
  from public.v_research_publications p
  where (p_q is null or p_q = '' or p.search_vector @@ websearch_to_tsquery('english', p_q)
      or p.title ilike '%' || p_q || '%' or coalesce(p.abstract, '') ilike '%' || p_q || '%')
    and (p_department is null or p_department = '' or p.department_slug = p_department)
    and (p_laboratory is null or p_laboratory = '' or p.laboratory_slug = p_laboratory)
    and (p_area is null or p_area = '' or p.research_area_name = p_area)
    and (p_year is null or p.published_year = p_year)
    and (p_type is null or p_type = '' or p.publication_type::text = p_type)
    and (p_author is null or p_author = '' or p_author = any(p.author_slugs))
  order by p.published_year desc, p.published_at desc nulls last, p.title;
$$;

-- RLS ----------------------------------------------------------------------------
alter table public.laboratory_platforms enable row level security;
alter table public.research_hub_content enable row level security;

drop policy if exists labplat_public on public.laboratory_platforms;
create policy labplat_public on public.laboratory_platforms
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.laboratories l
      where l.id = laboratory_id and l.status = 'published'
        and l.archived_at is null and not l.is_demo
    )
    and exists (
      select 1 from public.platforms p
      where p.id = platform_id and p.status = 'published'
        and p.is_visible and p.archived_at is null and not p.is_demo
    )
  );
drop policy if exists labplat_admin_read on public.laboratory_platforms;
create policy labplat_admin_read on public.laboratory_platforms
  for select to authenticated using (public.is_admin());
drop policy if exists labplat_super_write on public.laboratory_platforms;
create policy labplat_super_write on public.laboratory_platforms
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists rh_public on public.research_hub_content;
create policy rh_public on public.research_hub_content
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null);
drop policy if exists rh_admin_read on public.research_hub_content;
create policy rh_admin_read on public.research_hub_content
  for select to authenticated using (public.is_admin());
drop policy if exists rh_content_insert on public.research_hub_content;
create policy rh_content_insert on public.research_hub_content
  for insert to authenticated
  with check (
    public.is_super_admin()
    or (public.has_role('content_admin') and status in ('draft', 'in_review'))
  );
drop policy if exists rh_content_update on public.research_hub_content;
create policy rh_content_update on public.research_hub_content
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (
    public.is_super_admin()
    or (public.has_role('content_admin') and status in ('draft', 'in_review'))
  );
drop policy if exists rh_super_all on public.research_hub_content;
create policy rh_super_all on public.research_hub_content
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists seo_meta_research_hub_public_read on public.seo_meta;
create policy seo_meta_research_hub_public_read on public.seo_meta
  for select to anon, authenticated
  using (
    content_type = 'research_hub'
    and exists (
      select 1 from public.research_hub_content h
      where h.id = content_id and h.status = 'published'
        and h.is_visible and h.archived_at is null
    )
  );

-- Grants -------------------------------------------------------------------------
revoke all on public.laboratory_platforms, public.research_hub_content
  from anon, authenticated;
grant select on public.laboratory_platforms, public.research_hub_content,
  public.v_research_departments, public.v_research_laboratories,
  public.v_research_programs, public.v_research_projects,
  public.v_research_researchers, public.v_research_publications,
  public.v_research_resources, public.v_research_technologies,
  public.v_research_ip, public.v_research_partnerships,
  public.mv_research_impact
  to anon, authenticated;
grant insert, update, delete on public.laboratory_platforms,
  public.research_hub_content to authenticated;
grant all on public.laboratory_platforms, public.research_hub_content,
  public.v_research_departments, public.v_research_laboratories,
  public.v_research_programs, public.v_research_projects,
  public.v_research_researchers, public.v_research_publications,
  public.v_research_resources, public.v_research_technologies,
  public.v_research_ip, public.v_research_partnerships,
  public.mv_research_impact
  to service_role;
grant execute on function public.refresh_research_impact() to authenticated, service_role;
grant execute on function public.search_research_publications(text, text, text, text, int, text, text)
  to anon, authenticated, service_role;
