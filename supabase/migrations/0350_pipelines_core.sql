-- Pipelines core table (foundation §6). PAGE_04 owns the full Pipelines
-- module and extends this table; Platforms only reads published rows to decide
-- whether a "Pipelines" link is shown on a platform detail page.

create table if not exists public.pipelines (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null,
  platform_id uuid references public.platforms(id) on delete set null,
  status public.content_status not null default 'draft',
  is_visible boolean not null default true,
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);
create index if not exists pipelines_platform_idx on public.pipelines(platform_id) where archived_at is null;

drop trigger if exists pipelines_updated_at on public.pipelines;
create trigger pipelines_updated_at before update on public.pipelines
  for each row execute function public.set_updated_at();
drop trigger if exists pipelines_audit on public.pipelines;
create trigger pipelines_audit after insert or update or delete on public.pipelines
  for each row execute function public.audit_row();

alter table public.pipelines enable row level security;

drop policy if exists pipelines_public_read on public.pipelines;
create policy pipelines_public_read on public.pipelines
  for select to anon, authenticated
  using (status = 'published' and is_visible and archived_at is null and not is_demo);
drop policy if exists pipelines_admin_read on public.pipelines;
create policy pipelines_admin_read on public.pipelines
  for select to authenticated using (public.is_admin());
drop policy if exists pipelines_insert on public.pipelines;
create policy pipelines_insert on public.pipelines
  for insert to authenticated
  with check (public.is_super_admin() or (public.has_role('content_admin') and status = 'draft'));
drop policy if exists pipelines_update on public.pipelines;
create policy pipelines_update on public.pipelines
  for update to authenticated
  using (public.is_super_admin() or public.has_role('content_admin'))
  with check (public.is_super_admin() or (public.has_role('content_admin') and status in ('draft', 'in_review')));

grant select on public.pipelines to anon, authenticated;
grant select, insert, update on public.pipelines to authenticated;
