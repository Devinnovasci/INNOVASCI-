-- About Management System (AMS) — PAGE_02.
-- About-owned schema extends the foundation pages, revisions, SEO and media
-- tables. It never duplicates Branches, Platforms, Research or Collaborations.

do $$ begin
  create type public.about_section_type as enum (
    'hero','company_intro','rich_text','mission','vision','values_grid','story_timeline','what_we_build',
    'scientific_ecosystem','organization_tree','people_grid','research_teaser','technology_teaser',
    'global_presence','partnerships_teaser','impact_metrics','milestones','latest_news','cta',
    'platform_grid','technology_grid','statistics','map','logo_wall','partner_grid','image_text','video','custom_embed'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.section_audience as enum ('public','authenticated_preview');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.milestone_kind as enum ('story','milestone');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.people_group as enum (
    'leadership','scientific_leadership','engineering_leadership','research_team','operations','advisory_board'
  );
exception when duplicate_object then null; end $$;

create table if not exists public.about_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  section_type public.about_section_type not null,
  title text,
  subtitle text,
  content jsonb not null default '{}'::jsonb,
  display_order int not null,
  is_visible boolean not null default true,
  is_featured boolean not null default false,
  audience public.section_audience not null default 'public',
  publish_at timestamptz,
  unpublish_at timestamptz,
  status public.content_status not null default 'draft',
  version int not null default 1,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  constraint about_sections_order_uq unique (page_id, display_order) deferrable initially deferred,
  check (unpublish_at is null or publish_at is null or unpublish_at > publish_at)
);
create index if not exists about_sections_page_idx on public.about_sections(page_id, display_order);

create table if not exists public.about_values (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  icon text,
  display_order int not null,
  is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.about_milestones (
  id uuid primary key default gen_random_uuid(),
  kind public.milestone_kind not null default 'milestone',
  stage_label text,
  event_date date,
  date_precision text check (date_precision in ('year','month','day')),
  title text not null,
  description text,
  image_id uuid references public.media_assets(id),
  related_platform_id uuid references public.platforms(id) on delete set null,
  related_research_id uuid references public.research_projects(id) on delete set null,
  display_order int not null default 0,
  is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create index if not exists about_milestones_kind_date_idx on public.about_milestones(kind, event_date);

create table if not exists public.about_people (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  full_name text not null,
  position_title text,
  department_id uuid references public.departments(id) on delete set null,
  branch_id uuid references public.branches(id) on delete set null,
  photo_id uuid references public.media_assets(id),
  short_bio text,
  expertise text[] not null default '{}',
  research_interests text[] not null default '{}',
  links jsonb not null default '[]'::jsonb,
  consent_confirmed boolean not null default false,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.about_leadership (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.about_people(id) on delete cascade,
  group_key public.people_group not null,
  display_order int not null default 0,
  is_visible boolean not null default true,
  unique (person_id, group_key)
);

create table if not exists public.about_person_publications (
  person_id uuid references public.about_people(id) on delete cascade,
  publication_id uuid references public.publications(id) on delete cascade,
  primary key (person_id, publication_id)
);

create table if not exists public.about_presence (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in (
    'headquarters','research_location','laboratory','educational_presence','technology_operations','strategic_region'
  )),
  name text not null,
  city text,
  country text,
  lat numeric(9,6),
  lng numeric(9,6),
  officially_confirmed boolean not null default false,
  status public.content_status not null default 'draft',
  display_order int not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.about_impact_metrics (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('scientific','healthcare','agricultural','educational','technology','societal')),
  label text not null,
  value_numeric numeric,
  value_text text,
  unit text,
  as_of date not null,
  source_note text not null,
  status public.content_status not null default 'draft',
  display_order int not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.about_menu_items (
  id uuid primary key default gen_random_uuid(),
  group_label text not null,
  group_order int not null default 0,
  label text not null,
  route text not null check (route ~ '^/[a-z0-9/#_-]*$'),
  display_order int not null,
  is_visible boolean not null default true,
  unique (group_label, label, route)
);

create table if not exists public.about_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

-- Validation and workflow ---------------------------------------------------------
create or replace function public.about_section_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_host text;
  v_allowed boolean;
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.section_type = 'custom_embed' and not public.is_super_admin() then
    raise exception 'Custom HTML/Embed sections are Super Admin only' using errcode = '42501';
  end if;

  if new.section_type = 'custom_embed' then
    v_url := new.content ->> 'url';
    if v_url is null or v_url !~ '^https://' then
      raise exception 'Custom embed requires an HTTPS url' using errcode = '23514';
    end if;
    v_host := lower(split_part(split_part(v_url, '://', 2), '/', 1));
    select exists (
      select 1
      from public.about_settings s
      cross join lateral jsonb_array_elements_text(coalesce(s.value, '[]'::jsonb)) host
      where s.key = 'embed_hosts' and lower(host) = v_host
    ) into v_allowed;
    if not v_allowed then
      raise exception 'Embed host is not allow-listed' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.about_section_version()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    new.version := coalesce(old.version, 1) + 1;
  end if;
  return new;
end;
$$;

create or replace function public.about_publish_validation()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_row jsonb := to_jsonb(new);
begin
  if new.status in ('approved','published') then
    if tg_table_name = 'about_sections'
      and btrim(coalesce(v_row ->> 'title', '')) = ''
      and coalesce(v_row -> 'content', '{}'::jsonb) = '{}'::jsonb then
      raise exception 'An About section needs a title or content before publishing' using errcode = '23514';
    elsif tg_table_name = 'about_people' and coalesce((v_row ->> 'consent_confirmed')::boolean, false) is not true then
      raise exception 'A person needs consent_confirmed before publishing' using errcode = '23514';
    elsif tg_table_name = 'about_presence' and coalesce((v_row ->> 'officially_confirmed')::boolean, false) is not true then
      raise exception 'A presence needs officially_confirmed before publishing' using errcode = '23514';
    elsif tg_table_name = 'about_impact_metrics' and coalesce(btrim(v_row ->> 'source_note'), '') = '' then
      raise exception 'An impact metric needs source_note before publishing' using errcode = '23514';
    elsif tg_table_name = 'about_milestones' and v_row ->> 'kind' = 'milestone' and v_row ->> 'event_date' is null then
      raise exception 'A milestone needs event_date before publishing' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.about_person_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_link jsonb;
begin
  if jsonb_typeof(new.links) <> 'array' then
    raise exception 'Person links must be an array' using errcode = '23514';
  end if;
  for v_link in select * from jsonb_array_elements(new.links) loop
    if coalesce(v_link ->> 'url', '') !~ '^https://' then
      raise exception 'Person links must use HTTPS' using errcode = '23514';
    end if;
  end loop;
  return new;
end;
$$;

create or replace function public.about_seo_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;
  if new.content_type = 'about' and not public.is_super_admin() then
    raise exception 'About SEO is Super Admin only' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists about_sections_updated_at on public.about_sections;
create trigger about_sections_updated_at before update on public.about_sections
  for each row execute function public.set_updated_at();
drop trigger if exists about_values_updated_at on public.about_values;
create trigger about_values_updated_at before update on public.about_values
  for each row execute function public.set_updated_at();
drop trigger if exists about_milestones_updated_at on public.about_milestones;
create trigger about_milestones_updated_at before update on public.about_milestones
  for each row execute function public.set_updated_at();
drop trigger if exists about_people_updated_at on public.about_people;
create trigger about_people_updated_at before update on public.about_people
  for each row execute function public.set_updated_at();
drop trigger if exists about_presence_updated_at on public.about_presence;
create trigger about_presence_updated_at before update on public.about_presence
  for each row execute function public.set_updated_at();
drop trigger if exists about_impact_metrics_updated_at on public.about_impact_metrics;
create trigger about_impact_metrics_updated_at before update on public.about_impact_metrics
  for each row execute function public.set_updated_at();
drop trigger if exists about_settings_updated_at on public.about_settings;
create trigger about_settings_updated_at before update on public.about_settings
  for each row execute function public.set_updated_at();

drop trigger if exists about_sections_publish_guard on public.about_sections;
create trigger about_sections_publish_guard before insert or update on public.about_sections
  for each row execute function public.guard_publish_transition();
drop trigger if exists about_values_publish_guard on public.about_values;
create trigger about_values_publish_guard before insert or update on public.about_values
  for each row execute function public.guard_publish_transition();
drop trigger if exists about_milestones_publish_guard on public.about_milestones;
create trigger about_milestones_publish_guard before insert or update on public.about_milestones
  for each row execute function public.guard_publish_transition();
drop trigger if exists about_people_publish_guard on public.about_people;
create trigger about_people_publish_guard before insert or update on public.about_people
  for each row execute function public.guard_publish_transition();
drop trigger if exists about_presence_publish_guard on public.about_presence;
create trigger about_presence_publish_guard before insert or update on public.about_presence
  for each row execute function public.guard_publish_transition();
drop trigger if exists about_impact_metrics_publish_guard on public.about_impact_metrics;
create trigger about_impact_metrics_publish_guard before insert or update on public.about_impact_metrics
  for each row execute function public.guard_publish_transition();

drop trigger if exists about_sections_guard on public.about_sections;
create trigger about_sections_guard before insert or update on public.about_sections
  for each row execute function public.about_section_guard();
drop trigger if exists about_sections_version on public.about_sections;
create trigger about_sections_version before update on public.about_sections
  for each row execute function public.about_section_version();
drop trigger if exists about_sections_revision on public.about_sections;
create trigger about_sections_revision after insert or update on public.about_sections
  for each row execute function public.snapshot_revision();
drop trigger if exists about_values_revision on public.about_values;
create trigger about_values_revision after insert or update on public.about_values
  for each row execute function public.snapshot_revision();
drop trigger if exists about_milestones_revision on public.about_milestones;
create trigger about_milestones_revision after insert or update on public.about_milestones
  for each row execute function public.snapshot_revision();
drop trigger if exists about_people_revision on public.about_people;
create trigger about_people_revision after insert or update on public.about_people
  for each row execute function public.snapshot_revision();
drop trigger if exists about_presence_revision on public.about_presence;
create trigger about_presence_revision after insert or update on public.about_presence
  for each row execute function public.snapshot_revision();
drop trigger if exists about_impact_metrics_revision on public.about_impact_metrics;
create trigger about_impact_metrics_revision after insert or update on public.about_impact_metrics
  for each row execute function public.snapshot_revision();

drop trigger if exists about_sections_validation on public.about_sections;
create trigger about_sections_validation before insert or update on public.about_sections
  for each row execute function public.about_publish_validation();
drop trigger if exists about_milestones_validation on public.about_milestones;
create trigger about_milestones_validation before insert or update on public.about_milestones
  for each row execute function public.about_publish_validation();
drop trigger if exists about_people_validation on public.about_people;
create trigger about_people_validation before insert or update on public.about_people
  for each row execute function public.about_publish_validation();
drop trigger if exists about_presence_validation on public.about_presence;
create trigger about_presence_validation before insert or update on public.about_presence
  for each row execute function public.about_publish_validation();
drop trigger if exists about_impact_metrics_validation on public.about_impact_metrics;
create trigger about_impact_metrics_validation before insert or update on public.about_impact_metrics
  for each row execute function public.about_publish_validation();
drop trigger if exists about_people_guard on public.about_people;
create trigger about_people_guard before insert or update on public.about_people
  for each row execute function public.about_person_guard();

drop trigger if exists about_sections_audit on public.about_sections;
create trigger about_sections_audit after insert or update or delete on public.about_sections
  for each row execute function public.audit_row();
drop trigger if exists about_values_audit on public.about_values;
create trigger about_values_audit after insert or update or delete on public.about_values
  for each row execute function public.audit_row();
drop trigger if exists about_milestones_audit on public.about_milestones;
create trigger about_milestones_audit after insert or update or delete on public.about_milestones
  for each row execute function public.audit_row();
drop trigger if exists about_people_audit on public.about_people;
create trigger about_people_audit after insert or update or delete on public.about_people
  for each row execute function public.audit_row();
drop trigger if exists about_presence_audit on public.about_presence;
create trigger about_presence_audit after insert or update or delete on public.about_presence
  for each row execute function public.audit_row();
drop trigger if exists about_impact_metrics_audit on public.about_impact_metrics;
create trigger about_impact_metrics_audit after insert or update or delete on public.about_impact_metrics
  for each row execute function public.audit_row();
drop trigger if exists about_menu_items_audit on public.about_menu_items;
create trigger about_menu_items_audit after insert or update or delete on public.about_menu_items
  for each row execute function public.audit_row();

drop trigger if exists seo_meta_about_guard on public.seo_meta;
create trigger seo_meta_about_guard before insert or update on public.seo_meta
  for each row execute function public.about_seo_guard();

-- RLS -----------------------------------------------------------------------------
alter table public.about_sections enable row level security;
alter table public.about_values enable row level security;
alter table public.about_milestones enable row level security;
alter table public.about_people enable row level security;
alter table public.about_leadership enable row level security;
alter table public.about_person_publications enable row level security;
alter table public.about_presence enable row level security;
alter table public.about_impact_metrics enable row level security;
alter table public.about_menu_items enable row level security;
alter table public.about_settings enable row level security;

drop policy if exists about_sections_public_read on public.about_sections;
create policy about_sections_public_read on public.about_sections
  for select to anon, authenticated
  using (
    status = 'published' and is_visible and archived_at is null and audience = 'public'
    and (publish_at is null or publish_at <= now())
    and (unpublish_at is null or unpublish_at > now())
    and exists (
      select 1 from public.pages p
      where p.id = page_id and p.status = 'published' and p.is_visible and p.archived_at is null
    )
  );
drop policy if exists about_sections_admin_read on public.about_sections;
create policy about_sections_admin_read on public.about_sections
  for select to authenticated using (public.is_admin());
drop policy if exists about_sections_insert on public.about_sections;
create policy about_sections_insert on public.about_sections
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists about_sections_update on public.about_sections;
create policy about_sections_update on public.about_sections
  for update to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
drop policy if exists about_sections_delete on public.about_sections;
create policy about_sections_delete on public.about_sections
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_values_public_read on public.about_values;
create policy about_values_public_read on public.about_values
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null);
drop policy if exists about_values_admin_read on public.about_values;
create policy about_values_admin_read on public.about_values
  for select to authenticated using (public.is_admin());
drop policy if exists about_values_insert on public.about_values;
create policy about_values_insert on public.about_values
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists about_values_update on public.about_values;
create policy about_values_update on public.about_values
  for update to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
drop policy if exists about_values_delete on public.about_values;
create policy about_values_delete on public.about_values
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_milestones_public_read on public.about_milestones;
create policy about_milestones_public_read on public.about_milestones
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null);
drop policy if exists about_milestones_admin_read on public.about_milestones;
create policy about_milestones_admin_read on public.about_milestones
  for select to authenticated using (public.is_admin());
drop policy if exists about_milestones_insert on public.about_milestones;
create policy about_milestones_insert on public.about_milestones
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists about_milestones_update on public.about_milestones;
create policy about_milestones_update on public.about_milestones
  for update to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
drop policy if exists about_milestones_delete on public.about_milestones;
create policy about_milestones_delete on public.about_milestones
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_people_public_read on public.about_people;
create policy about_people_public_read on public.about_people
  for select to anon, authenticated
  using (status = 'published' and archived_at is null and consent_confirmed);
drop policy if exists about_people_admin_read on public.about_people;
create policy about_people_admin_read on public.about_people
  for select to authenticated using (public.is_admin());
drop policy if exists about_people_insert on public.about_people;
create policy about_people_insert on public.about_people
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists about_people_update on public.about_people;
create policy about_people_update on public.about_people
  for update to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
drop policy if exists about_people_delete on public.about_people;
create policy about_people_delete on public.about_people
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_leadership_public_read on public.about_leadership;
create policy about_leadership_public_read on public.about_leadership
  for select to anon, authenticated
  using (
    is_visible and exists (
      select 1 from public.about_people p
      where p.id = person_id and p.status = 'published' and p.archived_at is null and p.consent_confirmed
    )
  );
drop policy if exists about_leadership_admin_read on public.about_leadership;
create policy about_leadership_admin_read on public.about_leadership
  for select to authenticated using (public.is_admin());
drop policy if exists about_leadership_insert on public.about_leadership;
create policy about_leadership_insert on public.about_leadership
  for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists about_leadership_update on public.about_leadership;
create policy about_leadership_update on public.about_leadership
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists about_leadership_delete on public.about_leadership;
create policy about_leadership_delete on public.about_leadership
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_person_publications_public_read on public.about_person_publications;
create policy about_person_publications_public_read on public.about_person_publications
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.about_people p
      where p.id = person_id and p.status = 'published' and p.archived_at is null and p.consent_confirmed
    )
  );
drop policy if exists about_person_publications_admin_read on public.about_person_publications;
create policy about_person_publications_admin_read on public.about_person_publications
  for select to authenticated using (public.is_admin());
drop policy if exists about_person_publications_insert on public.about_person_publications;
create policy about_person_publications_insert on public.about_person_publications
  for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists about_person_publications_update on public.about_person_publications;
create policy about_person_publications_update on public.about_person_publications
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists about_person_publications_delete on public.about_person_publications;
create policy about_person_publications_delete on public.about_person_publications
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_presence_public_read on public.about_presence;
create policy about_presence_public_read on public.about_presence
  for select to anon, authenticated
  using (status = 'published' and archived_at is null and officially_confirmed);
drop policy if exists about_presence_admin_read on public.about_presence;
create policy about_presence_admin_read on public.about_presence
  for select to authenticated using (public.is_admin());
drop policy if exists about_presence_insert on public.about_presence;
create policy about_presence_insert on public.about_presence
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists about_presence_update on public.about_presence;
create policy about_presence_update on public.about_presence
  for update to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
drop policy if exists about_presence_delete on public.about_presence;
create policy about_presence_delete on public.about_presence
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_impact_metrics_public_read on public.about_impact_metrics;
create policy about_impact_metrics_public_read on public.about_impact_metrics
  for select to anon, authenticated
  using (status = 'published' and archived_at is null);
drop policy if exists about_impact_metrics_admin_read on public.about_impact_metrics;
create policy about_impact_metrics_admin_read on public.about_impact_metrics
  for select to authenticated using (public.is_admin());
drop policy if exists about_impact_metrics_insert on public.about_impact_metrics;
create policy about_impact_metrics_insert on public.about_impact_metrics
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists about_impact_metrics_update on public.about_impact_metrics;
create policy about_impact_metrics_update on public.about_impact_metrics
  for update to authenticated
  using (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft','in_review')));
drop policy if exists about_impact_metrics_delete on public.about_impact_metrics;
create policy about_impact_metrics_delete on public.about_impact_metrics
  for delete to authenticated using (public.is_super_admin());

drop policy if exists about_menu_items_public_read on public.about_menu_items;
create policy about_menu_items_public_read on public.about_menu_items
  for select to anon, authenticated using (is_visible);
drop policy if exists about_menu_items_admin_read on public.about_menu_items;
create policy about_menu_items_admin_read on public.about_menu_items
  for select to authenticated using (public.is_admin());
drop policy if exists about_menu_items_super_write on public.about_menu_items;
create policy about_menu_items_super_write on public.about_menu_items
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists about_settings_admin_read on public.about_settings;
create policy about_settings_admin_read on public.about_settings
  for select to authenticated using (public.is_reviewer());
drop policy if exists about_settings_admin_write on public.about_settings;
create policy about_settings_admin_write on public.about_settings
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- About SEO is public; all other SEO rows keep the foundation policies.
drop policy if exists about_seo_public_read on public.seo_meta;
create policy about_seo_public_read on public.seo_meta
  for select to anon, authenticated using (content_type = 'about');

-- Grants --------------------------------------------------------------------------
grant select on public.about_sections, public.about_values, public.about_milestones,
  public.about_people, public.about_leadership, public.about_person_publications,
  public.about_presence, public.about_impact_metrics, public.about_menu_items
  to anon, authenticated;
grant select, insert, update, delete on public.about_sections, public.about_values,
  public.about_milestones, public.about_people, public.about_leadership,
  public.about_person_publications, public.about_presence,
  public.about_impact_metrics, public.about_menu_items
  to authenticated;
grant select, insert, update, delete on public.about_sections, public.about_values,
  public.about_milestones, public.about_people, public.about_leadership,
  public.about_person_publications, public.about_presence,
  public.about_impact_metrics, public.about_menu_items, public.about_settings
  to service_role;
grant select, insert, update on public.about_settings to authenticated;

-- Scheduled publishing. Public visibility is also time-filtered by RLS, so a
-- missed cron run can never expose a section before publish_at or after
-- unpublish_at. The job only advances approved sections to published.
create or replace function public.publish_scheduled_about_sections()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.about_sections
  set status = 'published'
  where status = 'approved'
    and publish_at is not null
    and publish_at <= now()
    and (unpublish_at is null or unpublish_at > now())
    and archived_at is null;
end;
$$;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    execute 'create extension if not exists pg_cron with schema extensions';
    execute $cron$
      select cron.schedule(
        'publish_scheduled_about_sections',
        '* * * * *',
        'select public.publish_scheduled_about_sections()'
      )
    $cron$;
  end if;
exception when others then
  raise notice 'pg_cron schedule skipped: %', sqlerrm;
end;
$$;
