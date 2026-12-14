-- Service-role-only rate limiting and privacy-safe platform view counting.

create table if not exists public.rate_limits (
  bucket text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (bucket, window_start)
);

alter table public.rate_limits enable row level security;
drop policy if exists rate_limits_deny_clients on public.rate_limits;
create policy rate_limits_deny_clients on public.rate_limits
  for all to anon, authenticated using (false) with check (false);
revoke all on public.rate_limits from anon, authenticated;
grant all on public.rate_limits to service_role;

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_limit int,
  p_window_seconds int
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / greatest(p_window_seconds, 1)) * greatest(p_window_seconds, 1));
  v_count int;
begin
  insert into public.rate_limits (bucket, window_start, count)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start)
  do update set count = public.rate_limits.count + 1
  returning count into v_count;

  return v_count <= p_limit;
end;
$$;

create or replace function public.increment_platform_view(p_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.platform_views (platform_id, day, views)
  select p.id, current_date, 1
  from public.platforms p
  where p.slug = p_slug
    and p.status = 'published'
    and p.is_visible
    and p.archived_at is null
    and not p.is_demo
  on conflict (platform_id, day)
  do update set views = public.platform_views.views + 1;
end;
$$;

revoke execute on function public.consume_rate_limit(text, int, int) from public, anon, authenticated;
revoke execute on function public.increment_platform_view(text) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, int, int) to service_role;
grant execute on function public.increment_platform_view(text) to service_role;
