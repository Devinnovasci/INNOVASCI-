-- Read contracts Home consumes. Each function is security invoker over a
-- published-only view; no public caller reads an owning table directly.

create or replace function public.public_featured_benchmarks(p_limit int default 3)
returns setof public.v_public_benchmarks
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.v_public_benchmarks
  where featured
  order by display_order, name
  limit greatest(1, least(coalesce(p_limit, 3), 12));
$$;

create or replace function public.public_latest_media(p_limit int default 3)
returns setof public.v_media_content
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.v_media_content
  where content_type in ('news', 'insight', 'event', 'press_release')
  order by published_at desc nulls last, title
  limit greatest(1, least(coalesce(p_limit, 3), 12));
$$;

create or replace function public.public_featured_collaborations(p_limit int default 3)
returns setof public.v_public_collaborations
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.v_public_collaborations
  where featured
  order by start_date desc nulls last, title
  limit greatest(1, least(coalesce(p_limit, 3), 12));
$$;

create or replace function public.public_latest_announcement()
returns setof public.v_public_announcements
language sql
stable
security invoker
set search_path = ''
as $$
  select *
  from public.v_public_announcements
  order by featured desc, publication_date desc nulls last, title
  limit 1;
$$;

create or replace function public.public_collaboration_partner_count()
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::bigint from public.v_public_partners;
$$;

grant execute on function public.public_featured_benchmarks(int) to anon, authenticated;
grant execute on function public.public_latest_media(int) to anon, authenticated;
grant execute on function public.public_featured_collaborations(int) to anon, authenticated;
grant execute on function public.public_latest_announcement() to anon, authenticated;
grant execute on function public.public_collaboration_partner_count() to anon, authenticated;
