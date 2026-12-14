-- BRANCH_05/06: independent platforms can launch in an honest
-- "launching_soon" state before the owner supplies a verified HTTPS URL.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'branch_launch_status'
  ) then
    create type public.branch_launch_status as enum ('launching_soon', 'live');
  end if;
end;
$$;

alter table public.branches
  add column if not exists launch_status public.branch_launch_status not null default 'launching_soon',
  add column if not exists launch_date date;

update public.branches
set launch_status = 'live'
where destination_type = 'INTERNAL';

alter table public.branches drop constraint if exists branches_external_destination_check;
alter table public.branches drop constraint if exists branches_live_external_url_check;
alter table public.branches
  add constraint branches_external_destination_check check (
    destination_type <> 'EXTERNAL' or internal_route is null
  ),
  add constraint branches_live_external_url_check check (
    status <> 'published'
    or launch_status <> 'live'
    or destination_type <> 'EXTERNAL'
    or external_url is not null
  );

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

  if new.destination_type = 'EXTERNAL' and new.launch_status = 'live'
     and new.external_url is null then
    raise exception 'A live external branch needs an HTTPS URL'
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

    if new.destination_type = 'EXTERNAL' and new.launch_status = 'live'
       and new.external_url is not null
       and new.external_url_ok is not true
       and (tg_op = 'INSERT' or old.status is distinct from 'published'
            or old.external_url is distinct from new.external_url
            or old.launch_status is distinct from new.launch_status) then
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
     or new.launch_status is distinct from old.launch_status
     or new.launch_date is distinct from old.launch_date
     or new.featured is distinct from old.featured
     or new.display_order is distinct from old.display_order
     or new.is_visible is distinct from old.is_visible
     or new.route_override is distinct from old.route_override
     or new.route_override_reason is distinct from old.route_override_reason
     or new.external_url_confirmed is distinct from old.external_url_confirmed
     or new.external_url_confirmed_reason is distinct from old.external_url_confirmed_reason then
    raise exception 'Only a Super Admin may change branch routing, category, visibility, launch state or ordering'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status and new.status not in ('draft', 'in_review') then
    raise exception 'Only a Super Admin may publish, approve or archive a branch'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace view public.v_public_branches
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
  b.updated_at,
  b.launch_status,
  b.launch_date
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

grant select on public.v_public_branches to service_role;
