-- InnovaSci AI Labs — shared foundation data layer.
-- Owner of: roles, profiles, pages/page_sections, revisions, approvals, media,
-- audit log, SEO, contact routing, form submissions and the role helpers.
-- Page prompts extend this file; they do not redefine these objects.

do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'app_role'
  ) then
    create type public.app_role as enum ('super_admin', 'system_admin', 'content_admin');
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
      and t.typname = 'content_status'
  ) then
    create type public.content_status as enum ('draft', 'in_review', 'approved', 'published', 'archived');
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
      and t.typname = 'approval_status'
  ) then
    create type public.approval_status as enum ('pending', 'approved', 'rejected', 'revoked');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles & role helpers
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role public.app_role,
  mfa_enrolled boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.profiles.role is
  'Assigned by a Super Admin only. NULL means the account has no admin access.';

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when auth.jwt() #>> '{app_metadata,app_role}' in ('super_admin', 'system_admin', 'content_admin')
      then (auth.jwt() #>> '{app_metadata,app_role}')::public.app_role
    else (select p.role from public.profiles p where p.id = auth.uid())
  end;
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.current_app_role() = 'super_admin'::public.app_role;
$$;

-- Any admin role. Content Admin needs read access to its own drafts.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.current_app_role() in (
    'super_admin'::public.app_role,
    'system_admin'::public.app_role,
    'content_admin'::public.app_role
  );
$$;

-- Review/operational roles (no content-admin access to audit or submissions).
create or replace function public.is_reviewer()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.current_app_role() in ('super_admin'::public.app_role, 'system_admin'::public.app_role);
$$;

create or replace function public.has_role(required text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_app_role()::text = required, false);
$$;

create or replace function public.is_service_role()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.role(), '') = 'service_role';
$$;

-- True only for trusted server-side connections (service role, migrations,
-- direct database ownership). A signed-in user without a role is NOT privileged.
create or replace function public.is_privileged()
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.is_service_role()
     or (auth.uid() is null and current_user::text not in ('anon', 'authenticated'));
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Mirrors profiles.role into app_metadata.app_role for the Auth access token hook.
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  claims jsonb := coalesce(event -> 'claims', '{}'::jsonb);
  user_role public.app_role;
begin
  select p.role into user_role from public.profiles p where p.id = (event ->> 'user_id')::uuid;
  if user_role is not null then
    claims := jsonb_set(claims, '{app_metadata,app_role}', to_jsonb(user_role::text), true);
  end if;
  return jsonb_set(event, '{claims}', claims, true);
end;
$$;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then
    execute 'grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin';
  end if;
end;
$$;

revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.email))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Media, pages, sections, SEO
-- ---------------------------------------------------------------------------

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  bucket text not null default 'public-media',
  path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  alt_text text,
  width int,
  height int,
  is_public boolean not null default false,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (bucket, path)
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  route text not null unique check (route ~ '^/[a-z0-9/-]*[a-z0-9]$'),
  title text not null,
  status public.content_status not null default 'draft',
  is_visible boolean not null default true,
  published_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

create table if not exists public.page_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  type text not null,
  position int not null default 0,
  data jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create unique index if not exists page_sections_position_uq
  on public.page_sections(page_id, position) where archived_at is null;

create table if not exists public.seo_meta (
  id uuid primary key default gen_random_uuid(),
  content_type text not null,
  content_id uuid not null,
  title text,
  description text,
  og_image_id uuid references public.media_assets(id),
  canonical_path text,
  json_ld jsonb,
  noindex boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id),
  unique (content_type, content_id)
);

-- ---------------------------------------------------------------------------
-- Workflow: revisions, approvals, audit
-- ---------------------------------------------------------------------------

create table if not exists public.content_revisions (
  id bigint generated always as identity primary key,
  content_type text not null,
  content_id uuid not null,
  change_kind text not null default 'update',
  snapshot jsonb not null,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists content_revisions_target_idx
  on public.content_revisions(content_type, content_id, created_at desc);

create table if not exists public.publish_approvals (
  id uuid primary key default gen_random_uuid(),
  content_type text not null,
  content_id uuid not null,
  required_signoff_role public.app_role not null,
  status public.approval_status not null default 'pending',
  requested_by uuid references public.profiles(id),
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (content_type, content_id, required_signoff_role)
);
create index if not exists publish_approvals_queue_idx
  on public.publish_approvals(status, required_signoff_role, created_at);

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid,
  actor_role text,
  action text not null,
  table_name text not null,
  row_id text,
  diff jsonb,
  at timestamptz not null default now()
);
create index if not exists audit_log_at_idx on public.audit_log(at desc);
create index if not exists audit_log_target_idx on public.audit_log(table_name, row_id, at desc);

-- ---------------------------------------------------------------------------
-- Contact routing and submissions (foundation surface; PAGE_12 extends)
-- ---------------------------------------------------------------------------

create table if not exists public.contact_routes (
  id uuid primary key default gen_random_uuid(),
  route_key text not null unique check (route_key ~ '^[a-z0-9_]+$'),
  label text not null,
  label_public boolean not null default true,
  destination_email text check (destination_email is null or destination_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  cc_emails text[] not null default '{}',
  default_priority text not null default 'normal' check (default_priority in ('low', 'normal', 'high', 'urgent')),
  is_default boolean not null default false,
  is_active boolean not null default true,
  display_order int not null default 0,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create unique index if not exists contact_routes_one_default on public.contact_routes((true)) where is_default;

create table if not exists public.form_submissions (
  id uuid primary key default gen_random_uuid(),
  form_type text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'received' check (status in ('received', 'routed', 'replied', 'closed', 'spam')),
  turnstile_ok boolean not null default false,
  source_path text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Generic workflow triggers
-- ---------------------------------------------------------------------------

create or replace function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row_id text;
  v_diff jsonb;
begin
  if tg_op = 'DELETE' then
    v_row_id := coalesce(to_jsonb(old)->>'id', md5(to_jsonb(old)::text));
    v_diff := jsonb_build_object('old', to_jsonb(old));
  elsif tg_op = 'UPDATE' then
    v_row_id := coalesce(to_jsonb(new)->>'id', md5(to_jsonb(new)::text));
    v_diff := jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new));
  else
    v_row_id := coalesce(to_jsonb(new)->>'id', md5(to_jsonb(new)::text));
    v_diff := jsonb_build_object('new', to_jsonb(new));
  end if;

  insert into public.audit_log (actor, actor_role, action, table_name, row_id, diff)
  values (auth.uid(), public.current_app_role()::text, tg_op, tg_table_name, v_row_id, v_diff);

  return null;
end;
$$;

create or replace function public.snapshot_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb;
begin
  if tg_op = 'DELETE' then
    v_row := to_jsonb(old);
  else
    v_row := to_jsonb(new);
  end if;

  insert into public.content_revisions (content_type, content_id, change_kind, snapshot, created_by)
  values (tg_table_name, (v_row ->> 'id')::uuid, lower(tg_op), v_row, auth.uid());

  return null;
end;
$$;

create or replace function public.block_append_only_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only';
end;
$$;

drop trigger if exists audit_log_append_only on public.audit_log;
create trigger audit_log_append_only
  before update or delete on public.audit_log
  for each row execute function public.block_append_only_mutation();

-- Publishing/archiving is a Super Admin decision for every content type.
create or replace function public.guard_publish_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.status in ('approved', 'published', 'archived')
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
     and not public.is_super_admin() then
    raise exception 'Only a Super Admin may move content to %', new.status
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.guard_media_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if tg_op = 'UPDATE' and not public.is_super_admin() then
    if new.is_public is distinct from old.is_public
       or new.bucket is distinct from old.bucket
       or new.path is distinct from old.path then
      raise exception 'Only a Super Admin may change media visibility, bucket or path'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.guard_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if public.is_privileged() then
    return new;
  end if;

  if new.role is distinct from old.role and not public.is_super_admin() then
    raise exception 'Only a Super Admin may change a profile role'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.guard_approval()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  approver_role public.app_role;
begin
  if new.status = 'approved' then
    if new.approved_by is null then
      raise exception 'An approval needs approved_by';
    end if;
    if new.requested_by is not null and new.approved_by = new.requested_by then
      raise exception 'Second-role sign-off cannot be the requester';
    end if;

    select p.role into approver_role from public.profiles p where p.id = new.approved_by;
    if approver_role is distinct from new.required_signoff_role then
      raise exception 'Approver must hold the required sign-off role (%)', new.required_signoff_role;
    end if;

    new.approved_at := coalesce(new.approved_at, now());
  else
    new.approved_by := null;
    new.approved_at := null;
  end if;

  return new;
end;
$$;

create or replace function public.has_approved_signoff(p_content_type text, p_content_id uuid, p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.publish_approvals a
    where a.content_type = p_content_type
      and a.content_id = p_content_id
      and a.required_signoff_role = p_role
      and a.status = 'approved'
      and a.approved_at is not null
  );
$$;

-- Triggers: workflow/audit
drop trigger if exists pages_publish_guard on public.pages;
create trigger pages_publish_guard
  before insert or update on public.pages
  for each row execute function public.guard_publish_transition();
drop trigger if exists page_sections_publish_guard on public.page_sections;
create trigger page_sections_publish_guard
  before insert or update on public.page_sections
  for each row execute function public.guard_publish_transition();
drop trigger if exists media_assets_column_guard on public.media_assets;
create trigger media_assets_column_guard
  before update on public.media_assets
  for each row execute function public.guard_media_columns();
drop trigger if exists profiles_role_guard on public.profiles;
create trigger profiles_role_guard
  before update on public.profiles
  for each row execute function public.guard_profile_role();
drop trigger if exists publish_approvals_guard on public.publish_approvals;
create trigger publish_approvals_guard
  before insert or update on public.publish_approvals
  for each row execute function public.guard_approval();

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists pages_updated_at on public.pages;
create trigger pages_updated_at before update on public.pages
  for each row execute function public.set_updated_at();
drop trigger if exists page_sections_updated_at on public.page_sections;
create trigger page_sections_updated_at before update on public.page_sections
  for each row execute function public.set_updated_at();
drop trigger if exists media_assets_updated_at on public.media_assets;
create trigger media_assets_updated_at before update on public.media_assets
  for each row execute function public.set_updated_at();
drop trigger if exists seo_meta_updated_at on public.seo_meta;
create trigger seo_meta_updated_at before update on public.seo_meta
  for each row execute function public.set_updated_at();
drop trigger if exists publish_approvals_updated_at on public.publish_approvals;
create trigger publish_approvals_updated_at before update on public.publish_approvals
  for each row execute function public.set_updated_at();
drop trigger if exists contact_routes_updated_at on public.contact_routes;
create trigger contact_routes_updated_at before update on public.contact_routes
  for each row execute function public.set_updated_at();

drop trigger if exists pages_audit on public.pages;
create trigger pages_audit after insert or update or delete on public.pages
  for each row execute function public.audit_row();
drop trigger if exists page_sections_audit on public.page_sections;
create trigger page_sections_audit after insert or update or delete on public.page_sections
  for each row execute function public.audit_row();
drop trigger if exists media_assets_audit on public.media_assets;
create trigger media_assets_audit after insert or update or delete on public.media_assets
  for each row execute function public.audit_row();
drop trigger if exists contact_routes_audit on public.contact_routes;
create trigger contact_routes_audit after insert or update or delete on public.contact_routes
  for each row execute function public.audit_row();
drop trigger if exists profiles_audit on public.profiles;
create trigger profiles_audit after insert or update or delete on public.profiles
  for each row execute function public.audit_row();

drop trigger if exists pages_revision on public.pages;
create trigger pages_revision after insert or update on public.pages
  for each row execute function public.snapshot_revision();
drop trigger if exists page_sections_revision on public.page_sections;
create trigger page_sections_revision after insert or update on public.page_sections
  for each row execute function public.snapshot_revision();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.media_assets enable row level security;
alter table public.pages enable row level security;
alter table public.page_sections enable row level security;
alter table public.seo_meta enable row level security;
alter table public.content_revisions enable row level security;
alter table public.publish_approvals enable row level security;
alter table public.audit_log enable row level security;
alter table public.contact_routes enable row level security;
alter table public.form_submissions enable row level security;

drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
  for update to authenticated
  using (id = auth.uid() or public.is_super_admin())
  with check (id = auth.uid() or public.is_super_admin());
drop policy if exists profiles_super_insert on public.profiles;
create policy profiles_super_insert on public.profiles
  for insert to authenticated
  with check (public.is_super_admin());

drop policy if exists media_public_read on public.media_assets;
create policy media_public_read on public.media_assets
  for select to anon, authenticated
  using (is_public and status = 'published' and archived_at is null);
drop policy if exists media_admin_read on public.media_assets;
create policy media_admin_read on public.media_assets
  for select to authenticated
  using (public.is_admin());
drop policy if exists media_write on public.media_assets;
create policy media_write on public.media_assets
  for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists media_update on public.media_assets;
create policy media_update on public.media_assets
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists pages_public_read on public.pages;
create policy pages_public_read on public.pages
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null);
drop policy if exists pages_admin_read on public.pages;
create policy pages_admin_read on public.pages
  for select to authenticated
  using (public.is_admin());
drop policy if exists pages_insert on public.pages;
create policy pages_insert on public.pages
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists pages_update on public.pages;
create policy pages_update on public.pages
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft', 'in_review')));

drop policy if exists page_sections_public_read on public.page_sections;
create policy page_sections_public_read on public.page_sections
  for select to anon, authenticated
  using (
    status = 'published' and archived_at is null
    and exists (
      select 1 from public.pages p
      where p.id = page_id and p.status = 'published' and p.is_visible and p.archived_at is null
    )
  );
drop policy if exists page_sections_admin_read on public.page_sections;
create policy page_sections_admin_read on public.page_sections
  for select to authenticated
  using (public.is_admin());
drop policy if exists page_sections_insert on public.page_sections;
create policy page_sections_insert on public.page_sections
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists page_sections_update on public.page_sections;
create policy page_sections_update on public.page_sections
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft', 'in_review')));

drop policy if exists seo_meta_admin_read on public.seo_meta;
create policy seo_meta_admin_read on public.seo_meta
  for select to authenticated
  using (public.is_admin());
drop policy if exists seo_meta_write on public.seo_meta;
create policy seo_meta_write on public.seo_meta
  for insert to authenticated
  with check (public.is_super_admin() or public.has_role('content_admin'));
drop policy if exists seo_meta_update on public.seo_meta;
create policy seo_meta_update on public.seo_meta
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or public.has_role('content_admin'));

drop policy if exists content_revisions_admin_read on public.content_revisions;
create policy content_revisions_admin_read on public.content_revisions
  for select to authenticated
  using (public.is_admin());

drop policy if exists publish_approvals_read on public.publish_approvals;
create policy publish_approvals_read on public.publish_approvals
  for select to authenticated
  using (requested_by = auth.uid() or public.is_reviewer());
drop policy if exists publish_approvals_request on public.publish_approvals;
create policy publish_approvals_request on public.publish_approvals
  for insert to authenticated
  with check (requested_by = auth.uid() or public.is_admin());
drop policy if exists publish_approvals_decide on public.publish_approvals;
create policy publish_approvals_decide on public.publish_approvals
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists audit_log_admin_read on public.audit_log;
create policy audit_log_admin_read on public.audit_log
  for select to authenticated
  using (public.is_reviewer());

drop policy if exists contact_routes_public_read on public.contact_routes;
create policy contact_routes_public_read on public.contact_routes
  for select to anon, authenticated
  using (status = 'published' and is_active);
drop policy if exists contact_routes_admin_read on public.contact_routes;
create policy contact_routes_admin_read on public.contact_routes
  for select to authenticated
  using (public.is_admin());
drop policy if exists contact_routes_super_write on public.contact_routes;
create policy contact_routes_super_write on public.contact_routes
  for all to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists form_submissions_admin_read on public.form_submissions;
create policy form_submissions_admin_read on public.form_submissions
  for select to authenticated
  using (public.is_reviewer());

-- ---------------------------------------------------------------------------
-- Grants (explicit; the project runs with auto_expose_new_tables = false)
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated;

revoke all on public.profiles, public.media_assets, public.pages, public.page_sections,
  public.seo_meta, public.content_revisions, public.publish_approvals, public.audit_log,
  public.contact_routes, public.form_submissions from anon, authenticated;

grant select on public.media_assets, public.pages, public.page_sections, public.contact_routes to anon, authenticated;
grant select on public.profiles to authenticated;
grant update on public.profiles to authenticated;
grant insert on public.profiles to authenticated;
grant select, insert, update on public.media_assets to authenticated;
grant select, insert, update on public.pages to authenticated;
grant select, insert, update on public.page_sections to authenticated;
grant select, insert, update on public.seo_meta to authenticated;
grant select on public.content_revisions to authenticated;
grant select, insert, update on public.publish_approvals to authenticated;
grant select on public.audit_log to authenticated;
grant select, insert, update on public.contact_routes to authenticated;
grant select on public.form_submissions to authenticated;

revoke update, delete on public.audit_log from authenticated;
revoke delete on public.content_revisions from authenticated;
