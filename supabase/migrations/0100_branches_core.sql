-- Branches core tables (foundation §6). PAGE_05 owns the full BPMS module and
-- extends these tables; the canonical column shape is kept identical so that
-- platform_branch_links can reference branches before PAGE_05 ships.

create type public.branch_entity_type as enum ('BRANCH', 'INSTITUTE', 'PLATFORM', 'DIVISION');
create type public.branch_destination as enum ('INTERNAL', 'EXTERNAL');
create type public.launch_behavior as enum ('same_tab', 'new_tab');

create table public.branch_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  tagline text,
  description text,
  display_order int not null,
  is_visible boolean not null default true,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create unique index branch_categories_order_uq
  on public.branch_categories(display_order) where archived_at is null;

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  short_name text,
  category_id uuid references public.branch_categories(id),
  entity_type public.branch_entity_type not null,
  destination_type public.branch_destination not null,
  internal_route text check (internal_route is null or internal_route ~ '^/[a-z0-9/-]*[a-z0-9]$'),
  external_url text check (external_url is null or external_url ~ '^https://'),
  launch_behavior public.launch_behavior not null default 'same_tab',
  logo_id uuid references public.media_assets(id),
  thumbnail_id uuid references public.media_assets(id),
  tagline text,
  short_description text,
  long_description text,
  key_focus text[] not null default '{}',
  cta_label text,
  featured boolean not null default false,
  display_order int not null default 0,
  is_visible boolean not null default true,
  is_demo boolean not null default false,
  external_url_checked_at timestamptz,
  external_url_ok boolean,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  check (status <> 'published' or category_id is not null),
  check (destination_type <> 'INTERNAL' or (internal_route is not null and external_url is null)),
  check (destination_type <> 'EXTERNAL' or (external_url is not null and internal_route is null))
);
create index branches_category_idx on public.branches(category_id, display_order) where archived_at is null;
create index branches_status_idx on public.branches(status, is_visible);

create trigger branch_categories_updated_at before update on public.branch_categories
  for each row execute function public.set_updated_at();
create trigger branches_updated_at before update on public.branches
  for each row execute function public.set_updated_at();
create trigger branch_categories_audit after insert or update or delete on public.branch_categories
  for each row execute function public.audit_row();
create trigger branches_audit after insert or update or delete on public.branches
  for each row execute function public.audit_row();

alter table public.branch_categories enable row level security;
alter table public.branches enable row level security;

create policy branch_categories_public_read on public.branch_categories
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null);
create policy branch_categories_admin_read on public.branch_categories
  for select to authenticated using (public.is_admin());
create policy branch_categories_super_write on public.branch_categories
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy branches_public_read on public.branches
  for select to anon, authenticated
  using (
    status = 'published' and is_visible and archived_at is null and not is_demo
    and exists (
      select 1 from public.branch_categories c
      where c.id = category_id and c.status = 'published'
    )
  );
create policy branches_admin_read on public.branches
  for select to authenticated using (public.is_admin());
create policy branches_super_insert on public.branches
  for insert to authenticated with check (public.is_super_admin());
create policy branches_update on public.branches
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft', 'in_review')));

grant select on public.branch_categories, public.branches to anon, authenticated;
grant select, insert, update on public.branch_categories, public.branches to authenticated;
