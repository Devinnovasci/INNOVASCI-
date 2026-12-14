-- IIR&D records and branch structured content.
-- Structure only: no people, partners, products or claims are seeded.

create table if not exists public.research_teams (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  focus text[] not null default '{}',
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.research_team_members (
  team_id uuid not null references public.research_teams(id) on delete cascade,
  researcher_id uuid not null references public.researchers(id) on delete cascade,
  role text,
  primary key (team_id, researcher_id)
);

create table if not exists public.project_areas (
  project_id uuid not null references public.research_projects(id) on delete cascade,
  area_id uuid not null references public.research_areas(id) on delete cascade,
  primary key (project_id, area_id)
);

create table if not exists public.project_team_members (
  project_id uuid not null references public.research_projects(id) on delete cascade,
  researcher_id uuid not null references public.researchers(id) on delete cascade,
  team_id uuid references public.research_teams(id) on delete set null,
  role text,
  primary key (project_id, researcher_id)
);

create table if not exists public.program_teams (
  program_id uuid not null references public.research_programs(id) on delete cascade,
  team_id uuid not null references public.research_teams(id) on delete cascade,
  primary key (program_id, team_id)
);

create table if not exists public.program_laboratories (
  program_id uuid not null references public.research_programs(id) on delete cascade,
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  primary key (program_id, laboratory_id)
);

create table if not exists public.shared_facilities (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  location text,
  capabilities text[] not null default '{}',
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.iird_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  post_type text not null default 'news'
    check (post_type in ('news','research_update','event','conference','hackathon','docathon')),
  summary text,
  body text,
  published_at timestamptz,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.iird_positions (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  position_type text not null default 'research_position'
    check (position_type in ('research_position','scientific_internship','student','collaborator')),
  summary text,
  requirements text,
  location text,
  closes_at date,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.transfer_route_targets (
  route text primary key check (route in ('institute_led','licensing','spinout')),
  target_label text not null,
  is_active boolean not null default true
);

create table if not exists public.technology_transfers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  route text not null references public.transfer_route_targets(route),
  output_summary text,
  source_project_id uuid references public.research_projects(id) on delete set null,
  receiving_entity text,
  state text not null default 'proposed'
    check (state in ('proposed','in_review','approved','published','archived')),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (status not in ('approved','published') or (approved_by is not null and approved_at is not null)),
  check (route <> 'spinout' or receiving_entity is not null)
);

create table if not exists public.lifecycle_nodes (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label text not null,
  description text,
  position int not null default 0,
  lane text not null default 'main',
  loops_to_rd boolean not null default false,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz
);

create table if not exists public.lifecycle_edges (
  id uuid primary key default gen_random_uuid(),
  from_node_id uuid not null references public.lifecycle_nodes(id) on delete cascade,
  to_node_id uuid not null references public.lifecycle_nodes(id) on delete cascade,
  label text,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  unique (from_node_id, to_node_id)
);

insert into public.transfer_route_targets (route, target_label, is_active) values
  ('institute_led', 'Institute-led translation', true),
  ('licensing', 'Licensing to an approved partner', true),
  ('spinout', 'Approved spin-out entity', true)
on conflict (route) do nothing;

drop trigger if exists research_teams_updated_at on public.research_teams;
create trigger research_teams_updated_at before update on public.research_teams
  for each row execute function public.set_updated_at();
drop trigger if exists shared_facilities_updated_at on public.shared_facilities;
create trigger shared_facilities_updated_at before update on public.shared_facilities
  for each row execute function public.set_updated_at();
drop trigger if exists iird_posts_updated_at on public.iird_posts;
create trigger iird_posts_updated_at before update on public.iird_posts
  for each row execute function public.set_updated_at();
drop trigger if exists iird_positions_updated_at on public.iird_positions;
create trigger iird_positions_updated_at before update on public.iird_positions
  for each row execute function public.set_updated_at();
drop trigger if exists technology_transfers_updated_at on public.technology_transfers;
create trigger technology_transfers_updated_at before update on public.technology_transfers
  for each row execute function public.set_updated_at();

drop trigger if exists research_teams_audit on public.research_teams;
create trigger research_teams_audit after insert or update or delete on public.research_teams
  for each row execute function public.audit_row();
drop trigger if exists shared_facilities_audit on public.shared_facilities;
create trigger shared_facilities_audit after insert or update or delete on public.shared_facilities
  for each row execute function public.audit_row();
drop trigger if exists iird_posts_audit on public.iird_posts;
create trigger iird_posts_audit after insert or update or delete on public.iird_posts
  for each row execute function public.audit_row();
drop trigger if exists iird_positions_audit on public.iird_positions;
create trigger iird_positions_audit after insert or update or delete on public.iird_positions
  for each row execute function public.audit_row();
drop trigger if exists technology_transfers_audit on public.technology_transfers;
create trigger technology_transfers_audit after insert or update or delete on public.technology_transfers
  for each row execute function public.audit_row();

-- Public views ------------------------------------------------------------------
create or replace view public.v_public_research_teams
with (security_invoker = true, security_barrier = true)
as
select t.id, t.slug, t.name, t.description, t.focus, t.display_order, t.updated_at,
  t.department_id, d.name as department_name, d.slug as department_slug,
  (select count(*) from public.research_team_members m
    join public.researchers r on r.id = m.researcher_id
    where m.team_id = t.id and r.status = 'published' and r.archived_at is null
      and not r.is_demo and r.consent_public)::int as member_count
from public.research_teams t
join public.departments d on d.id = t.department_id
where t.status = 'published' and t.archived_at is null and not t.is_demo
  and d.status = 'published' and d.archived_at is null and not d.is_demo;

create or replace view public.v_public_research_team_members
with (security_invoker = true, security_barrier = true)
as
select m.team_id, m.researcher_id, m.role, r.slug as researcher_slug, r.name as researcher_name,
  r.role_title, r.slug as researcher_slug_path
from public.research_team_members m
join public.research_teams t on t.id = m.team_id
join public.researchers r on r.id = m.researcher_id
where t.status = 'published' and t.archived_at is null and not t.is_demo
  and r.status = 'published' and r.archived_at is null and not r.is_demo and r.consent_public;

create or replace view public.v_public_shared_facilities
with (security_invoker = true, security_barrier = true)
as
select f.id, f.slug, f.name, f.description, f.location, f.capabilities, f.display_order,
  f.updated_at, f.department_id, d.name as department_name
from public.shared_facilities f
left join public.departments d on d.id = f.department_id
where f.status = 'published' and f.archived_at is null and not f.is_demo
  and (f.department_id is null or (d.status = 'published' and d.archived_at is null and not d.is_demo));

create or replace view public.v_public_iird_posts
with (security_invoker = true, security_barrier = true)
as
select id, slug, title, post_type, summary, body, published_at, display_order, updated_at
from public.iird_posts
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_iird_positions
with (security_invoker = true, security_barrier = true)
as
select p.id, p.slug, p.title, p.position_type, p.summary, p.requirements, p.location,
  p.closes_at, p.display_order, p.updated_at, p.department_id, d.name as department_name
from public.iird_positions p
left join public.departments d on d.id = p.department_id
where p.status = 'published' and p.archived_at is null and not p.is_demo
  and (p.closes_at is null or p.closes_at >= current_date)
  and (p.department_id is null or (d.status = 'published' and d.archived_at is null and not d.is_demo));

create or replace view public.v_public_technology_transfers
with (security_invoker = true, security_barrier = true)
as
select t.id, t.slug, t.title, t.route, t.output_summary, t.receiving_entity,
  t.state, t.approved_at, t.display_order, t.updated_at,
  t.source_project_id, p.name as source_project_name
from public.technology_transfers t
left join public.research_projects p on p.id = t.source_project_id
where t.status = 'published' and t.archived_at is null and not t.is_demo
  and t.approved_by is not null and t.approved_at is not null;

create or replace view public.v_public_lifecycle_nodes
with (security_invoker = true, security_barrier = true)
as
select id, key, label, description, position, lane, loops_to_rd
from public.lifecycle_nodes
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_lifecycle_edges
with (security_invoker = true, security_barrier = true)
as
select e.id, e.from_node_id, e.to_node_id, e.label
from public.lifecycle_edges e
join public.lifecycle_nodes f on f.id = e.from_node_id
join public.lifecycle_nodes t on t.id = e.to_node_id
where e.status = 'published' and e.archived_at is null and not e.is_demo
  and f.status = 'published' and f.archived_at is null and not f.is_demo
  and t.status = 'published' and t.archived_at is null and not t.is_demo;

create or replace view public.v_public_pharma_partnerships
with (security_invoker = true, security_barrier = true)
as
select id, partner_name, partnership_type, updated_at
from public.pharma_partnerships
where status = 'published' and archived_at is null and not is_demo and public_consent;

create or replace view public.v_public_pharma_milestones
with (security_invoker = true, security_barrier = true)
as
select id, asset_id, milestone_type, authority, milestone_status, milestone_date, is_approval, updated_at
from public.pharma_regulatory_milestones
where status = 'published' and archived_at is null and not is_demo;

create or replace view public.v_public_pharma_handoffs
with (security_invoker = true, security_barrier = true)
as
select h.id, h.source_project_id, h.handoff_route, h.package_summary, h.approved_at,
  p.name as source_project_name, p.slug as source_project_slug
from public.pharma_development_handoffs h
join public.research_projects p on p.id = h.source_project_id
where h.status = 'published' and h.archived_at is null and not h.is_demo
  and h.approved_by is not null;

create or replace view public.v_public_safs_handoffs
with (security_invoker = true, security_barrier = true)
as
select h.id, h.source_project_id, h.handoff_route, h.receiving_entity, h.summary, h.approved_at,
  p.name as source_project_name, p.slug as source_project_slug
from public.safs_development_handoffs h
join public.research_projects p on p.id = h.source_project_id
where h.status = 'published' and h.archived_at is null and not h.is_demo
  and h.approved_by is not null;

create or replace view public.v_public_iaist_handoffs
with (security_invoker = true, security_barrier = true)
as
select h.id, h.slug, h.title, h.state, h.source_project_id, h.source_pipeline_id, h.summary,
  h.updated_at, p.name as source_project_name
from public.iaist_technology_handoffs h
left join public.research_projects p on p.id = h.source_project_id
where h.status = 'published' and h.archived_at is null and not h.is_demo and h.state = 'accepted';

-- RLS ---------------------------------------------------------------------------
alter table public.research_teams enable row level security;
alter table public.research_team_members enable row level security;
alter table public.project_areas enable row level security;
alter table public.project_team_members enable row level security;
alter table public.program_teams enable row level security;
alter table public.program_laboratories enable row level security;
alter table public.shared_facilities enable row level security;
alter table public.iird_posts enable row level security;
alter table public.iird_positions enable row level security;
alter table public.transfer_route_targets enable row level security;
alter table public.technology_transfers enable row level security;
alter table public.lifecycle_nodes enable row level security;
alter table public.lifecycle_edges enable row level security;

drop policy if exists research_teams_public on public.research_teams;
create policy research_teams_public on public.research_teams for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo and exists (
    select 1 from public.departments d where d.id = department_id
      and d.status = 'published' and d.archived_at is null and not d.is_demo));
drop policy if exists research_teams_admin_read on public.research_teams;
create policy research_teams_admin_read on public.research_teams for select to authenticated using (public.is_admin());
drop policy if exists research_teams_super_write on public.research_teams;
create policy research_teams_super_write on public.research_teams for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists research_teams_content_write on public.research_teams;
create policy research_teams_content_write on public.research_teams for all to authenticated
  using (public.has_role('content_admin')) with check (public.has_role('content_admin') and status in ('draft','in_review'));

drop policy if exists shared_facilities_public on public.shared_facilities;
create policy shared_facilities_public on public.shared_facilities for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists shared_facilities_admin_read on public.shared_facilities;
create policy shared_facilities_admin_read on public.shared_facilities for select to authenticated using (public.is_admin());
drop policy if exists shared_facilities_super_write on public.shared_facilities;
create policy shared_facilities_super_write on public.shared_facilities for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists shared_facilities_content_write on public.shared_facilities;
create policy shared_facilities_content_write on public.shared_facilities for all to authenticated
  using (public.has_role('content_admin')) with check (public.has_role('content_admin') and status in ('draft','in_review'));

drop policy if exists iird_posts_public on public.iird_posts;
create policy iird_posts_public on public.iird_posts for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists iird_posts_admin_read on public.iird_posts;
create policy iird_posts_admin_read on public.iird_posts for select to authenticated using (public.is_admin());
drop policy if exists iird_posts_super_write on public.iird_posts;
create policy iird_posts_super_write on public.iird_posts for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists iird_posts_content_write on public.iird_posts;
create policy iird_posts_content_write on public.iird_posts for all to authenticated
  using (public.has_role('content_admin')) with check (public.has_role('content_admin') and status in ('draft','in_review'));

drop policy if exists iird_positions_public on public.iird_positions;
create policy iird_positions_public on public.iird_positions for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo
    and (closes_at is null or closes_at >= current_date));
drop policy if exists iird_positions_admin_read on public.iird_positions;
create policy iird_positions_admin_read on public.iird_positions for select to authenticated using (public.is_admin());
drop policy if exists iird_positions_super_write on public.iird_positions;
create policy iird_positions_super_write on public.iird_positions for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists iird_positions_content_write on public.iird_positions;
create policy iird_positions_content_write on public.iird_positions for all to authenticated
  using (public.has_role('content_admin')) with check (public.has_role('content_admin') and status in ('draft','in_review'));

drop policy if exists transfer_targets_public on public.transfer_route_targets;
create policy transfer_targets_public on public.transfer_route_targets for select to anon, authenticated
  using (is_active);
drop policy if exists transfer_targets_admin on public.transfer_route_targets;
create policy transfer_targets_admin on public.transfer_route_targets for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists technology_transfers_public on public.technology_transfers;
create policy technology_transfers_public on public.technology_transfers for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo
    and approved_by is not null and approved_at is not null);
drop policy if exists technology_transfers_admin_read on public.technology_transfers;
create policy technology_transfers_admin_read on public.technology_transfers for select to authenticated using (public.is_admin());
drop policy if exists technology_transfers_super_write on public.technology_transfers;
create policy technology_transfers_super_write on public.technology_transfers for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists lifecycle_nodes_public on public.lifecycle_nodes;
create policy lifecycle_nodes_public on public.lifecycle_nodes for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists lifecycle_nodes_admin on public.lifecycle_nodes;
create policy lifecycle_nodes_admin on public.lifecycle_nodes for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists lifecycle_edges_public on public.lifecycle_edges;
create policy lifecycle_edges_public on public.lifecycle_edges for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
drop policy if exists lifecycle_edges_admin on public.lifecycle_edges;
create policy lifecycle_edges_admin on public.lifecycle_edges for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Child link tables are public only when their parents are published.
drop policy if exists research_team_members_public on public.research_team_members;
create policy research_team_members_public on public.research_team_members for select to anon, authenticated
  using (exists (select 1 from public.research_teams t where t.id = team_id
    and t.status = 'published' and t.archived_at is null and not t.is_demo)
    and exists (select 1 from public.researchers r where r.id = researcher_id
      and r.status = 'published' and r.archived_at is null and not r.is_demo and r.consent_public));
drop policy if exists research_team_members_admin on public.research_team_members;
create policy research_team_members_admin on public.research_team_members for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists project_areas_public on public.project_areas;
create policy project_areas_public on public.project_areas for select to anon, authenticated
  using (exists (select 1 from public.research_projects p where p.id = project_id
    and p.status = 'published' and p.archived_at is null and not p.is_demo));
drop policy if exists project_areas_admin on public.project_areas;
create policy project_areas_admin on public.project_areas for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists project_team_members_public on public.project_team_members;
create policy project_team_members_public on public.project_team_members for select to anon, authenticated
  using (exists (select 1 from public.research_projects p where p.id = project_id
    and p.status = 'published' and p.archived_at is null and not p.is_demo));
drop policy if exists project_team_members_admin on public.project_team_members;
create policy project_team_members_admin on public.project_team_members for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists program_teams_public on public.program_teams;
create policy program_teams_public on public.program_teams for select to anon, authenticated
  using (exists (select 1 from public.research_programs p where p.id = program_id
    and p.status = 'published' and p.archived_at is null and not p.is_demo));
drop policy if exists program_teams_admin on public.program_teams;
create policy program_teams_admin on public.program_teams for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists program_laboratories_public on public.program_laboratories;
create policy program_laboratories_public on public.program_laboratories for select to anon, authenticated
  using (exists (select 1 from public.research_programs p where p.id = program_id
    and p.status = 'published' and p.archived_at is null and not p.is_demo));
drop policy if exists program_laboratories_admin on public.program_laboratories;
create policy program_laboratories_admin on public.program_laboratories for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- Content Admin can create and edit branch drafts, but cannot publish them.
do $$
declare
  t text;
begin
  foreach t in array array[
    'pharma_topics','pharma_overview_stages','pharma_lifecycle_stages','pharma_development_handoffs',
    'pharma_assets','pharma_products','pharma_partnerships','pharma_regulatory_milestones',
    'safs_portfolio_categories','safs_lifecycle_stages','safs_development_handoffs','safs_products','safs_topics',
    'iaist_org_units','iaist_product_lines','iaist_product_types','iaist_lifecycle_stages',
    'iaist_technology_handoffs','iaist_products','iaist_topics'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_content_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.has_role(''content_admin'')) with check (public.has_role(''content_admin'') and status in (''draft'',''in_review''))', t || '_content_write', t);
  end loop;
end;
$$;

-- Child link tables follow their parent's approval.
do $$
declare
  t text;
begin
  foreach t in array array[
    'research_team_members','project_areas','project_team_members','program_teams','program_laboratories'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_content_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.has_role(''content_admin'')) with check (public.has_role(''content_admin''))', t || '_content_write', t);
  end loop;
end;
$$;

-- Content Admin can create and edit drafts in the core RMS tables, but cannot publish.
do $$
declare
  t text;
begin
  foreach t in array array[
    'departments','research_areas','laboratories','research_programs','research_projects',
    'researchers','publications','scientific_resources','research_technologies','patents_ip','partnerships'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_content_write', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.has_role(''content_admin'')) with check (public.has_role(''content_admin'') and status in (''draft'',''in_review''))', t || '_content_write', t);
  end loop;
end;
$$;

create or replace function public.transfer_approval_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.approved_by is not null and new.created_by is not null
     and new.approved_by = new.created_by then
    raise exception 'A technology transfer needs a different approver'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists technology_transfers_approval_guard on public.technology_transfers;
create trigger technology_transfers_approval_guard
  before insert or update on public.technology_transfers
  for each row execute function public.transfer_approval_guard();

-- Grants -------------------------------------------------------------------------
grant select on public.research_teams, public.research_team_members, public.project_areas,
  public.project_team_members, public.program_teams, public.program_laboratories,
  public.shared_facilities, public.iird_posts, public.iird_positions,
  public.transfer_route_targets, public.technology_transfers,
  public.lifecycle_nodes, public.lifecycle_edges
  to anon, authenticated;

grant select on public.v_public_research_teams, public.v_public_research_team_members,
  public.v_public_shared_facilities, public.v_public_iird_posts, public.v_public_iird_positions,
  public.v_public_technology_transfers, public.v_public_lifecycle_nodes,
  public.v_public_lifecycle_edges, public.v_public_pharma_partnerships,
  public.v_public_pharma_milestones, public.v_public_pharma_handoffs,
  public.v_public_safs_handoffs, public.v_public_iaist_handoffs
  to anon, authenticated, service_role;

grant all on public.research_teams, public.research_team_members, public.project_areas,
  public.project_team_members, public.program_teams, public.program_laboratories,
  public.shared_facilities, public.iird_posts, public.iird_positions,
  public.transfer_route_targets, public.technology_transfers,
  public.lifecycle_nodes, public.lifecycle_edges
  to service_role;

grant insert, update, delete on public.research_teams, public.research_team_members,
  public.project_areas, public.project_team_members, public.program_teams,
  public.program_laboratories, public.shared_facilities, public.iird_posts,
  public.iird_positions, public.technology_transfers, public.lifecycle_nodes,
  public.lifecycle_edges
  to authenticated;
grant insert, update, delete on public.transfer_route_targets to authenticated;
