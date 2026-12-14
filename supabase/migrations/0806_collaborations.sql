-- PAGE_10 — Collaborations & Partnerships (CoMS). Partners, collaborations,
-- projects, case studies, documents, applications, governance and public views.
-- Seed is taxonomy and page shells only; no partner or relationship is invented.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'visibility_level'
  ) then
    create type public.visibility_level as enum ('public','unlisted','internal_only','archived');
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
      and t.typname = 'partner_status'
  ) then
    create type public.partner_status as enum ('prospect','under_discussion','negotiation','active','completed','inactive');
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
      and t.typname = 'collaboration_status'
  ) then
    create type public.collaboration_status as enum ('proposed','active','on_hold','completed','cancelled','archived');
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
      and t.typname = 'project_status'
  ) then
    create type public.project_status as enum ('upcoming','active','completed','archived');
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
      and t.typname = 'destination_type'
  ) then
    create type public.destination_type as enum ('internal','external');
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
      and t.typname = 'partner_doc_type'
  ) then
    create type public.partner_doc_type as enum ('partnership_agreement','mou','collaboration_agreement','nda','project_document','publication','public_announcement');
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
      and t.typname = 'timeline_event_type'
  ) then
    create type public.timeline_event_type as enum ('initial_engagement','collaboration_agreement','joint_research','technology_integration','scientific_or_commercial_outcome');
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
      and t.typname = 'application_workflow'
  ) then
    create type public.application_workflow as enum ('submission','admin_review','qualification','internal_routing','team_review','discussion','approved','declined','on_hold');
  end if;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create table if not exists public.partner_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_order int not null default 0,
  status public.content_status not null default 'published'
);

create table if not exists public.collaboration_models (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'published'
);

create table if not exists public.collaboration_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'published'
);

create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  acronym text,
  partner_type_id uuid not null references public.partner_types(id),
  short_description text,
  long_description jsonb,
  logo uuid references public.media_assets(id),
  cover_image uuid references public.media_assets(id),
  website text check (website is null or website ~ '^https://'),
  country text,
  destination_type public.destination_type not null default 'internal',
  partner_status public.partner_status not null default 'prospect',
  visibility public.visibility_level not null default 'internal_only',
  relationship_verified boolean not null default false,
  disclosure_approved boolean not null default false,
  description_accurate boolean not null default false,
  featured boolean not null default false,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  seo_title text,
  seo_description text,
  og_image uuid references public.media_assets(id),
  is_demo boolean not null default false,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check (status <> 'published' or (relationship_verified and disclosure_approved and description_accurate and visibility in ('public','unlisted')))
);
create index if not exists partners_status_idx on public.partners(status, visibility, display_order);
create index if not exists partners_type_idx on public.partners(partner_type_id);

create table if not exists public.collaborations (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  partner_id uuid not null references public.partners(id) on delete restrict,
  collaboration_model_id uuid not null references public.collaboration_models(id),
  collaboration_area_id uuid references public.collaboration_areas(id),
  description text,
  objective text not null,
  related_research_id uuid references public.research_projects(id),
  related_pipeline_id uuid references public.pipelines(id),
  collaboration_status public.collaboration_status not null default 'proposed',
  start_date date,
  end_date date,
  visibility public.visibility_level not null default 'internal_only',
  featured boolean not null default false,
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check (end_date is null or start_date is null or end_date >= start_date)
);
create index if not exists collaborations_partner_idx on public.collaborations(partner_id, collaboration_status);

create table if not exists public.collaboration_branches (
  collaboration_id uuid not null references public.collaborations(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete restrict,
  primary key (collaboration_id, branch_id)
);

create table if not exists public.collaboration_platforms (
  collaboration_id uuid not null references public.collaborations(id) on delete cascade,
  platform_id uuid not null references public.platforms(id) on delete restrict,
  primary key (collaboration_id, platform_id)
);

create table if not exists public.collaboration_projects (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid not null references public.collaborations(id) on delete restrict,
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  objective text,
  scientific_domain_id uuid references public.collaboration_areas(id),
  collaboration_model_id uuid references public.collaboration_models(id),
  related_branch_id uuid references public.branches(id),
  related_platform_id uuid references public.platforms(id),
  start_date date,
  project_status public.project_status not null default 'upcoming',
  outputs jsonb,
  visibility public.visibility_level not null default 'internal_only',
  status public.content_status not null default 'draft',
  is_demo boolean not null default false,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
create index if not exists projects_collaboration_idx on public.collaboration_projects(collaboration_id, project_status);

create table if not exists public.project_partners (
  project_id uuid not null references public.collaboration_projects(id) on delete cascade,
  partner_id uuid not null references public.partners(id) on delete restrict,
  primary key (project_id, partner_id)
);

create table if not exists public.project_publications (
  project_id uuid not null references public.collaboration_projects(id) on delete cascade,
  publication_id uuid not null references public.publications(id) on delete restrict,
  primary key (project_id, publication_id)
);

-- Media & Insights owns content_items. This table only references it.
create table if not exists public.collaboration_media_links (
  id uuid primary key default gen_random_uuid(),
  media_item_id uuid not null references public.content_items(id) on delete cascade,
  partner_id uuid references public.partners(id) on delete cascade,
  collaboration_id uuid references public.collaborations(id) on delete cascade,
  project_id uuid references public.collaboration_projects(id) on delete cascade,
  check (num_nonnulls(partner_id, collaboration_id, project_id) = 1)
);

-- Investor Relations owns investor_content. The FK is added only when that
-- module exists, so this migration runs standalone or after Investors.
create table if not exists public.collaboration_ir_links (
  collaboration_id uuid not null references public.collaborations(id) on delete cascade,
  investor_content_id uuid not null,
  primary key (collaboration_id, investor_content_id)
);
do $$
begin
  if to_regclass('public.investor_content') is not null then
    alter table public.collaboration_ir_links
      drop constraint if exists collaboration_ir_links_investor_fk;
    alter table public.collaboration_ir_links
      add constraint collaboration_ir_links_investor_fk
      foreign key (investor_content_id) references public.investor_content(id) on delete restrict;
  end if;
end;
$$;

create table if not exists public.partnership_timeline_events (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  collaboration_id uuid references public.collaborations(id) on delete cascade,
  event_type public.timeline_event_type not null,
  event_date date not null,
  description text,
  is_public boolean not null default false,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists timeline_partner_idx on public.partnership_timeline_events(partner_id, event_date);

create table if not exists public.case_studies (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  partner_id uuid not null references public.partners(id) on delete restrict,
  collaboration_id uuid references public.collaborations(id),
  challenge jsonb,
  collaboration jsonb,
  approach jsonb,
  technology_science jsonb,
  outcome jsonb,
  impact jsonb,
  confidentiality_reviewed_by uuid references public.profiles(id),
  status public.content_status not null default 'draft',
  visibility public.visibility_level not null default 'internal_only',
  seo_title text,
  seo_description text,
  og_image uuid references public.media_assets(id),
  is_demo boolean not null default false,
  created_by uuid references public.profiles(id),
  updated_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check (status <> 'published' or confidentiality_reviewed_by is not null)
);

create table if not exists public.partnership_documents (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid references public.partners(id) on delete restrict,
  collaboration_id uuid references public.collaborations(id) on delete restrict,
  document_type public.partner_doc_type not null,
  title text not null,
  storage_path text not null,
  visibility public.visibility_level not null default 'internal_only',
  scan_status text not null default 'pending' check (scan_status in ('pending','clean','infected','failed')),
  sha256 text,
  uploaded_by uuid references public.profiles(id),
  uploaded_at timestamptz not null default now(),
  visibility_changed_by uuid references public.profiles(id),
  visibility_changed_at timestamptz,
  check (num_nonnulls(partner_id, collaboration_id) >= 1),
  check (visibility = 'internal_only' or (scan_status = 'clean' and visibility_changed_by is not null))
);

create sequence if not exists public.partnership_application_ref_seq;

create table if not exists public.partnership_applications (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  organization text not null,
  contact_name text not null,
  role text,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organization_type_id uuid references public.partner_types(id),
  country_region text,
  collaboration_model_id uuid references public.collaboration_models(id),
  scientific_technology_area text,
  proposed_collaboration text not null,
  related_platform_id uuid references public.platforms(id),
  related_branch_id uuid references public.branches(id),
  website text check (website is null or website ~ '^https://'),
  message text,
  source text not null default 'partner_with_us' check (source in ('partner_with_us','contact')),
  workflow_status public.application_workflow not null default 'submission',
  assigned_to uuid references public.profiles(id),
  internal_notes text,
  resulting_partner_id uuid references public.partners(id),
  consent_at timestamptz not null,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists applications_status_idx on public.partnership_applications(workflow_status, created_at desc);

create table if not exists public.partnership_application_files (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.partnership_applications(id) on delete cascade,
  storage_path text not null,
  filename text not null,
  mime text not null,
  size_bytes int not null check (size_bytes <= 10485760),
  scan_status text not null default 'pending' check (scan_status in ('pending','clean','infected','failed')),
  created_at timestamptz not null default now()
);

create or replace function public.next_partnership_application_reference()
returns text
language sql
volatile
security definer
set search_path = ''
as $$
  select 'PARTNER-APP-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.partnership_application_ref_seq')::text, 6, '0');
$$;

create or replace function public.assert_publish_approved(p_type text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.publish_approvals pa
    where pa.content_type = p_type
      and pa.content_id = p_id
      and pa.required_signoff_role = 'super_admin'::public.app_role
      and pa.status = 'approved'::public.approval_status
      and pa.approved_by is not null
      and pa.approved_at is not null
  ) then
    raise exception 'A Super Admin publication approval is required for % %', p_type, p_id
      using errcode = '42501';
  end if;
end;
$$;

create or replace function public.gate_publish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.status::text = 'published'
     and (tg_op = 'INSERT' or old.status::text is distinct from 'published') then
    if not public.is_super_admin() then
      raise exception 'Only a Super Admin can publish a collaboration record' using errcode = '42501';
    end if;
    perform public.assert_publish_approved(tg_argv[0], new.id);
    if new.updated_by is not null and exists (
      select 1 from public.publish_approvals pa
      where pa.content_type = tg_argv[0] and pa.content_id = new.id
        and pa.required_signoff_role = 'super_admin'::public.app_role
        and pa.status = 'approved'::public.approval_status
        and pa.approved_by = new.updated_by
    ) then
      raise exception 'The approver must be different from the last editor' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.partner_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if not public.is_super_admin() then
    if tg_op = 'INSERT' and new.visibility is distinct from 'internal_only' then
      raise exception 'Only a Super Admin can set partner visibility' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.visibility is distinct from old.visibility then
      raise exception 'Only a Super Admin can change partner visibility' using errcode = '42501';
    end if;
    if tg_op = 'INSERT' and new.partner_status is distinct from 'prospect' then
      raise exception 'Only a Super Admin can set partner lifecycle status' using errcode = '42501';
    end if;
    if tg_op = 'UPDATE' and new.partner_status is distinct from old.partner_status then
      raise exception 'Only a Super Admin can change partner lifecycle status' using errcode = '42501';
    end if;
    if new.status = 'published' then
      raise exception 'Only a Super Admin can publish a partner' using errcode = '42501';
    end if;
  end if;

  if new.status = 'published' then
    if exists (
      select 1 from public.partner_types pt
      where pt.id = new.partner_type_id and pt.slug = 'investor'
    ) and not exists (
      select 1 from public.collaborations c
      join public.collaboration_models m on m.id = c.collaboration_model_id
      where c.partner_id = new.id
        and c.status in ('approved','published')
        and m.slug not in ('investment','investment-only')
    ) then
      raise exception 'An investor-type partner needs a genuine non-investment collaboration before publication'
        using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.partner_document_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if not public.is_super_admin() then
    raise exception 'Only a Super Admin can manage partnership documents' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' and new.visibility is distinct from 'internal_only' then
    if new.scan_status <> 'clean' then
      raise exception 'Only clean documents can be exposed' using errcode = '23514';
    end if;
    new.visibility_changed_by := auth.uid();
    new.visibility_changed_at := now();
  end if;

  if tg_op = 'UPDATE' and new.visibility is distinct from old.visibility then
    if new.visibility = 'internal_only' then
      new.visibility_changed_by := auth.uid();
      new.visibility_changed_at := now();
    else
      if new.scan_status <> 'clean' then
        raise exception 'Only clean documents can be exposed' using errcode = '23514';
      end if;
      new.visibility_changed_by := auth.uid();
      new.visibility_changed_at := now();
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.partner_child_parent_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_partner_id uuid;
  v_publish boolean;
  v_partner_ok boolean;
begin
  if public.is_privileged() then
    return new;
  end if;

  if tg_table_name = 'collaborations' then
    v_partner_id := new.partner_id;
    v_publish := new.status = 'published';
  elsif tg_table_name = 'collaboration_projects' then
    select c.partner_id into v_partner_id from public.collaborations c where c.id = new.collaboration_id;
    v_publish := new.status = 'published';
  elsif tg_table_name = 'case_studies' then
    v_partner_id := new.partner_id;
    v_publish := new.status = 'published';
  elsif tg_table_name = 'partnership_timeline_events' then
    v_partner_id := new.partner_id;
    v_publish := new.is_public;
  else
    return new;
  end if;

  if v_publish then
    select exists (
      select 1 from public.partners p
      where p.id = v_partner_id and p.status = 'published'
    ) into v_partner_ok;
    if not v_partner_ok then
      raise exception 'A child record cannot be public while its partner is not published' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.collaboration_ir_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;
  if exists (
    select 1 from public.collaborations c
    join public.collaboration_models m on m.id = c.collaboration_model_id
    where c.id = new.collaboration_id and m.slug in ('investment','investment-only')
  ) then
    raise exception 'Investment-only relationships do not belong in Collaborations' using errcode = '23514';
  end if;
  return new;
end;
$$;

create or replace function public.partnership_timeline_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;
  if not public.is_super_admin() and (new.is_public or (tg_op = 'UPDATE' and old.is_public)) then
    raise exception 'Only a Super Admin can make a timeline event public' using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.partnership_application_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() or public.is_super_admin() then
    return new;
  end if;
  if not public.is_admin() then
    raise exception 'Only an admin can triage applications' using errcode = '42501';
  end if;
  if tg_op = 'INSERT' then
    raise exception 'Applications are created by the submit Edge Function' using errcode = '42501';
  end if;
  if new.organization is distinct from old.organization
     or new.contact_name is distinct from old.contact_name
     or new.email is distinct from old.email
     or new.proposed_collaboration is distinct from old.proposed_collaboration
     or new.resulting_partner_id is distinct from old.resulting_partner_id
     or new.ip_hash is distinct from old.ip_hash then
    raise exception 'Content Admin triage cannot change applicant PII or decisions' using errcode = '42501';
  end if;
  if new.workflow_status is distinct from old.workflow_status then
    if new.workflow_status not in ('admin_review','qualification') then
      raise exception 'Content Admin can only triage up to qualification' using errcode = '42501';
    end if;
    if old.workflow_status = 'qualification' and new.workflow_status = 'admin_review' then
      raise exception 'Application workflow cannot move backwards' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists partner_types_updated_at on public.partner_types;
create trigger partner_types_updated_at before update on public.partner_types
  for each row execute function public.touch_updated_at();
drop trigger if exists collaboration_models_updated_at on public.collaboration_models;
create trigger collaboration_models_updated_at before update on public.collaboration_models
  for each row execute function public.touch_updated_at();
drop trigger if exists collaboration_areas_updated_at on public.collaboration_areas;
create trigger collaboration_areas_updated_at before update on public.collaboration_areas
  for each row execute function public.touch_updated_at();
drop trigger if exists partners_updated_at on public.partners;
create trigger partners_updated_at before update on public.partners
  for each row execute function public.touch_updated_at();
drop trigger if exists collaborations_updated_at on public.collaborations;
create trigger collaborations_updated_at before update on public.collaborations
  for each row execute function public.touch_updated_at();
drop trigger if exists collaboration_projects_updated_at on public.collaboration_projects;
create trigger collaboration_projects_updated_at before update on public.collaboration_projects
  for each row execute function public.touch_updated_at();
drop trigger if exists case_studies_updated_at on public.case_studies;
create trigger case_studies_updated_at before update on public.case_studies
  for each row execute function public.touch_updated_at();
drop trigger if exists timeline_updated_at on public.partnership_timeline_events;
create trigger timeline_updated_at before update on public.partnership_timeline_events
  for each row execute function public.touch_updated_at();
drop trigger if exists applications_updated_at on public.partnership_applications;
create trigger applications_updated_at before update on public.partnership_applications
  for each row execute function public.touch_updated_at();

drop trigger if exists partners_guard on public.partners;
create trigger partners_guard before insert or update on public.partners
  for each row execute function public.partner_guard();
drop trigger if exists partners_publish_guard on public.partners;
create trigger partners_publish_guard before insert or update on public.partners
  for each row execute function public.gate_publish('partner');
drop trigger if exists collaborations_publish_guard on public.collaborations;
create trigger collaborations_publish_guard before insert or update on public.collaborations
  for each row execute function public.gate_publish('collaboration');
drop trigger if exists projects_publish_guard on public.collaboration_projects;
create trigger projects_publish_guard before insert or update on public.collaboration_projects
  for each row execute function public.gate_publish('collaboration_project');
drop trigger if exists case_studies_publish_guard on public.case_studies;
create trigger case_studies_publish_guard before insert or update on public.case_studies
  for each row execute function public.gate_publish('case_study');

drop trigger if exists partner_documents_guard on public.partnership_documents;
create trigger partner_documents_guard before insert or update on public.partnership_documents
  for each row execute function public.partner_document_guard();
drop trigger if exists collaborations_parent_guard on public.collaborations;
create trigger collaborations_parent_guard before insert or update on public.collaborations
  for each row execute function public.partner_child_parent_guard();
drop trigger if exists projects_parent_guard on public.collaboration_projects;
create trigger projects_parent_guard before insert or update on public.collaboration_projects
  for each row execute function public.partner_child_parent_guard();
drop trigger if exists case_studies_parent_guard on public.case_studies;
create trigger case_studies_parent_guard before insert or update on public.case_studies
  for each row execute function public.partner_child_parent_guard();
drop trigger if exists timeline_parent_guard on public.partnership_timeline_events;
create trigger timeline_parent_guard before insert or update on public.partnership_timeline_events
  for each row execute function public.partner_child_parent_guard();
drop trigger if exists collaboration_ir_links_guard on public.collaboration_ir_links;
create trigger collaboration_ir_links_guard before insert or update on public.collaboration_ir_links
  for each row execute function public.collaboration_ir_guard();
drop trigger if exists timeline_public_guard on public.partnership_timeline_events;
create trigger timeline_public_guard before insert or update on public.partnership_timeline_events
  for each row execute function public.partnership_timeline_guard();
drop trigger if exists applications_triage_guard on public.partnership_applications;
create trigger applications_triage_guard before insert or update on public.partnership_applications
  for each row execute function public.partnership_application_guard();

-- ---------------------------------------------------------------------------
-- Public views
-- ---------------------------------------------------------------------------

create or replace view public.v_public_partners
with (security_invoker = true)
as
select
  p.id, p.name, p.slug, p.acronym, p.partner_type_id, pt.name as partner_type_name,
  pt.slug as partner_type_slug, p.short_description, p.long_description,
  p.logo, ma.bucket as logo_bucket, ma.path as logo_path, ma.alt_text as logo_alt,
  p.cover_image, cm.bucket as cover_bucket, cm.path as cover_path,
  p.website, p.country, p.destination_type, p.partner_status, p.featured,
  p.display_order, p.status, p.seo_title, p.seo_description, p.created_at, p.updated_at
from public.partners p
join public.partner_types pt on pt.id = p.partner_type_id
left join public.media_assets ma on ma.id = p.logo
left join public.media_assets cm on cm.id = p.cover_image
where p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate
  and pt.status = 'published';

create or replace view public.v_public_collaborations
with (security_invoker = true)
as
select
  c.id, c.title, c.slug, c.description, c.objective, c.collaboration_status,
  c.start_date, c.end_date, c.featured, c.status, c.partner_id,
  p.name as partner_name, p.slug as partner_slug, p.partner_status as partner_status,
  m.name as model_name, m.slug as model_slug,
  a.name as area_name, a.slug as area_slug,
  c.related_research_id, rp.name as research_name, rp.slug as research_slug,
  c.related_pipeline_id, pl.name as pipeline_name, pl.slug as pipeline_slug,
  coalesce((select array_agg(b.name order by b.name) from public.collaboration_branches cb join public.branches b on b.id = cb.branch_id where cb.collaboration_id = c.id), '{}') as branch_names,
  coalesce((select array_agg(b.slug order by b.slug) from public.collaboration_branches cb join public.branches b on b.id = cb.branch_id where cb.collaboration_id = c.id), '{}') as branch_slugs,
  coalesce((select array_agg(pl2.name order by pl2.name) from public.collaboration_platforms cp join public.platforms pl2 on pl2.id = cp.platform_id where cp.collaboration_id = c.id), '{}') as platform_names,
  coalesce((select array_agg(pl2.slug order by pl2.slug) from public.collaboration_platforms cp join public.platforms pl2 on pl2.id = cp.platform_id where cp.collaboration_id = c.id), '{}') as platform_slugs
from public.collaborations c
join public.partners p on p.id = c.partner_id
join public.collaboration_models m on m.id = c.collaboration_model_id
left join public.collaboration_areas a on a.id = c.collaboration_area_id
left join public.research_projects rp on rp.id = c.related_research_id
left join public.pipelines pl on pl.id = c.related_pipeline_id
where c.status = 'published' and c.visibility = 'public' and c.archived_at is null and not c.is_demo
  and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate;

create or replace view public.v_public_projects
with (security_invoker = true)
as
select
  pr.id, pr.title, pr.slug, pr.objective, pr.project_status, pr.start_date,
  pr.outputs, pr.status, pr.collaboration_id,
  c.title as collaboration_title, c.slug as collaboration_slug,
  p.id as partner_id, p.name as partner_name, p.slug as partner_slug,
  m.name as model_name, m.slug as model_slug,
  a.name as area_name, a.slug as area_slug,
  b.name as branch_name, b.slug as branch_slug, b.internal_route as branch_route,
  pl.name as platform_name, pl.slug as platform_slug,
  coalesce((select array_agg(pub.title order by pub.published_year desc) from public.project_publications pp join public.publications pub on pub.id = pp.publication_id where pp.project_id = pr.id and pub.status = 'published'), '{}') as publication_titles,
  coalesce((select array_agg(pub.slug order by pub.published_year desc) from public.project_publications pp join public.publications pub on pub.id = pp.publication_id where pp.project_id = pr.id and pub.status = 'published'), '{}') as publication_slugs
from public.collaboration_projects pr
join public.collaborations c on c.id = pr.collaboration_id
join public.partners p on p.id = c.partner_id
join public.collaboration_models m on m.id = coalesce(pr.collaboration_model_id, c.collaboration_model_id)
left join public.collaboration_areas a on a.id = pr.scientific_domain_id
left join public.branches b on b.id = pr.related_branch_id
left join public.platforms pl on pl.id = pr.related_platform_id
where pr.status = 'published' and pr.visibility = 'public' and pr.archived_at is null and not pr.is_demo
  and c.status = 'published' and c.visibility = 'public' and c.archived_at is null
  and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate;

create or replace view public.v_public_case_studies
with (security_invoker = true)
as
select
  cs.id, cs.title, cs.slug, cs.partner_id, p.name as partner_name, p.slug as partner_slug,
  cs.collaboration_id, c.title as collaboration_title, c.slug as collaboration_slug,
  cs.challenge, cs.collaboration, cs.approach, cs.technology_science, cs.outcome, cs.impact,
  cs.status, cs.seo_title, cs.seo_description, cs.created_at, cs.updated_at
from public.case_studies cs
join public.partners p on p.id = cs.partner_id
left join public.collaborations c on c.id = cs.collaboration_id
where cs.status = 'published' and cs.visibility = 'public' and cs.archived_at is null and not cs.is_demo
  and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.partner_types enable row level security;
alter table public.collaboration_models enable row level security;
alter table public.collaboration_areas enable row level security;
alter table public.partners enable row level security;
alter table public.collaborations enable row level security;
alter table public.collaboration_branches enable row level security;
alter table public.collaboration_platforms enable row level security;
alter table public.collaboration_projects enable row level security;
alter table public.project_partners enable row level security;
alter table public.project_publications enable row level security;
alter table public.collaboration_media_links enable row level security;
alter table public.collaboration_ir_links enable row level security;
alter table public.partnership_timeline_events enable row level security;
alter table public.case_studies enable row level security;
alter table public.partnership_documents enable row level security;
alter table public.partnership_applications enable row level security;
alter table public.partnership_application_files enable row level security;

drop policy if exists partner_types_public on public.partner_types;
create policy partner_types_public on public.partner_types for select to anon, authenticated
  using (status = 'published');
drop policy if exists partner_types_admin on public.partner_types;
create policy partner_types_admin on public.partner_types for select to authenticated using (public.is_admin());
drop policy if exists partner_types_write on public.partner_types;
create policy partner_types_write on public.partner_types for all to authenticated
  using (public.is_super_admin() or public.has_role('system_admin'))
  with check (public.is_super_admin() or public.has_role('system_admin'));

drop policy if exists collaboration_models_public on public.collaboration_models;
create policy collaboration_models_public on public.collaboration_models for select to anon, authenticated
  using (status = 'published');
drop policy if exists collaboration_models_admin on public.collaboration_models;
create policy collaboration_models_admin on public.collaboration_models for select to authenticated using (public.is_admin());
drop policy if exists collaboration_models_write on public.collaboration_models;
create policy collaboration_models_write on public.collaboration_models for all to authenticated
  using (public.is_super_admin() or public.has_role('system_admin'))
  with check (public.is_super_admin() or public.has_role('system_admin'));

drop policy if exists collaboration_areas_public on public.collaboration_areas;
create policy collaboration_areas_public on public.collaboration_areas for select to anon, authenticated
  using (status = 'published');
drop policy if exists collaboration_areas_admin on public.collaboration_areas;
create policy collaboration_areas_admin on public.collaboration_areas for select to authenticated using (public.is_admin());
drop policy if exists collaboration_areas_write on public.collaboration_areas;
create policy collaboration_areas_write on public.collaboration_areas for all to authenticated
  using (public.is_super_admin() or public.has_role('system_admin'))
  with check (public.is_super_admin() or public.has_role('system_admin'));

drop policy if exists partners_public on public.partners;
create policy partners_public on public.partners for select to anon, authenticated
  using (status = 'published' and visibility = 'public' and archived_at is null and not is_demo
    and relationship_verified and disclosure_approved and description_accurate);
drop policy if exists partners_admin on public.partners;
create policy partners_admin on public.partners for select to authenticated using (public.is_admin());
drop policy if exists partners_insert on public.partners;
create policy partners_insert on public.partners for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft' and visibility = 'internal_only'));
drop policy if exists partners_update on public.partners;
create policy partners_update on public.partners for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review') and visibility = 'internal_only'));
drop policy if exists partners_super_delete on public.partners;
create policy partners_super_delete on public.partners for delete to authenticated using (public.is_super_admin());

drop policy if exists collaborations_public on public.collaborations;
create policy collaborations_public on public.collaborations for select to anon, authenticated
  using (status = 'published' and visibility = 'public' and archived_at is null and not is_demo
    and exists (select 1 from public.partners p where p.id = partner_id
      and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate));
drop policy if exists collaborations_admin on public.collaborations;
create policy collaborations_admin on public.collaborations for select to authenticated using (public.is_admin());
drop policy if exists collaborations_insert on public.collaborations;
create policy collaborations_insert on public.collaborations for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft' and visibility = 'internal_only'));
drop policy if exists collaborations_update on public.collaborations;
create policy collaborations_update on public.collaborations for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review') and visibility = 'internal_only'));
drop policy if exists collaborations_super_delete on public.collaborations;
create policy collaborations_super_delete on public.collaborations for delete to authenticated using (public.is_super_admin());

drop policy if exists collaboration_branches_public on public.collaboration_branches;
create policy collaboration_branches_public on public.collaboration_branches for select to anon, authenticated
  using (exists (
    select 1 from public.collaborations c join public.partners p on p.id = c.partner_id
    where c.id = collaboration_id and c.status = 'published' and c.visibility = 'public'
      and c.archived_at is null and not c.is_demo
      and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate
  ));
drop policy if exists collaboration_branches_admin on public.collaboration_branches;
create policy collaboration_branches_admin on public.collaboration_branches for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin() or public.is_admin());

drop policy if exists collaboration_platforms_public on public.collaboration_platforms;
create policy collaboration_platforms_public on public.collaboration_platforms for select to anon, authenticated
  using (exists (
    select 1 from public.collaborations c join public.partners p on p.id = c.partner_id
    where c.id = collaboration_id and c.status = 'published' and c.visibility = 'public'
      and c.archived_at is null and not c.is_demo
      and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate
  ));
drop policy if exists collaboration_platforms_admin on public.collaboration_platforms;
create policy collaboration_platforms_admin on public.collaboration_platforms for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin() or public.is_admin());

drop policy if exists projects_public on public.collaboration_projects;
create policy projects_public on public.collaboration_projects for select to anon, authenticated
  using (status = 'published' and visibility = 'public' and archived_at is null and not is_demo
    and exists (select 1 from public.collaborations c join public.partners p on p.id = c.partner_id
      where c.id = collaboration_id and c.status = 'published' and c.visibility = 'public'
        and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate));
drop policy if exists projects_admin on public.collaboration_projects;
create policy projects_admin on public.collaboration_projects for select to authenticated using (public.is_admin());
drop policy if exists projects_insert on public.collaboration_projects;
create policy projects_insert on public.collaboration_projects for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft' and visibility = 'internal_only'));
drop policy if exists projects_update on public.collaboration_projects;
create policy projects_update on public.collaboration_projects for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review') and visibility = 'internal_only'));
drop policy if exists projects_super_delete on public.collaboration_projects;
create policy projects_super_delete on public.collaboration_projects for delete to authenticated using (public.is_super_admin());

drop policy if exists project_partners_public on public.project_partners;
create policy project_partners_public on public.project_partners for select to anon, authenticated
  using (exists (
    select 1 from public.collaboration_projects pr
    join public.collaborations c on c.id = pr.collaboration_id
    join public.partners p on p.id = c.partner_id
    where pr.id = project_id and pr.status = 'published' and pr.visibility = 'public'
      and pr.archived_at is null and not pr.is_demo
      and c.status = 'published' and c.visibility = 'public'
      and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate
  )
  and exists (select 1 from public.partners p where p.id = partner_id and p.status = 'published' and p.visibility = 'public'));
drop policy if exists project_partners_admin on public.project_partners;
create policy project_partners_admin on public.project_partners for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin() or public.is_admin());

drop policy if exists project_publications_public on public.project_publications;
create policy project_publications_public on public.project_publications for select to anon, authenticated
  using (exists (
    select 1 from public.collaboration_projects pr
    join public.collaborations c on c.id = pr.collaboration_id
    join public.partners p on p.id = c.partner_id
    where pr.id = project_id and pr.status = 'published' and pr.visibility = 'public'
      and pr.archived_at is null and not pr.is_demo
      and c.status = 'published' and c.visibility = 'public'
      and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate
  )
  and exists (select 1 from public.publications p where p.id = publication_id and p.status = 'published'));

drop policy if exists project_publications_admin on public.project_publications;
create policy project_publications_admin on public.project_publications for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin() or public.is_admin());

drop policy if exists collaboration_media_public on public.collaboration_media_links;
create policy collaboration_media_public on public.collaboration_media_links for select to anon, authenticated
  using (
    exists (select 1 from public.content_items ci where ci.id = media_item_id and ci.status = 'published')
    and (
      (partner_id is not null and exists (select 1 from public.partners p where p.id = partner_id and p.status = 'published' and p.visibility = 'public'))
      or (collaboration_id is not null and exists (
        select 1 from public.collaborations c join public.partners p on p.id = c.partner_id
        where c.id = collaboration_id and c.status = 'published' and c.visibility = 'public'
          and c.archived_at is null and not c.is_demo
          and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate
      ))
      or (project_id is not null and exists (
        select 1 from public.collaboration_projects pr
        join public.collaborations c on c.id = pr.collaboration_id
        join public.partners p on p.id = c.partner_id
        where pr.id = project_id and pr.status = 'published' and pr.visibility = 'public'
          and pr.archived_at is null and not pr.is_demo
          and c.status = 'published' and c.visibility = 'public'
          and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate
      ))
    )
  );
drop policy if exists collaboration_media_admin on public.collaboration_media_links;
create policy collaboration_media_admin on public.collaboration_media_links for all to authenticated
  using (public.is_super_admin() or public.is_admin()) with check (public.is_super_admin() or public.is_admin());

drop policy if exists collaboration_ir_admin on public.collaboration_ir_links;
create policy collaboration_ir_admin on public.collaboration_ir_links for select to authenticated using (public.is_admin());
drop policy if exists collaboration_ir_write on public.collaboration_ir_links;
create policy collaboration_ir_write on public.collaboration_ir_links for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists timeline_public on public.partnership_timeline_events;
create policy timeline_public on public.partnership_timeline_events for select to anon, authenticated
  using (is_public and exists (select 1 from public.partners p where p.id = partner_id and p.status = 'published' and p.visibility = 'public'));
drop policy if exists timeline_admin on public.partnership_timeline_events;
create policy timeline_admin on public.partnership_timeline_events for select to authenticated using (public.is_admin());
drop policy if exists timeline_insert on public.partnership_timeline_events;
create policy timeline_insert on public.partnership_timeline_events for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and not is_public));
drop policy if exists timeline_update on public.partnership_timeline_events;
create policy timeline_update on public.partnership_timeline_events for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and not is_public));
drop policy if exists timeline_super_delete on public.partnership_timeline_events;
create policy timeline_super_delete on public.partnership_timeline_events for delete to authenticated using (public.is_super_admin());

drop policy if exists case_studies_public on public.case_studies;
create policy case_studies_public on public.case_studies for select to anon, authenticated
  using (status = 'published' and visibility = 'public' and archived_at is null and not is_demo
    and exists (select 1 from public.partners p where p.id = partner_id
      and p.status = 'published' and p.visibility = 'public' and p.archived_at is null and not p.is_demo
      and p.relationship_verified and p.disclosure_approved and p.description_accurate));
drop policy if exists case_studies_admin on public.case_studies;
create policy case_studies_admin on public.case_studies for select to authenticated using (public.is_admin());
drop policy if exists case_studies_insert on public.case_studies;
create policy case_studies_insert on public.case_studies for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft' and visibility = 'internal_only'));
drop policy if exists case_studies_update on public.case_studies;
create policy case_studies_update on public.case_studies for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review') and visibility = 'internal_only'));
drop policy if exists case_studies_super_delete on public.case_studies;
create policy case_studies_super_delete on public.case_studies for delete to authenticated using (public.is_super_admin());

drop policy if exists documents_super on public.partnership_documents;
create policy documents_super on public.partnership_documents for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists applications_super on public.partnership_applications;
create policy applications_super on public.partnership_applications for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists applications_content_triage on public.partnership_applications;
create policy applications_content_triage on public.partnership_applications for select to authenticated
  using (public.has_role('content_admin'));
drop policy if exists applications_content_update on public.partnership_applications;
create policy applications_content_update on public.partnership_applications for update to authenticated
  using (public.has_role('content_admin')) with check (public.has_role('content_admin'));

drop policy if exists application_files_super on public.partnership_application_files;
create policy application_files_super on public.partnership_application_files for select to authenticated
  using (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Audit every content, lifecycle, visibility, score and decision change.
do $$
declare t text; tables text[] := array['partner_types', 'collaboration_models', 'collaboration_areas', 'partners', 'collaborations', 'collaboration_branches', 'collaboration_platforms', 'collaboration_projects', 'project_partners', 'project_publications', 'collaboration_media_links', 'collaboration_ir_links', 'partnership_timeline_events', 'case_studies', 'partnership_documents', 'partnership_applications', 'partnership_application_files'];
begin
  foreach t in array tables loop
    execute format('drop trigger if exists %I_audit on public.%I', t, t);
    execute format('drop trigger if exists %I_audit on public.%I', t, t);
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_row()', t, t);
  end loop;
end;
$$;


-- Retention: closed partnership applications and their files are purged after 24 months.
create or replace function public.purge_closed_partnership_applications()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.partnership_applications
  where workflow_status in ('approved','declined')
    and updated_at < now() - interval '24 months';
$$;

revoke all on function public.purge_closed_partnership_applications() from public, anon, authenticated;
grant execute on function public.purge_closed_partnership_applications() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $cron$select cron.schedule('purge-closed-partnership-applications', '45 3 * * *', 'select public.purge_closed_partnership_applications()')$cron$;
  end if;
end;
$$;

-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.partner_types, public.collaboration_models, public.collaboration_areas,
  public.partners, public.collaborations, public.collaboration_branches,
  public.collaboration_platforms, public.collaboration_projects, public.project_partners,
  public.project_publications, public.collaboration_media_links, public.collaboration_ir_links,
  public.partnership_timeline_events, public.case_studies, public.partnership_documents,
  public.partnership_applications, public.partnership_application_files from anon, authenticated;

grant select on public.partner_types, public.collaboration_models, public.collaboration_areas,
  public.partners, public.collaborations, public.collaboration_branches,
  public.collaboration_platforms, public.collaboration_projects, public.project_partners,
  public.project_publications, public.collaboration_media_links,
  public.partnership_timeline_events, public.case_studies to anon, authenticated;
grant select, insert, update, delete on public.partners, public.collaborations,
  public.collaboration_branches, public.collaboration_platforms, public.collaboration_projects,
  public.project_partners, public.project_publications, public.collaboration_media_links,
  public.partnership_timeline_events, public.case_studies to authenticated;
grant select, insert, update, delete on public.partner_types, public.collaboration_models,
  public.collaboration_areas to authenticated;
grant select, insert, update, delete on public.partnership_documents to authenticated;
grant select, insert, update on public.partnership_applications to authenticated;
grant select on public.partnership_application_files to authenticated;
grant select on public.collaboration_ir_links to authenticated;
grant insert, update, delete on public.collaboration_ir_links to authenticated;

grant select on public.v_public_partners, public.v_public_collaborations,
  public.v_public_projects, public.v_public_case_studies to anon, authenticated;
grant execute on function public.next_partnership_application_reference() to service_role;

grant all on public.partner_types, public.collaboration_models, public.collaboration_areas,
  public.partners, public.collaborations, public.collaboration_branches,
  public.collaboration_platforms, public.collaboration_projects, public.project_partners,
  public.project_publications, public.collaboration_media_links, public.collaboration_ir_links,
  public.partnership_timeline_events, public.case_studies, public.partnership_documents,
  public.partnership_applications, public.partnership_application_files to service_role;
grant usage, select on sequence public.partnership_application_ref_seq to service_role;

-- ---------------------------------------------------------------------------
-- Storage: partnership documents have no anon/authenticated policy.
-- ---------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.objects') is not null then
    execute 'drop policy if exists private_documents_read on storage.objects';
    execute $p$
      create policy private_documents_read on storage.objects
      for select to authenticated
      using (
        bucket_id in ('cv-uploads', 'submissions')
        and public.is_admin()
        and not (bucket_id = 'submissions' and name like 'partnerships/%')
      )
    $p$;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Structural seed
-- ---------------------------------------------------------------------------

insert into public.partner_types (name, slug, display_order, status) values
  ('University', 'university', 1, 'published'),
  ('Research Institute', 'research-institute', 2, 'published'),
  ('Pharmaceutical Company', 'pharmaceutical-company', 3, 'published'),
  ('Agricultural Company', 'agricultural-company', 4, 'published'),
  ('Technology Company', 'technology-company', 5, 'published'),
  ('AI Company', 'ai-company', 6, 'published'),
  ('Laboratory', 'laboratory', 7, 'published'),
  ('Government Organization', 'government-organization', 8, 'published'),
  ('NGO', 'ngo', 9, 'published'),
  ('Investor', 'investor', 10, 'published'),
  ('Infrastructure Provider', 'infrastructure-provider', 11, 'published'),
  ('Enterprise', 'enterprise', 12, 'published')
on conflict (slug) do nothing;

insert into public.collaboration_models (name, slug, display_order, status) values
  ('Research Collaboration', 'research-collaboration', 1, 'published'),
  ('Scientific Collaboration', 'scientific-collaboration', 2, 'published'),
  ('Technology Integration', 'technology-integration', 3, 'published'),
  ('Platform Partnership', 'platform-partnership', 4, 'published'),
  ('AI/Model Development', 'ai-model-development', 5, 'published'),
  ('Data Collaboration', 'data-collaboration', 6, 'published'),
  ('Infrastructure Partnership', 'infrastructure-partnership', 7, 'published'),
  ('Academic Collaboration', 'academic-collaboration', 8, 'published'),
  ('Technology Transfer', 'technology-transfer', 9, 'published'),
  ('Licensing', 'licensing', 10, 'published'),
  ('Commercial Partnership', 'commercial-partnership', 11, 'published'),
  ('Strategic Partnership', 'strategic-partnership', 12, 'published')
on conflict (slug) do nothing;

insert into public.collaboration_areas (name, slug, display_order, status) values
  ('AI & Scientific Technologies', 'ai-scientific-technologies', 1, 'published'),
  ('Computational Life Sciences', 'computational-life-sciences', 2, 'published'),
  ('Drug Discovery', 'drug-discovery', 3, 'published'),
  ('Precision Medicine', 'precision-medicine', 4, 'published'),
  ('Computational Agriculture', 'computational-agriculture', 5, 'published'),
  ('Plant Biotechnology', 'plant-biotechnology', 6, 'published'),
  ('Food Systems & Food Safety', 'food-systems-food-safety', 7, 'published'),
  ('Scientific Computing', 'scientific-computing', 8, 'published'),
  ('Autonomous Laboratories', 'autonomous-laboratories', 9, 'published'),
  ('Biotechnology', 'biotechnology', 10, 'published'),
  ('Education & Scientific Training', 'education-scientific-training', 11, 'published'),
  ('Other Scientific Domains', 'other-scientific-domains', 12, 'published')
on conflict (slug) do nothing;

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('collaborations', '/collaborations', 'Collaborations & Partnerships', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select p.id, v.type, v.ord, v.data, 'published'
from public.pages p
join (values
  ('collab_hero', 1, jsonb_build_object(
    'eyebrow', 'COLLABORATIONS & PARTNERSHIPS',
    'heading', 'COLLABORATIONS & PARTNERSHIPS — Building scientific, technological and commercial collaborations that turn knowledge and innovation into real-world impact.',
    'body', 'InnovaSci collaborates around defined scientific, technological, educational and commercial objectives.',
    'primary_cta_label', 'Explore Partners',
    'primary_cta_href', '/collaborations/partners',
    'secondary_cta_label', 'Partner With InnovaSci',
    'secondary_cta_href', '/collaborations/partner-with-us'
  )),
  ('collab_why', 2, '{"heading":"WHY WE COLLABORATE","items":["Accelerate Scientific Discovery","Develop Advanced Technologies","Share Expertise","Access Specialized Infrastructure","Translate Research Into Products","Expand Market Reach","Create Long-Term Scientific Impact"]}'::jsonb),
  ('partners', 3, '{"heading":"PARTNERS"}'::jsonb),
  ('areas', 4, '{"heading":"COLLABORATION AREAS"}'::jsonb),
  ('models', 5, '{"heading":"COLLABORATION MODELS"}'::jsonb),
  ('projects', 6, '{"heading":"COLLABORATION PROJECTS"}'::jsonb),
  ('stories', 7, '{"heading":"PARTNERSHIP STORIES"}'::jsonb),
  ('ecosystem', 8, '{"heading":"PARTNERSHIP ECOSYSTEM"}'::jsonb),
  ('partner_with_us', 9, '{"heading":"PARTNER WITH INNOVASCI"}'::jsonb),
  ('contact', 10, '{"heading":"CONTACT","body":"Speak with the InnovaSci partnerships team.","cta_label":"Contact InnovaSci","cta_href":"/contact"}'::jsonb)
) as v(type, ord, data) on true
where p.slug = 'collaborations'
  and not exists (
    select 1 from public.page_sections s
    where s.page_id = p.id and s.type = v.type and s.archived_at is null
  );

insert into public.contact_routes (route_key, label, destination_email, display_order, status)
values ('partnerships', 'Partnerships', 'partnerships@innovasci.ai', 2, 'published')
on conflict (route_key) do update set destination_email = coalesce(public.contact_routes.destination_email, excluded.destination_email);

update public.contact_routes
set destination_email = coalesce(destination_email, 'media@innovasci.ai')
where route_key = 'media';
