-- Expose the owning platform's display order so public pipeline lists and
-- navigation follow platform.display_order without hard-coded platform slugs.
create or replace view public.v_public_pipelines
with (security_invoker = true)
as
select
  p.id,
  p.platform_id,
  pl.name as platform_name,
  pl.slug as platform_slug,
  p.name,
  p.slug,
  p.domain,
  p.domain_slug,
  p.pipeline_type,
  p.end_product_type,
  p.description,
  p.hero_image_id,
  p.featured,
  p.display_order,
  p.stage_template_id,
  p.updated_at,
  pl.display_order as platform_display_order
from public.pipelines p
join public.platforms pl on pl.id = p.platform_id
where p.status = 'published'
  and p.is_visible
  and p.archived_at is null
  and not p.is_demo
  and pl.status = 'published'
  and pl.is_visible
  and pl.archived_at is null
  and not pl.is_demo;

drop function if exists public.public_pipeline_summary();
create or replace function public.public_pipeline_summary()
returns table (
  pipeline_id uuid,
  platform_id uuid,
  platform_name text,
  platform_slug text,
  pipeline_name text,
  pipeline_slug text,
  domain text,
  domain_slug text,
  end_product_type text,
  program_count int,
  active_count int,
  advanced_count int,
  progress_position int,
  display_order int,
  updated_at timestamptz,
  platform_display_order int
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    p.id,
    p.platform_id,
    p.platform_name,
    p.platform_slug,
    p.name,
    p.slug,
    p.domain,
    p.domain_slug,
    p.end_product_type,
    count(g.id)::int,
    count(g.id) filter (where g.status = 'active')::int,
    count(g.id) filter (where g.stage_is_advanced)::int,
    coalesce(max(g.current_stage_position), 0)::int,
    p.display_order,
    p.updated_at,
    p.platform_display_order
  from public.v_public_pipelines p
  left join public.v_public_programs g on g.pipeline_id = p.id
  group by p.id, p.platform_id, p.platform_name, p.platform_slug, p.name, p.slug,
    p.domain, p.domain_slug, p.end_product_type, p.display_order, p.updated_at,
    p.platform_display_order
  order by p.platform_display_order, p.display_order, p.name;
$$;

grant execute on function public.public_pipeline_summary() to anon, authenticated;
