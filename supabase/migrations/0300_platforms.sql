-- PAGE 03 — PLATFORMS. Canonical owner of the foundation's platforms table.
-- The Pipelines page references platforms by platform_id; platforms are only
-- created and edited here (CPMS).

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'platform_destination'
  ) then
    create type public.platform_destination as enum ('internal_page', 'internal_route', 'external_url');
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
      and t.typname = 'platform_type'
  ) then
    create type public.platform_type as enum (
      'scientific_discovery',
      'compute_infrastructure',
      'lab_automation',
      'model_development',
      'model_serving',
      'simulation_virtual_lab',
      'other'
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
      and t.typname = 'relationship_kind'
  ) then
    create type public.relationship_kind as enum (
      'provisions_compute',
      'consumes_models',
      'serves_models',
      'feeds_data',
      'executes_experiments',
      'uses',
      'produces_for'
    );
  end if;
end;
$$;

create table if not exists public.platform_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  description text,
  icon text,
  thumbnail_id uuid references public.media_assets(id),
  display_order int not null,
  is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create unique index if not exists platform_categories_order_uq
  on public.platform_categories(display_order) where archived_at is null;

create table if not exists public.platforms (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  acronym text,
  tagline text,
  category_id uuid references public.platform_categories(id),
  platform_type public.platform_type not null default 'other',
  short_description text,
  long_description text,
  logo_id uuid references public.media_assets(id),
  thumbnail_id uuid references public.media_assets(id),
  destination_type public.platform_destination not null default 'internal_page',
  route text check (route is null or route ~ '^/[a-z0-9/-]*[a-z0-9]$'),
  external_url text check (external_url is null or external_url ~ '^https://'),
  featured boolean not null default false,
  display_order int not null default 0,
  is_visible boolean not null default true,
  is_demo boolean not null default false,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (status <> 'published' or category_id is not null),
  check (destination_type <> 'internal_route' or route is not null),
  check (destination_type <> 'external_url' or external_url is not null)
);
create index if not exists platforms_category_idx on public.platforms(category_id, display_order);
create index if not exists platforms_search_idx on public.platforms using gin (
  to_tsvector(
    'simple',
    coalesce(name, '') || ' ' || coalesce(acronym, '') || ' ' ||
    coalesce(short_description, '') || ' ' || coalesce(tagline, '')
  )
);

create table if not exists public.platform_capabilities (
  id uuid primary key default gen_random_uuid(),
  platform_id uuid not null references public.platforms(id) on delete cascade,
  label text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft'
);
create index if not exists platform_capabilities_idx on public.platform_capabilities(platform_id, display_order);

-- LifeSynthara / AgriIntelliX domain sub-components. These are NOT platforms.
create table if not exists public.platform_components (
  id uuid primary key default gen_random_uuid(),
  parent_platform_id uuid not null references public.platforms(id) on delete cascade,
  name text not null,
  description text,
  display_order int not null default 0,
  status public.content_status not null default 'draft'
);

create table if not exists public.platform_relationships (
  id uuid primary key default gen_random_uuid(),
  from_platform_id uuid not null references public.platforms(id) on delete cascade,
  to_platform_id uuid not null references public.platforms(id) on delete cascade,
  kind public.relationship_kind not null,
  label text,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (from_platform_id, to_platform_id, kind),
  check (from_platform_id <> to_platform_id)
);
create index if not exists platform_rel_to_idx on public.platform_relationships(to_platform_id);

create table if not exists public.platform_branch_links (
  platform_id uuid not null references public.platforms(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  primary key (platform_id, branch_id)
);

create table if not exists public.platform_technology_links (
  id uuid primary key default gen_random_uuid(),
  platform_id uuid not null references public.platforms(id) on delete cascade,
  label text not null,
  url text check (url is null or url ~ '^https://'),
  display_order int not null default 0
);

create table if not exists public.platform_views (
  id bigint generated always as identity primary key,
  platform_id uuid references public.platforms(id) on delete cascade,
  day date not null default current_date,
  views int not null default 0,
  unique (platform_id, day)
);

create table if not exists public.platform_redirects (
  id uuid primary key default gen_random_uuid(),
  platform_id uuid not null references public.platforms(id) on delete cascade,
  old_slug text not null unique,
  new_slug text not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id)
);

-- ---------------------------------------------------------------------------
-- Guards
-- ---------------------------------------------------------------------------

create or replace function public.platform_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' then
    if new.category_id is null then
      raise exception 'A published platform needs a category';
    end if;
    if not exists (
      select 1 from public.platform_categories c
      where c.id = new.category_id
        and c.status = 'published'
        and c.archived_at is null
    ) then
      raise exception 'A published platform needs a published category';
    end if;
  end if;

  if tg_op = 'UPDATE' and old.status = 'published' and new.status = 'draft' then
    raise exception 'A published platform returns to review, not straight to draft';
  end if;

  return new;
end;
$$;

create or replace function public.platform_column_guard()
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
    raise exception 'System Admin cannot edit platform content'
      using errcode = '42501';
  end if;

  if v_role = 'content_admin' then
    if tg_op = 'INSERT' then
      if new.category_id is not null
         or new.platform_type <> 'other'
         or new.destination_type <> 'internal_page'
         or new.route is not null
         or new.external_url is not null
         or new.featured
         or new.display_order <> 0
         or not new.is_visible
         or new.status <> 'draft' then
        raise exception 'Content Admin may only create a draft with default routing and placement'
          using errcode = '42501';
      end if;
    else
      if new.category_id is distinct from old.category_id
         or new.slug is distinct from old.slug
         or new.platform_type is distinct from old.platform_type
         or new.destination_type is distinct from old.destination_type
         or new.route is distinct from old.route
         or new.external_url is distinct from old.external_url
         or new.featured is distinct from old.featured
         or new.display_order is distinct from old.display_order
         or new.is_visible is distinct from old.is_visible then
        raise exception 'Only a Super Admin may change category, slug, type, routing, placement or visibility'
          using errcode = '42501';
      end if;
      if new.status not in ('draft', 'in_review') then
        raise exception 'Content Admin may only keep a platform in draft or in_review'
          using errcode = '42501';
      end if;
    end if;
  end if;

  if new.status in ('approved', 'published', 'archived')
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
     and not public.is_super_admin() then
    raise exception 'Only a Super Admin may move a platform to %', new.status
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.platform_slug_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.slug is distinct from old.slug then
    if public.is_privileged() then
      return new;
    end if;
    if not public.is_super_admin() then
      raise exception 'Only a Super Admin may change a platform slug'
        using errcode = '42501';
    end if;
    if old.status = 'published' and not exists (
      select 1 from public.platform_redirects r
      where r.platform_id = old.id and r.old_slug = old.slug and r.new_slug = new.slug
    ) then
      raise exception 'A published slug needs a redirect row before it can change';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.platform_component_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_parent_slug text;
  v_normalized text := lower(regexp_replace(new.name, '[^a-zA-Z0-9]', '', 'g'));
begin
  select p.slug into v_parent_slug from public.platforms p where p.id = new.parent_platform_id;

  if v_parent_slug in ('lifesynthara', 'agriintellix')
     and v_normalized in ('modelforge', 'modelgateway') then
    raise exception 'ModelForge and ModelGateway are platforms, never sub-components of %', v_parent_slug
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create or replace function public.platform_relationship_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_sensitive boolean := new.kind in (
    'provisions_compute', 'consumes_models', 'serves_models', 'feeds_data'
  );
begin
  if new.from_platform_id = new.to_platform_id then
    raise exception 'A platform relationship cannot be a self-loop';
  end if;

  if new.status = 'published' then
    if not exists (
      select 1 from public.platforms p
      where p.id = new.from_platform_id and p.status = 'published' and p.archived_at is null
    ) or not exists (
      select 1 from public.platforms p
      where p.id = new.to_platform_id and p.status = 'published' and p.archived_at is null
    ) then
      raise exception 'Both platforms must be published before a relationship is published';
    end if;

    if v_sensitive
       and not public.is_privileged()
       and not public.has_approved_signoff('platform_relationships', new.id, 'system_admin') then
      raise exception 'A data or compute relationship needs System Admin sign-off before publishing'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists platform_categories_updated_at on public.platform_categories;
create trigger platform_categories_updated_at before update on public.platform_categories
  for each row execute function public.set_updated_at();
drop trigger if exists platforms_updated_at on public.platforms;
create trigger platforms_updated_at before update on public.platforms
  for each row execute function public.set_updated_at();
drop trigger if exists platform_relationships_updated_at on public.platform_relationships;
create trigger platform_relationships_updated_at before update on public.platform_relationships
  for each row execute function public.set_updated_at();

drop trigger if exists platforms_guard on public.platforms;
create trigger platforms_guard before insert or update on public.platforms
  for each row execute function public.platform_guard();
drop trigger if exists platforms_column_guard on public.platforms;
create trigger platforms_column_guard before insert or update on public.platforms
  for each row execute function public.platform_column_guard();
drop trigger if exists platforms_slug_immutable on public.platforms;
create trigger platforms_slug_immutable before update on public.platforms
  for each row execute function public.platform_slug_immutable();
drop trigger if exists platform_components_guard on public.platform_components;
create trigger platform_components_guard before insert or update on public.platform_components
  for each row execute function public.platform_component_guard();
drop trigger if exists platform_relationships_guard on public.platform_relationships;
create trigger platform_relationships_guard before insert or update on public.platform_relationships
  for each row execute function public.platform_relationship_guard();

drop trigger if exists platform_categories_audit on public.platform_categories;
create trigger platform_categories_audit after insert or update or delete on public.platform_categories
  for each row execute function public.audit_row();
drop trigger if exists platforms_audit on public.platforms;
create trigger platforms_audit after insert or update or delete on public.platforms
  for each row execute function public.audit_row();
drop trigger if exists platform_capabilities_audit on public.platform_capabilities;
create trigger platform_capabilities_audit after insert or update or delete on public.platform_capabilities
  for each row execute function public.audit_row();
drop trigger if exists platform_components_audit on public.platform_components;
create trigger platform_components_audit after insert or update or delete on public.platform_components
  for each row execute function public.audit_row();
drop trigger if exists platform_relationships_audit on public.platform_relationships;
create trigger platform_relationships_audit after insert or update or delete on public.platform_relationships
  for each row execute function public.audit_row();
drop trigger if exists platform_technology_links_audit on public.platform_technology_links;
create trigger platform_technology_links_audit after insert or update or delete on public.platform_technology_links
  for each row execute function public.audit_row();

drop trigger if exists platforms_revision on public.platforms;
create trigger platforms_revision after insert or update on public.platforms
  for each row execute function public.snapshot_revision();
drop trigger if exists platform_categories_revision on public.platform_categories;
create trigger platform_categories_revision after insert or update on public.platform_categories
  for each row execute function public.snapshot_revision();
drop trigger if exists platform_relationships_revision on public.platform_relationships;
create trigger platform_relationships_revision after insert or update on public.platform_relationships
  for each row execute function public.snapshot_revision();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.platform_categories enable row level security;
alter table public.platforms enable row level security;
alter table public.platform_capabilities enable row level security;
alter table public.platform_components enable row level security;
alter table public.platform_relationships enable row level security;
alter table public.platform_branch_links enable row level security;
alter table public.platform_technology_links enable row level security;
alter table public.platform_views enable row level security;
alter table public.platform_redirects enable row level security;

drop policy if exists cat_public on public.platform_categories;
create policy cat_public on public.platform_categories
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null);
drop policy if exists cat_admin_read on public.platform_categories;
create policy cat_admin_read on public.platform_categories
  for select to authenticated using (public.is_admin());
drop policy if exists cat_super_write on public.platform_categories;
create policy cat_super_write on public.platform_categories
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists plat_public on public.platforms;
create policy plat_public on public.platforms
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null and not is_demo);
drop policy if exists plat_admin_read on public.platforms;
create policy plat_admin_read on public.platforms
  for select to authenticated using (public.is_admin());
drop policy if exists plat_insert on public.platforms;
create policy plat_insert on public.platforms
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists plat_update on public.platforms;
create policy plat_update on public.platforms
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft', 'in_review')));

drop policy if exists cap_public on public.platform_capabilities;
create policy cap_public on public.platform_capabilities
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.platforms p
      where p.id = platform_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
    )
  );
drop policy if exists cap_admin_read on public.platform_capabilities;
create policy cap_admin_read on public.platform_capabilities
  for select to authenticated using (public.is_admin());
drop policy if exists cap_write on public.platform_capabilities;
create policy cap_write on public.platform_capabilities
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists cap_update on public.platform_capabilities;
create policy cap_update on public.platform_capabilities
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft', 'in_review')));

drop policy if exists comp_public on public.platform_components;
create policy comp_public on public.platform_components
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.platforms p
      where p.id = parent_platform_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
    )
  );
drop policy if exists comp_admin_read on public.platform_components;
create policy comp_admin_read on public.platform_components
  for select to authenticated using (public.is_admin());
drop policy if exists comp_write on public.platform_components;
create policy comp_write on public.platform_components
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists comp_update on public.platform_components;
create policy comp_update on public.platform_components
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft', 'in_review')));

drop policy if exists rel_public on public.platform_relationships;
create policy rel_public on public.platform_relationships
  for select to anon, authenticated
  using (
    status = 'published'
    and exists (
      select 1 from public.platforms p
      where p.id = from_platform_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
    )
    and exists (
      select 1 from public.platforms p
      where p.id = to_platform_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
    )
  );
drop policy if exists rel_admin_read on public.platform_relationships;
create policy rel_admin_read on public.platform_relationships
  for select to authenticated using (public.is_admin());
drop policy if exists rel_super_write on public.platform_relationships;
create policy rel_super_write on public.platform_relationships
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists pbl_public on public.platform_branch_links;
create policy pbl_public on public.platform_branch_links
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.platforms p
      where p.id = platform_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
    )
    and exists (
      select 1 from public.branches b
      where b.id = branch_id and b.status = 'published' and b.is_visible and b.archived_at is null
    )
  );
drop policy if exists pbl_admin_read on public.platform_branch_links;
create policy pbl_admin_read on public.platform_branch_links
  for select to authenticated using (public.is_admin());
drop policy if exists pbl_super_write on public.platform_branch_links;
create policy pbl_super_write on public.platform_branch_links
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists ptl_public on public.platform_technology_links;
create policy ptl_public on public.platform_technology_links
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.platforms p
      where p.id = platform_id and p.status = 'published' and p.is_visible
        and p.archived_at is null and not p.is_demo
    )
  );
drop policy if exists ptl_admin_read on public.platform_technology_links;
create policy ptl_admin_read on public.platform_technology_links
  for select to authenticated using (public.is_admin());
drop policy if exists ptl_super_write on public.platform_technology_links;
create policy ptl_super_write on public.platform_technology_links
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists pv_admin_read on public.platform_views;
create policy pv_admin_read on public.platform_views
  for select to authenticated using (public.is_admin());

drop policy if exists pred_admin_read on public.platform_redirects;
create policy pred_admin_read on public.platform_redirects
  for select to authenticated using (public.is_admin());
drop policy if exists pred_super_write on public.platform_redirects;
create policy pred_super_write on public.platform_redirects
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- SEO rows become public only when their owning content is published.
drop policy if exists seo_meta_public_read on public.seo_meta;
create policy seo_meta_public_read on public.seo_meta
  for select to anon, authenticated
  using (
    (content_type = 'pages' and exists (
      select 1 from public.pages p
      where p.id = content_id and p.status = 'published' and p.is_visible and p.archived_at is null
    ))
    or (content_type = 'platforms' and exists (
      select 1 from public.platforms pl
      where pl.id = content_id and pl.status = 'published' and pl.is_visible
        and pl.archived_at is null and not pl.is_demo
    ))
  );

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

revoke all on public.platform_categories, public.platforms, public.platform_capabilities,
  public.platform_components, public.platform_relationships, public.platform_branch_links,
  public.platform_technology_links, public.platform_views, public.platform_redirects
  from anon, authenticated;

grant select on public.platform_categories, public.platforms, public.platform_capabilities,
  public.platform_components, public.platform_relationships, public.platform_branch_links,
  public.platform_technology_links to anon, authenticated;
grant select on public.seo_meta to anon;

grant select, insert, update on public.platforms to authenticated;
grant select, insert, update on public.platform_capabilities, public.platform_components to authenticated;
grant select, insert, update on public.platform_categories to authenticated;
grant select, insert, update, delete on public.platform_relationships to authenticated;
grant select, insert, update, delete on public.platform_branch_links, public.platform_technology_links to authenticated;
grant select on public.platform_views to authenticated;
grant select, insert, update, delete on public.platform_redirects to authenticated;

grant all on public.platform_views to service_role;
grant select on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
