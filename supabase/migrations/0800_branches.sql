-- PAGE_05 Branches: routes registry, branch assets, privacy-safe events, guards,
-- public read view and the canonical Branches seed is in supabase/seed.sql.
-- The base branch_categories/branches tables are owned by 0100_branches_core.sql.

-- 0802 owns the branch sub-site tables, but partially migrated environments
-- can reach this file before it. Keep the department table available here;
-- 0802 uses IF NOT EXISTS for the same definition.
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

create table if not exists public.routes_registry (
  route text primary key check (route ~ '^/[a-z0-9/-]*[a-z0-9]$'),
  label text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.branch_media (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references public.branches(id) on delete cascade,
  media_id uuid not null references public.media_assets(id),
  kind text not null check (kind in ('brand_asset', 'gallery')),
  display_order int not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id)
);
create index if not exists branch_media_branch_idx on public.branch_media(branch_id, kind, display_order);

create table if not exists public.branch_events (
  id bigint generated always as identity primary key,
  branch_id uuid not null references public.branches(id) on delete cascade,
  day date not null default current_date,
  event text not null check (event in ('view', 'click', 'external_redirect')),
  count int not null default 0,
  unique (branch_id, day, event)
);
create index if not exists branch_events_day_idx on public.branch_events(day desc, event);

-- Draft external entities have no URL until a Super Admin enters one; publishing
-- still requires an HTTPS URL. This keeps the structural seed URL-free.
alter table public.branches drop constraint if exists branches_check2;
alter table public.branches drop constraint if exists branches_external_destination_check;
alter table public.branches drop constraint if exists branches_external_destination_check;
alter table public.branches add constraint branches_external_destination_check check (
  destination_type <> 'EXTERNAL'
  or (internal_route is null and (external_url is null or external_url ~ '^https://'))
);

-- An explicit override is required to publish an INTERNAL entity whose route is
-- not deployed yet. The guard records that decision in audit_log.
alter table public.branches
  add column if not exists route_override boolean not null default false,
  add column if not exists route_override_reason text,
  add column if not exists external_url_confirmed boolean not null default false,
  add column if not exists external_url_confirmed_reason text;

drop trigger if exists routes_registry_updated_at on public.routes_registry;
create trigger routes_registry_updated_at before update on public.routes_registry
  for each row execute function public.set_updated_at();
drop trigger if exists branch_media_audit on public.branch_media;
create trigger branch_media_audit after insert or update or delete on public.branch_media
  for each row execute function public.audit_row();
drop trigger if exists branch_categories_revision on public.branch_categories;
create trigger branch_categories_revision after insert or update on public.branch_categories
  for each row execute function public.snapshot_revision();
drop trigger if exists branches_revision on public.branches;
create trigger branches_revision after insert or update on public.branches
  for each row execute function public.snapshot_revision();

alter table public.routes_registry enable row level security;
alter table public.branch_media enable row level security;
alter table public.branch_events enable row level security;

drop policy if exists routes_registry_public_read on public.routes_registry;
create policy routes_registry_public_read on public.routes_registry
  for select to anon, authenticated using (is_active);
drop policy if exists routes_registry_admin_read on public.routes_registry;
create policy routes_registry_admin_read on public.routes_registry
  for select to authenticated using (public.is_admin());
drop policy if exists routes_registry_super_write on public.routes_registry;
create policy routes_registry_super_write on public.routes_registry
  for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists branch_media_public_read on public.branch_media;
create policy branch_media_public_read on public.branch_media
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.branches b
      join public.branch_categories c on c.id = b.category_id
      where b.id = branch_id
        and b.status = 'published' and b.is_visible and b.archived_at is null and not b.is_demo
        and c.status = 'published' and c.is_visible and c.archived_at is null
    )
  );
drop policy if exists branch_media_admin_read on public.branch_media;
create policy branch_media_admin_read on public.branch_media
  for select to authenticated using (public.is_admin());
drop policy if exists branch_media_write on public.branch_media;
create policy branch_media_write on public.branch_media
  for all to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists branch_events_admin_read on public.branch_events;
create policy branch_events_admin_read on public.branch_events
  for select to authenticated using (public.is_admin());

-- The public surface is a single read. security_invoker keeps RLS in force.
do $$
begin
  if to_regclass('public.v_public_branches') is null then
    execute $view$
create view public.v_public_branches
with (security_invoker = true, security_barrier = true)
as
select
  b.id,
  b.slug,
  b.name,
  b.short_name,
  b.category_id,
  c.slug as category_slug,
  c.name as category_name,
  c.tagline as category_tagline,
  c.description as category_description,
  c.display_order as category_display_order,
  b.entity_type,
  b.destination_type,
  b.internal_route,
  b.external_url,
  b.launch_behavior,
  b.logo_id,
  b.thumbnail_id,
  logo.bucket as logo_bucket,
  logo.path as logo_path,
  logo.alt_text as logo_alt,
  thumb.bucket as thumbnail_bucket,
  thumb.path as thumbnail_path,
  thumb.alt_text as thumbnail_alt,
  b.tagline,
  b.short_description,
  b.key_focus,
  b.cta_label,
  b.featured,
  b.display_order,
  b.status,
  b.updated_at
from public.branches b
join public.branch_categories c on c.id = b.category_id
left join public.media_assets logo on logo.id = b.logo_id
left join public.media_assets thumb on thumb.id = b.thumbnail_id
where b.status = 'published'
  and b.is_visible
  and b.archived_at is null
  and not b.is_demo
  and c.status = 'published'
  and c.is_visible
  and c.archived_at is null;
    $view$;
  end if;
end;
$$;

create or replace function public.branch_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  category_status public.content_status;
  route_exists boolean;
begin
  if public.is_privileged() then
    return new;
  end if;

  if lower(new.slug) in ('iscf', 'labsynape')
     or lower(coalesce(new.short_name, '')) in ('iscf', 'labsynape') then
    raise exception 'ISCF and LabSynape are platforms, never branches'
      using errcode = '23514';
  end if;

  if new.external_url is not null and new.external_url !~ '^https://' then
    raise exception 'External branch URLs must use HTTPS'
      using errcode = '23514';
  end if;

  if tg_op = 'UPDATE' and old.status = 'published' and new.slug is distinct from old.slug then
    raise exception 'A published branch slug is immutable'
      using errcode = '42501';
  end if;

  if new.status = 'published' then
    select c.status into category_status
    from public.branch_categories c
    where c.id = new.category_id;

    if category_status is distinct from 'published' then
      raise exception 'A branch can only be published inside a published category'
        using errcode = '23514';
    end if;

    if new.destination_type = 'EXTERNAL' and new.external_url is null then
      raise exception 'An external branch needs an HTTPS URL before publication'
        using errcode = '23514';
    end if;

    if new.destination_type = 'EXTERNAL' and new.external_url is not null
       and new.external_url_ok is not true
       and (tg_op = 'INSERT' or old.status is distinct from 'published'
            or old.external_url is distinct from new.external_url) then
      if not new.external_url_confirmed then
        raise exception 'Validate the external URL or confirm publication with an audit reason'
          using errcode = '23514';
      end if;
      insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
      values (
        auth.uid(), public.current_app_role()::text, 'external_url_override', 'branches', new.id::text,
        jsonb_build_object('external_url', new.external_url, 'reason', new.external_url_confirmed_reason)
      );
    end if;

    if new.destination_type = 'INTERNAL' then
      select exists (
        select 1 from public.routes_registry r
        where r.route = new.internal_route and r.is_active
      ) into route_exists;

      if not route_exists and not new.route_override then
        raise exception 'Internal route % is not registered; a Super Admin override is required', new.internal_route
          using errcode = '23514';
      end if;

      if not route_exists and new.route_override then
        if tg_op = 'INSERT' or old.status is distinct from 'published'
           or old.internal_route is distinct from new.internal_route then
          insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
          values (
            auth.uid(), public.current_app_role()::text, 'route_override', 'branches', new.id::text,
            jsonb_build_object('internal_route', new.internal_route, 'reason', new.route_override_reason)
          );
        end if;
      end if;
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.branch_columns_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_privileged() or public.is_super_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    raise exception 'Only a Super Admin may create branch entities'
      using errcode = '42501';
  end if;

  if new.category_id is distinct from old.category_id
     or new.slug is distinct from old.slug
     or new.entity_type is distinct from old.entity_type
     or new.destination_type is distinct from old.destination_type
     or new.internal_route is distinct from old.internal_route
     or new.external_url is distinct from old.external_url
     or new.launch_behavior is distinct from old.launch_behavior
     or new.featured is distinct from old.featured
     or new.display_order is distinct from old.display_order
     or new.is_visible is distinct from old.is_visible
     or new.route_override is distinct from old.route_override
     or new.route_override_reason is distinct from old.route_override_reason
     or new.external_url_confirmed is distinct from old.external_url_confirmed
     or new.external_url_confirmed_reason is distinct from old.external_url_confirmed_reason then
    raise exception 'Only a Super Admin may change branch routing, category, visibility or ordering'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status and new.status not in ('draft', 'in_review') then
    raise exception 'Only a Super Admin may publish, approve or archive a branch'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists branches_guard on public.branches;
create trigger branches_guard before insert or update on public.branches
  for each row execute function public.branch_guard();
drop trigger if exists branches_columns_guard on public.branches;
create trigger branches_columns_guard before insert or update on public.branches
  for each row execute function public.branch_columns_guard();

create or replace function public.increment_branch_event(p_branch_id uuid, p_event text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_event not in ('view', 'click', 'external_redirect') then
    raise exception 'Unknown branch event';
  end if;

  if not exists (
    select 1 from public.branches b
    join public.branch_categories c on c.id = b.category_id
    where b.id = p_branch_id
      and b.status = 'published' and b.is_visible and b.archived_at is null and not b.is_demo
      and c.status = 'published' and c.is_visible and c.archived_at is null
  ) then
    raise exception 'Branch is not public';
  end if;

  insert into public.branch_events (branch_id, day, event, count)
  values (p_branch_id, current_date, p_event, 1)
  on conflict (branch_id, day, event)
  do update set count = branch_events.count + 1;
end;
$$;

revoke all on function public.increment_branch_event(uuid, text) from public, anon, authenticated;
grant execute on function public.increment_branch_event(uuid, text) to service_role;

grant select on public.routes_registry, public.branch_media, public.branch_events,
  public.v_public_branches to anon, authenticated;
grant select, insert, update, delete on public.routes_registry, public.branch_media to authenticated;
grant select on public.branch_events to authenticated;

grant all on public.branch_categories, public.branches, public.branch_media,
  public.branch_events to service_role;
grant select on public.v_public_branches to service_role;
grant usage, select on all sequences in schema public to service_role;
