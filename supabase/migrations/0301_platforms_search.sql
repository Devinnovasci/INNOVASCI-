-- Server-side platform search. security invoker, so RLS still applies and anon
-- can only ever read published rows.

create or replace function public.search_platforms(
  p_q text default null,
  p_category text default null,
  p_type public.platform_type default null,
  p_featured boolean default null
)
returns table (
  id uuid,
  slug text,
  name text,
  acronym text,
  tagline text,
  short_description text,
  category_slug text,
  platform_type public.platform_type,
  featured boolean,
  display_order int
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id,
    p.slug,
    p.name,
    p.acronym,
    p.tagline,
    p.short_description,
    c.slug as category_slug,
    p.platform_type,
    p.featured,
    p.display_order
  from public.platforms p
  join public.platform_categories c on c.id = p.category_id
  where p.status = 'published'
    and p.is_visible
    and p.archived_at is null
    and not p.is_demo
    and c.status = 'published'
    and c.is_visible
    and c.archived_at is null
    and (p_category is null or p_category = '' or c.slug = p_category)
    and (p_type is null or p.platform_type = p_type)
    and (p_featured is null or p.featured = p_featured)
    and (
      p_q is null or btrim(p_q) = ''
      or to_tsvector(
           'simple',
           coalesce(p.name, '') || ' ' || coalesce(p.acronym, '') || ' ' ||
           coalesce(p.short_description, '') || ' ' || coalesce(p.tagline, '')
         ) @@ websearch_to_tsquery('simple', p_q)
      or p.name ilike '%' || p_q || '%'
      or coalesce(p.acronym, '') ilike '%' || p_q || '%'
      or coalesce(p.tagline, '') ilike '%' || p_q || '%'
    )
  order by c.display_order, p.display_order, p.name;
$$;

grant execute on function public.search_platforms(text, text, public.platform_type, boolean)
  to anon, authenticated;
