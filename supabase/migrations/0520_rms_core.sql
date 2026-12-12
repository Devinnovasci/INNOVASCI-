-- Research Management System (RMS) canonical base tables.
-- The IIR&D module owns these records. This migration installs the RMS schema
-- as the prerequisite for the Research hub; it does not create a second copy
-- of any research entity. The Research hub migration (0600) only adds the
-- laboratory/platform link, the hub content table and read models.

create type public.research_project_state as enum (
  'proposed', 'approved', 'active', 'validation', 'completed',
  'transferred', 'published', 'commercialized'
);
create type public.publication_type as enum (
  'peer_reviewed', 'preprint', 'conference_paper', 'poster',
  'technical_report', 'white_paper', 'research_brief'
);
create type public.researcher_kind as enum (
  'scientist', 'research_engineer', 'ai_researcher', 'computational_scientist',
  'laboratory_scientist', 'research_fellow', 'research_leadership'
);
create type public.scientific_resource_type as enum (
  'dataset', 'benchmark_dataset', 'scientific_benchmark', 'research_tool',
  'protocol', 'computational_resource', 'open_resource'
);
create type public.resource_access_level as enum ('open', 'restricted', 'private');
create type public.research_technology_type as enum (
  'scientific_technology', 'ai_model', 'research_software', 'algorithm',
  'platform', 'prototype', 'technology_transfer'
);
create type public.ip_type as enum (
  'patent', 'patent_application', 'licensed_technology',
  'proprietary_technology', 'technology_disclosure'
);
create type public.partner_type as enum (
  'university', 'research_institute', 'pharmaceutical_company',
  'technology_company', 'government_public_institution',
  'ngo_development_partner', 'international_collaboration'
);

create table public.departments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  acronym text,
  overview text,
  research_vision text,
  research_strategy text,
  scientific_domains text[] not null default '{}',
  infrastructure text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table public.research_areas (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (department_id, slug)
);

create table public.laboratories (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  domain_group text,
  overview text,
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

create table public.research_programs (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  summary text,
  objectives text[] not null default '{}',
  featured boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table public.research_projects (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.departments(id) on delete restrict,
  program_id uuid references public.research_programs(id) on delete set null,
  laboratory_id uuid references public.laboratories(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  summary text,
  state public.research_project_state not null default 'proposed',
  collaborative boolean not null default false,
  translational boolean not null default false,
  flagship boolean not null default false,
  started_on date,
  completed_on date,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table public.researchers (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  laboratory_id uuid references public.laboratories(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  role_title text,
  researcher_kind public.researcher_kind not null default 'scientist',
  bio text,
  orcid text,
  external_links jsonb not null default '{}'::jsonb
    check (jsonb_typeof(external_links) = 'object'),
  consent_public boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  laboratory_id uuid references public.laboratories(id) on delete set null,
  research_area_id uuid references public.research_areas(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  abstract text,
  publication_type public.publication_type not null default 'peer_reviewed',
  published_year int not null check (published_year between 1900 and 2200),
  doi text,
  url text check (url is null or url ~ '^https://'),
  published_at timestamptz,
  search_vector tsvector generated always as (
    to_tsvector(
      'english',
      coalesce(title, '') || ' ' || coalesce(abstract, '') || ' ' || coalesce(doi, '')
    )
  ) stored,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create index publications_search_idx on public.publications using gin(search_vector);
create index publications_year_idx on public.publications(published_year desc);

create table public.publication_authors (
  publication_id uuid not null references public.publications(id) on delete cascade,
  researcher_id uuid not null references public.researchers(id) on delete cascade,
  position int not null,
  primary key (publication_id, researcher_id)
);

create table public.scientific_resources (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  program_id uuid references public.research_programs(id) on delete set null,
  project_id uuid references public.research_projects(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  resource_type public.scientific_resource_type not null default 'dataset',
  access_level public.resource_access_level not null default 'restricted',
  description text,
  url text check (url is null or url ~ '^https://'),
  license text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table public.research_technologies (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  platform_id uuid references public.platforms(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  technology_type public.research_technology_type not null default 'scientific_technology',
  summary text,
  url text check (url is null or url ~ '^https://'),
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table public.patents_ip (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  ip_type public.ip_type not null default 'patent',
  summary text,
  filed_on date,
  granted_on date,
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

create table public.partnerships (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.departments(id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  partner_type public.partner_type not null default 'research_institute',
  country text,
  summary text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

-- Timestamps, audit and revisions -------------------------------------------------
create trigger departments_updated_at before update on public.departments
  for each row execute function public.set_updated_at();
create trigger research_areas_updated_at before update on public.research_areas
  for each row execute function public.set_updated_at();
create trigger laboratories_updated_at before update on public.laboratories
  for each row execute function public.set_updated_at();
create trigger research_programs_updated_at before update on public.research_programs
  for each row execute function public.set_updated_at();
create trigger research_projects_updated_at before update on public.research_projects
  for each row execute function public.set_updated_at();
create trigger researchers_updated_at before update on public.researchers
  for each row execute function public.set_updated_at();
create trigger publications_updated_at before update on public.publications
  for each row execute function public.set_updated_at();
create trigger scientific_resources_updated_at before update on public.scientific_resources
  for each row execute function public.set_updated_at();
create trigger research_technologies_updated_at before update on public.research_technologies
  for each row execute function public.set_updated_at();
create trigger patents_ip_updated_at before update on public.patents_ip
  for each row execute function public.set_updated_at();
create trigger partnerships_updated_at before update on public.partnerships
  for each row execute function public.set_updated_at();

create trigger departments_audit after insert or update or delete on public.departments
  for each row execute function public.audit_row();
create trigger research_areas_audit after insert or update or delete on public.research_areas
  for each row execute function public.audit_row();
create trigger laboratories_audit after insert or update or delete on public.laboratories
  for each row execute function public.audit_row();
create trigger research_programs_audit after insert or update or delete on public.research_programs
  for each row execute function public.audit_row();
create trigger research_projects_audit after insert or update or delete on public.research_projects
  for each row execute function public.audit_row();
create trigger researchers_audit after insert or update or delete on public.researchers
  for each row execute function public.audit_row();
create trigger publications_audit after insert or update or delete on public.publications
  for each row execute function public.audit_row();
create trigger scientific_resources_audit after insert or update or delete on public.scientific_resources
  for each row execute function public.audit_row();
create trigger research_technologies_audit after insert or update or delete on public.research_technologies
  for each row execute function public.audit_row();
create trigger patents_ip_audit after insert or update or delete on public.patents_ip
  for each row execute function public.audit_row();
create trigger partnerships_audit after insert or update or delete on public.partnerships
  for each row execute function public.audit_row();

create trigger departments_revision after insert or update on public.departments
  for each row execute function public.snapshot_revision();
create trigger laboratories_revision after insert or update on public.laboratories
  for each row execute function public.snapshot_revision();
create trigger research_programs_revision after insert or update on public.research_programs
  for each row execute function public.snapshot_revision();
create trigger research_projects_revision after insert or update on public.research_projects
  for each row execute function public.snapshot_revision();
create trigger researchers_revision after insert or update on public.researchers
  for each row execute function public.snapshot_revision();
create trigger publications_revision after insert or update on public.publications
  for each row execute function public.snapshot_revision();

-- RLS ----------------------------------------------------------------------------
alter table public.departments enable row level security;
alter table public.research_areas enable row level security;
alter table public.laboratories enable row level security;
alter table public.research_programs enable row level security;
alter table public.research_projects enable row level security;
alter table public.researchers enable row level security;
alter table public.publications enable row level security;
alter table public.publication_authors enable row level security;
alter table public.scientific_resources enable row level security;
alter table public.research_technologies enable row level security;
alter table public.patents_ip enable row level security;
alter table public.partnerships enable row level security;

create policy departments_public on public.departments
  for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
create policy departments_admin_read on public.departments
  for select to authenticated using (public.is_admin());
create policy departments_super_write on public.departments
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy research_areas_public on public.research_areas
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null and not is_demo
    and exists (
      select 1 from public.departments d
      where d.id = department_id and d.status = 'published'
        and d.archived_at is null and not d.is_demo
    )
  );
create policy research_areas_admin_read on public.research_areas
  for select to authenticated using (public.is_admin());
create policy research_areas_super_write on public.research_areas
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy laboratories_public on public.laboratories
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null and not is_demo
    and exists (
      select 1 from public.departments d
      where d.id = department_id and d.status = 'published'
        and d.archived_at is null and not d.is_demo
    )
  );
create policy laboratories_admin_read on public.laboratories
  for select to authenticated using (public.is_admin());
create policy laboratories_super_write on public.laboratories
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy research_programs_public on public.research_programs
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null and not is_demo
    and exists (
      select 1 from public.departments d
      where d.id = department_id and d.status = 'published'
        and d.archived_at is null and not d.is_demo
    )
  );
create policy research_programs_admin_read on public.research_programs
  for select to authenticated using (public.is_admin());
create policy research_programs_super_write on public.research_programs
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy research_projects_public on public.research_projects
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null and not is_demo
    and exists (
      select 1 from public.departments d
      where d.id = department_id and d.status = 'published'
        and d.archived_at is null and not d.is_demo
    )
  );
create policy research_projects_admin_read on public.research_projects
  for select to authenticated using (public.is_admin());
create policy research_projects_super_write on public.research_projects
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy researchers_public on public.researchers
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null and not is_demo and consent_public
    and (
      department_id is null or exists (
        select 1 from public.departments d
        where d.id = department_id and d.status = 'published'
          and d.archived_at is null and not d.is_demo
      )
    )
  );
create policy researchers_admin_read on public.researchers
  for select to authenticated using (public.is_admin());
create policy researchers_super_write on public.researchers
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy publications_public on public.publications
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null and not is_demo
    and (
      department_id is null or exists (
        select 1 from public.departments d
        where d.id = department_id and d.status = 'published'
          and d.archived_at is null and not d.is_demo
      )
    )
  );
create policy publications_admin_read on public.publications
  for select to authenticated using (public.is_admin());
create policy publications_super_write on public.publications
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy publication_authors_public on public.publication_authors
  for select to anon, authenticated
  using (exists (
    select 1 from public.publications p
    where p.id = publication_id and p.status = 'published'
      and p.archived_at is null and not p.is_demo
  ));
create policy publication_authors_admin_read on public.publication_authors
  for select to authenticated using (public.is_admin());
create policy publication_authors_super_write on public.publication_authors
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy scientific_resources_public on public.scientific_resources
  for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
create policy scientific_resources_admin_read on public.scientific_resources
  for select to authenticated using (public.is_admin());
create policy scientific_resources_super_write on public.scientific_resources
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy research_technologies_public on public.research_technologies
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null and not is_demo
    and (
      platform_id is null or exists (
        select 1 from public.platforms p
        where p.id = platform_id and p.status = 'published'
          and p.is_visible and p.archived_at is null and not p.is_demo
      )
    )
  );
create policy research_technologies_admin_read on public.research_technologies
  for select to authenticated using (public.is_admin());
create policy research_technologies_super_write on public.research_technologies
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy patents_ip_public on public.patents_ip
  for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
create policy patents_ip_admin_read on public.patents_ip
  for select to authenticated using (public.is_admin());
create policy patents_ip_super_write on public.patents_ip
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

create policy partnerships_public on public.partnerships
  for select to anon, authenticated
  using (status = 'published' and archived_at is null and not is_demo);
create policy partnerships_admin_read on public.partnerships
  for select to authenticated using (public.is_admin());
create policy partnerships_super_write on public.partnerships
  for all to authenticated using (public.is_super_admin())
  with check (public.is_super_admin());

-- Grants --------------------------------------------------------------------------
revoke all on public.departments, public.research_areas, public.laboratories,
  public.research_programs, public.research_projects, public.researchers,
  public.publications, public.publication_authors, public.scientific_resources,
  public.research_technologies, public.patents_ip, public.partnerships
  from anon, authenticated;

grant select on public.departments, public.research_areas, public.laboratories,
  public.research_programs, public.research_projects, public.researchers,
  public.publications, public.publication_authors, public.scientific_resources,
  public.research_technologies, public.patents_ip, public.partnerships
  to anon, authenticated;
grant insert, update, delete on public.departments, public.research_areas,
  public.laboratories, public.research_programs, public.research_projects,
  public.researchers, public.publications, public.publication_authors,
  public.scientific_resources, public.research_technologies, public.patents_ip,
  public.partnerships to authenticated;
grant all on public.departments, public.research_areas, public.laboratories,
  public.research_programs, public.research_projects, public.researchers,
  public.publications, public.publication_authors, public.scientific_resources,
  public.research_technologies, public.patents_ip, public.partnerships
  to service_role;
