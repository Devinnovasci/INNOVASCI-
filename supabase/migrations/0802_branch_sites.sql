-- BRANCH_01..04: internal branch sub-sites.
-- Pages and copy live in the shared pages/page_sections CMS. Structured records
-- live in the branch-owned tables below. Seed rows are structure-only and draft.

create table if not exists public.branch_nav_items (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  route text not null check (route ~ '^/[a-z0-9/-]*[a-z0-9]$'),
  label text not null,
  group_label text,
  display_order int not null default 0,
  is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (branch_id, route)
);
create index if not exists branch_nav_items_order_idx on public.branch_nav_items(branch_id, display_order);

-- Pharmaceuticals ---------------------------------------------------------------
create table if not exists public.pharma_departments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  is_independent_function boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (not is_independent_function or slug = 'quality')
);

create table if not exists public.pharma_topics (
  id uuid primary key default gen_random_uuid(),
  section_key text not null,
  label text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (label !~* '(dry lab|wet lab|laborator|^labs?$)')
);

create table if not exists public.pharma_overview_stages (
  id uuid primary key default gen_random_uuid(),
  position int not null unique check (position between 1 and 20),
  label text not null,
  description text,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz
);

create table if not exists public.pharma_lifecycle_stages (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  description text,
  position int not null,
  lane text not null default 'main' check (lane in ('institute','bridge','main','post_market','loop')),
  overview_stage_id uuid references public.pharma_overview_stages(id) on delete set null,
  maps_to_stage text,
  loops_to_rd boolean not null default false,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz
);

create table if not exists public.pharma_development_handoffs (
  id uuid primary key default gen_random_uuid(),
  source_project_id uuid not null references public.research_projects(id),
  handoff_route text not null check (handoff_route in ('internal','license','co_develop')),
  package_summary text,
  status public.content_status not null default 'draft',
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (status not in ('approved','published') or (approved_by is not null and approved_at is not null))
);

create table if not exists public.pharma_assets (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  program_name text,
  therapeutic_area text,
  modality text,
  target text,
  indication text,
  provenance text not null default 'institute_handoff'
    check (provenance in ('institute_handoff','external_license_in','external_acquisition','external_co_development')),
  handoff_id uuid unique references public.pharma_development_handoffs(id) on delete set null,
  confirmed_stage text check (confirmed_stage in ('discovery','candidate','preclinical','phase_1','phase_2','phase_3','regulatory','approved')),
  stage_confirmed_at timestamptz,
  featured boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check ((provenance = 'institute_handoff') = (handoff_id is not null)),
  check (status <> 'published' or (confirmed_stage is not null and stage_confirmed_at is not null))
);

create table if not exists public.pharma_products (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null unique references public.pharma_assets(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  indication text,
  development_history text,
  commercial_confirmed_at timestamptz,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (status <> 'published' or commercial_confirmed_at is not null)
);

create table if not exists public.pharma_partnerships (
  id uuid primary key default gen_random_uuid(),
  partner_name text not null,
  partnership_type text not null check (partnership_type in ('license_in','license_out','co_development','acquisition','strategic','academic')),
  public_consent boolean not null default false,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.pharma_regulatory_milestones (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.pharma_assets(id) on delete cascade,
  milestone_type text not null,
  authority text not null,
  milestone_status text not null check (milestone_status in ('planned','submitted','under_review','completed','withdrawn')),
  milestone_date date,
  is_approval boolean not null default false,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

-- Smart Agriculture & Food Safety ------------------------------------------------
create table if not exists public.safs_portfolio_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.safs_lifecycle_stages (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  label text not null,
  description text,
  position int not null,
  lane text not null default 'main',
  loops_to_rd boolean not null default false,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz
);

create table if not exists public.safs_development_handoffs (
  id uuid primary key default gen_random_uuid(),
  source_project_id uuid not null references public.research_projects(id),
  handoff_route text not null check (handoff_route in ('internal','co_development','licensing','technology_transfer')),
  receiving_entity text,
  summary text,
  status public.content_status not null default 'draft',
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (handoff_route <> 'technology_transfer' or receiving_entity is not null),
  check (status not in ('approved','published') or (approved_by is not null and approved_at is not null))
);

create table if not exists public.safs_products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.safs_portfolio_categories(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  confirmed_stage text,
  stage_confirmed_at timestamptz,
  commercial_confirmed_at timestamptz,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (status <> 'published' or (confirmed_stage is not null and stage_confirmed_at is not null))
);

create table if not exists public.safs_topics (
  id uuid primary key default gen_random_uuid(),
  section_key text not null,
  label text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (label !~* '(dry lab|wet lab|laborator|^labs?$)')
);

-- AI & Scientific Technologies ---------------------------------------------------
create table if not exists public.iaist_org_units (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.iaist_product_lines (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  origin_label text,
  is_baseline boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.iaist_product_types (
  id uuid primary key default gen_random_uuid(),
  line_id uuid not null references public.iaist_product_lines(id) on delete cascade,
  slug text not null,
  name text not null,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  unique (line_id, slug)
);

create table if not exists public.iaist_lifecycle_stages (
  id uuid primary key default gen_random_uuid(),
  line_id uuid references public.iaist_product_lines(id) on delete cascade,
  key text not null,
  label text not null,
  position int not null,
  loops_to_rd boolean not null default false,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  unique (line_id, key)
);

create table if not exists public.iaist_technology_handoffs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  state text not null default 'proposed' check (state in ('proposed','in_review','accepted','returned_to_rd')),
  source_project_id uuid references public.research_projects(id),
  source_pipeline_id uuid references public.pipelines(id),
  summary text,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (state <> 'accepted' or source_project_id is not null or source_pipeline_id is not null)
);

create table if not exists public.iaist_products (
  id uuid primary key default gen_random_uuid(),
  line_id uuid not null references public.iaist_product_lines(id) on delete cascade,
  origin_handoff_id uuid references public.iaist_technology_handoffs(id) on delete set null,
  slug text not null,
  name text not null,
  summary text,
  confirmed_stage text,
  stage_confirmed_at timestamptz,
  availability text,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (line_id, slug),
  check (status <> 'published' or (origin_handoff_id is not null and confirmed_stage is not null and stage_confirmed_at is not null))
);

create table if not exists public.iaist_retired_paths (
  path text primary key check (path ~ '^/technology/ai-scientific-technologies(/[a-z0-9-]+)+$'),
  http_status int not null default 404 check (http_status in (404,410)),
  note text
);

create table if not exists public.iaist_topics (
  id uuid primary key default gen_random_uuid(),
  section_key text not null,
  label text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

-- Public read views --------------------------------------------------------------
create or replace view public.v_public_branch_nav
with (security_invoker = true, security_barrier = true)
as
select n.id, n.branch_id, b.slug as branch_slug, n.route, n.label, n.group_label,
  n.display_order, n.updated_at
from public.branch_nav_items n
join public.branches b on b.id = n.branch_id
join public.branch_categories c on c.id = b.category_id
where n.status = 'published' and n.is_visible
  and b.status = 'published' and b.is_visible and b.archived_at is null and not b.is_demo
  and c.status = 'published' and c.is_visible and c.archived_at is null;

create or replace view public.v_public_pharma_departments
with (security_invoker = true, security_barrier = true)
as
select id, slug, name, description, is_independent_function, display_order
from public.pharma_departments
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_pharma_topics
with (security_invoker = true, security_barrier = true)
as
select id, section_key, label, description, display_order
from public.pharma_topics
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_pharma_assets
with (security_invoker = true, security_barrier = true)
as
select a.id, a.slug, a.name, a.program_name, a.therapeutic_area, a.modality, a.target,
  a.indication, a.provenance, a.confirmed_stage, a.featured, a.display_order, a.updated_at
from public.pharma_assets a
where a.status = 'published' and a.archived_at is null and not a.is_demo
  and a.confirmed_stage is not null and a.stage_confirmed_at is not null;

create or replace view public.v_public_pharma_products
with (security_invoker = true, security_barrier = true)
as
select p.id, p.slug, p.name, p.indication, p.development_history, p.commercial_confirmed_at,
  p.updated_at, a.slug as asset_slug, a.confirmed_stage
from public.pharma_products p
join public.pharma_assets a on a.id = p.asset_id
where p.status = 'published' and p.archived_at is null and not p.is_demo
  and p.commercial_confirmed_at is not null
  and a.status = 'published' and a.archived_at is null and not a.is_demo;

create or replace view public.v_public_pharma_lifecycle
with (security_invoker = true, security_barrier = true)
as
select s.id, s.key, s.label, s.description, s.position, s.lane, s.loops_to_rd,
  s.maps_to_stage,
  (select count(*) from public.pharma_assets a
    where a.status = 'published' and a.archived_at is null and not a.is_demo
      and a.confirmed_stage = s.maps_to_stage)::int as asset_count
from public.pharma_lifecycle_stages s
where s.status = 'published' and s.archived_at is null and not s.is_demo;

create or replace view public.v_public_safs_topics
with (security_invoker = true, security_barrier = true)
as
select id, section_key, label, description, display_order
from public.safs_topics
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_safs_categories
with (security_invoker = true, security_barrier = true)
as
select id, slug, name, description, display_order
from public.safs_portfolio_categories
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_safs_products
with (security_invoker = true, security_barrier = true)
as
select p.id, p.slug, p.name, p.description, p.confirmed_stage, p.commercial_confirmed_at,
  p.updated_at, c.slug as category_slug, c.name as category_name
from public.safs_products p
left join public.safs_portfolio_categories c on c.id = p.category_id
where p.status = 'published' and p.archived_at is null and not p.is_demo
  and p.confirmed_stage is not null and p.stage_confirmed_at is not null
  and (p.category_id is null or (c.status = 'published' and c.archived_at is null and not c.is_demo));

create or replace view public.v_public_safs_lifecycle
with (security_invoker = true, security_barrier = true)
as
select id, key, label, description, position, lane, loops_to_rd
from public.safs_lifecycle_stages
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_iaist_org_units
with (security_invoker = true, security_barrier = true)
as
select id, slug, name, description, display_order
from public.iaist_org_units
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_iaist_topics
with (security_invoker = true, security_barrier = true)
as
select id, section_key, label, description, display_order
from public.iaist_topics
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_iaist_lines
with (security_invoker = true, security_barrier = true)
as
select id, slug, name, description, origin_label, is_baseline, display_order
from public.iaist_product_lines
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_iaist_products
with (security_invoker = true, security_barrier = true)
as
select p.id, p.slug, p.name, p.summary, p.confirmed_stage, p.availability, p.updated_at,
  l.slug as line_slug, l.name as line_name, h.slug as handoff_slug, h.title as handoff_title
from public.iaist_products p
join public.iaist_product_lines l on l.id = p.line_id
left join public.iaist_technology_handoffs h on h.id = p.origin_handoff_id
where p.status = 'published' and p.archived_at is null and not p.is_demo
  and p.confirmed_stage is not null and p.stage_confirmed_at is not null
  and l.status = 'published' and l.archived_at is null and not l.is_demo;

create or replace view public.v_public_iaist_lifecycle
with (security_invoker = true, security_barrier = true)
as
select s.id, s.line_id, l.slug as line_slug, s.key, s.label, s.position, s.loops_to_rd
from public.iaist_lifecycle_stages s
join public.iaist_product_lines l on l.id = s.line_id
where s.status = 'published' and s.archived_at is null and not s.is_demo
  and l.status = 'published' and l.archived_at is null and not l.is_demo;

-- Guards -------------------------------------------------------------------------
create or replace function public.branch_page_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  segment text;
  parts text[] := string_to_array(ltrim(new.route, '/'), '/');
  i int;
begin
  if new.route like '/pharmaceuticals%' or new.route like '/technology/smart-agriculture-food-safety%' then
    for i in 1..coalesce(array_length(parts, 1), 0) loop
      segment := parts[i];
      if segment ~* '^(labs?|laborator(y|ies)|dry-lab|wet-lab|testing-lab)$' then
        raise exception 'Branch routes cannot model laboratories as sub-units'
          using errcode = '23514';
      end if;
    end loop;
  end if;

  if new.route like '/technology/ai-scientific-technologies/%' then
    for i in 3..coalesce(array_length(parts, 1), 0) loop
      segment := parts[i];
      if segment ~* '^(ai-.*|api|sdk|developer|developers|marketplace|billing|api-keys|models?)$' then
        raise exception 'AI models, APIs and marketplaces are not IAI&ST sub-sites'
          using errcode = '23514';
      end if;
    end loop;
  end if;

  if exists (select 1 from public.iaist_retired_paths r where r.path = new.route) then
    raise exception 'This route is retired'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists pages_branch_guard on public.pages;
create trigger pages_branch_guard before insert or update on public.pages
  for each row execute function public.branch_page_guard();

-- RLS ----------------------------------------------------------------------------
alter table public.branch_nav_items enable row level security;
alter table public.pharma_departments enable row level security;
alter table public.pharma_topics enable row level security;
alter table public.pharma_overview_stages enable row level security;
alter table public.pharma_lifecycle_stages enable row level security;
alter table public.pharma_development_handoffs enable row level security;
alter table public.pharma_assets enable row level security;
alter table public.pharma_products enable row level security;
alter table public.pharma_partnerships enable row level security;
alter table public.pharma_regulatory_milestones enable row level security;
alter table public.safs_portfolio_categories enable row level security;
alter table public.safs_lifecycle_stages enable row level security;
alter table public.safs_development_handoffs enable row level security;
alter table public.safs_products enable row level security;
alter table public.safs_topics enable row level security;
alter table public.iaist_org_units enable row level security;
alter table public.iaist_product_lines enable row level security;
alter table public.iaist_product_types enable row level security;
alter table public.iaist_lifecycle_stages enable row level security;
alter table public.iaist_technology_handoffs enable row level security;
alter table public.iaist_products enable row level security;
alter table public.iaist_retired_paths enable row level security;
alter table public.iaist_topics enable row level security;

drop policy if exists branch_nav_public on public.branch_nav_items;
create policy branch_nav_public on public.branch_nav_items
  for select to anon, authenticated
  using (status = 'published' and is_visible and exists (
    select 1 from public.branches b
    join public.branch_categories c on c.id = b.category_id
    where b.id = branch_id and b.status = 'published' and b.is_visible
      and b.archived_at is null and not b.is_demo
      and c.status = 'published' and c.is_visible and c.archived_at is null
  ));
drop policy if exists branch_nav_admin_read on public.branch_nav_items;
create policy branch_nav_admin_read on public.branch_nav_items
  for select to authenticated using (public.is_admin());
drop policy if exists branch_nav_super_write on public.branch_nav_items;
create policy branch_nav_super_write on public.branch_nav_items
  for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists pharma_departments_public on public.pharma_departments;
create policy pharma_departments_public on public.pharma_departments for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);

drop policy if exists pharma_topics_public on public.pharma_topics;
create policy pharma_topics_public on public.pharma_topics for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists pharma_topics_admin on public.pharma_topics;
create policy pharma_topics_admin on public.pharma_topics for select to authenticated using (public.is_admin());
drop policy if exists pharma_topics_write on public.pharma_topics;
create policy pharma_topics_write on public.pharma_topics for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists pharma_stages_public on public.pharma_overview_stages;
create policy pharma_stages_public on public.pharma_overview_stages for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists pharma_lifecycle_public on public.pharma_lifecycle_stages;
create policy pharma_lifecycle_public on public.pharma_lifecycle_stages for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists pharma_handoffs_public on public.pharma_development_handoffs;
create policy pharma_handoffs_public on public.pharma_development_handoffs for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and approved_by is not null);
drop policy if exists pharma_assets_public on public.pharma_assets;
create policy pharma_assets_public on public.pharma_assets for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and confirmed_stage is not null and stage_confirmed_at is not null);
drop policy if exists pharma_products_public on public.pharma_products;
create policy pharma_products_public on public.pharma_products for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and commercial_confirmed_at is not null);
drop policy if exists pharma_partnerships_public on public.pharma_partnerships;
create policy pharma_partnerships_public on public.pharma_partnerships for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and public_consent);
drop policy if exists pharma_milestones_public on public.pharma_regulatory_milestones;
create policy pharma_milestones_public on public.pharma_regulatory_milestones for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);

drop policy if exists safs_categories_public on public.safs_portfolio_categories;
create policy safs_categories_public on public.safs_portfolio_categories for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists safs_lifecycle_public on public.safs_lifecycle_stages;
create policy safs_lifecycle_public on public.safs_lifecycle_stages for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists safs_handoffs_public on public.safs_development_handoffs;
create policy safs_handoffs_public on public.safs_development_handoffs for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and approved_by is not null);
drop policy if exists safs_products_public on public.safs_products;
create policy safs_products_public on public.safs_products for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and confirmed_stage is not null and stage_confirmed_at is not null);
drop policy if exists safs_topics_public on public.safs_topics;
create policy safs_topics_public on public.safs_topics for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);

drop policy if exists iaist_org_units_public on public.iaist_org_units;
create policy iaist_org_units_public on public.iaist_org_units for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);

drop policy if exists iaist_lines_public on public.iaist_product_lines;
create policy iaist_lines_public on public.iaist_product_lines for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists iaist_types_public on public.iaist_product_types;
create policy iaist_types_public on public.iaist_product_types for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists iaist_lifecycle_public on public.iaist_lifecycle_stages;
create policy iaist_lifecycle_public on public.iaist_lifecycle_stages for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists iaist_handoffs_public on public.iaist_technology_handoffs;
create policy iaist_handoffs_public on public.iaist_technology_handoffs for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and state = 'accepted');
drop policy if exists iaist_products_public on public.iaist_products;
create policy iaist_products_public on public.iaist_products for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and confirmed_stage is not null and stage_confirmed_at is not null and origin_handoff_id is not null);
drop policy if exists iaist_retired_admin on public.iaist_retired_paths;
create policy iaist_retired_admin on public.iaist_retired_paths for select to authenticated using (public.is_admin());
drop policy if exists iaist_retired_write on public.iaist_retired_paths;
create policy iaist_retired_write on public.iaist_retired_paths for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists iaist_topics_public on public.iaist_topics;
create policy iaist_topics_public on public.iaist_topics for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);

-- Admin read/write policies for the structured branch tables.
do $$
declare
  t text;
begin
  foreach t in array array[
    'pharma_departments','pharma_topics','pharma_overview_stages','pharma_lifecycle_stages',
    'pharma_development_handoffs','pharma_assets','pharma_products',
    'pharma_partnerships','pharma_regulatory_milestones',
    'safs_portfolio_categories','safs_lifecycle_stages','safs_development_handoffs',
    'safs_products','safs_topics',
    'iaist_org_units','iaist_product_lines','iaist_product_types','iaist_lifecycle_stages',
    'iaist_technology_handoffs','iaist_products','iaist_topics'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_admin_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_read', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.is_admin())', t || '_admin_read', t);
    execute format('drop policy if exists %I on public.%I', t || '_super_write', t);
    execute format('drop policy if exists %I on public.%I', t || '_super_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin())', t || '_super_write', t);
  end loop;
end;
$$;

-- Grants -------------------------------------------------------------------------
grant select on public.branch_nav_items, public.pharma_departments, public.pharma_topics, public.pharma_overview_stages,
  public.pharma_lifecycle_stages, public.pharma_development_handoffs, public.pharma_assets,
  public.pharma_products, public.pharma_partnerships, public.pharma_regulatory_milestones,
  public.safs_portfolio_categories, public.safs_lifecycle_stages, public.safs_development_handoffs,
  public.safs_products, public.safs_topics, public.iaist_product_lines, public.iaist_product_types,
  public.iaist_lifecycle_stages, public.iaist_technology_handoffs, public.iaist_products,
  public.iaist_retired_paths, public.iaist_topics, public.iaist_org_units
  to anon, authenticated;

grant select on public.v_public_branch_nav, public.v_public_pharma_departments, public.v_public_pharma_topics, public.v_public_pharma_assets,
  public.v_public_pharma_products, public.v_public_pharma_lifecycle, public.v_public_safs_topics,
  public.v_public_safs_categories, public.v_public_safs_products, public.v_public_safs_lifecycle,
  public.v_public_iaist_topics, public.v_public_iaist_org_units, public.v_public_iaist_lines, public.v_public_iaist_products,
  public.v_public_iaist_lifecycle
  to anon, authenticated, service_role;

grant all on public.branch_nav_items, public.pharma_departments, public.pharma_topics, public.pharma_overview_stages,
  public.pharma_lifecycle_stages, public.pharma_development_handoffs, public.pharma_assets,
  public.pharma_products, public.pharma_partnerships, public.pharma_regulatory_milestones,
  public.safs_portfolio_categories, public.safs_lifecycle_stages, public.safs_development_handoffs,
  public.safs_products, public.safs_topics, public.iaist_product_lines, public.iaist_product_types,
  public.iaist_lifecycle_stages, public.iaist_technology_handoffs, public.iaist_products,
  public.iaist_retired_paths, public.iaist_topics, public.iaist_org_units
  to service_role;

grant insert, update, delete on public.branch_nav_items, public.pharma_departments, public.pharma_topics,
  public.pharma_overview_stages, public.pharma_lifecycle_stages, public.pharma_development_handoffs,
  public.pharma_assets, public.pharma_products, public.pharma_partnerships, public.pharma_regulatory_milestones,
  public.safs_portfolio_categories, public.safs_lifecycle_stages, public.safs_development_handoffs,
  public.safs_products, public.safs_topics, public.iaist_product_lines, public.iaist_product_types,
  public.iaist_lifecycle_stages, public.iaist_technology_handoffs, public.iaist_products,
  public.iaist_topics, public.iaist_org_units
  to authenticated;
