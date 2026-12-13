-- Test/e2e fixture ONLY. Never loaded by supabase db reset or production seed.
-- It publishes the three structural categories and six entities, and supplies
-- test-only copy and example external URLs for browser assertions.

update public.branch_categories
set status = 'published', is_visible = true;

update public.branches
set status = 'published', is_visible = true;

update public.pages
set status = 'published', is_visible = true
where slug = 'branches';

update public.page_sections
set status = 'published'
where page_id = (select id from public.pages where slug = 'branches');

update public.branches
set external_url = 'https://example.com/isou',
    external_url_ok = true,
    external_url_checked_at = now(),
    tagline = 'Independent education platform',
    short_description = 'An independent InnovaSci education platform for open scientific learning.',
    key_focus = array['Education', 'Open learning'],
    cta_label = 'Visit InnovaSci Open University'
where slug = 'innova-sci-open-university';

update public.branches
set external_url = 'https://example.com/isoa',
    external_url_ok = true,
    external_url_checked_at = now(),
    tagline = 'Independent academy platform',
    short_description = 'An independent InnovaSci academy for applied scientific skills.',
    key_focus = array['Academy', 'Applied skills'],
    cta_label = 'Visit InnovaSci Open Academy'
where slug = 'innova-sci-open-academy';

update public.branches
set tagline = 'Discover. Research. Validate. Innovate.',
    short_description = 'The Institute carries discovery, validation and scientific authority.',
    key_focus = array['Research', 'Validation'],
    cta_label = 'Explore IIR&D'
where slug = 'innova-sci-institute-of-research-development';

update public.branches
set tagline = 'Advanced-materials commercialization',
    short_description = 'The commercialization arm for advanced-materials technologies.',
    key_focus = array['Advanced materials', 'Commercialization'],
    cta_label = 'Explore IAI&ST'
where slug = 'innova-sci-ai-scientific-technologies';

update public.branches
set tagline = 'Therapeutic development and manufacturing',
    short_description = 'The pharmaceutical development and commercialization branch.',
    key_focus = array['Pharmaceuticals', 'Manufacturing'],
    cta_label = 'Explore InnovaSci Pharmaceuticals'
where slug = 'innova-sci-pharmaceuticals';

update public.branches
set tagline = 'Agriculture and food safety',
    short_description = 'The smart agriculture and food safety commercialization branch.',
    key_focus = array['Agriculture', 'Food safety'],
    cta_label = 'Explore ISA&FS'
where slug = 'innova-sci-smart-agriculture-food-safety';

update public.seo_meta
set noindex = false
where content_type = 'pages'
  and content_id = (select id from public.pages where slug = 'branches');

-- BRANCH_01..06 test fixture: live external launch, published branch pages and
-- structure-only taxonomy, plus a few test records for detail routes.
update public.branches
set launch_status = 'live', launch_date = null
where destination_type = 'EXTERNAL';

update public.pages
set status = 'published', is_visible = true
where route = '/pharmaceuticals'
   or route like '/pharmaceuticals/%'
   or route = '/technology/smart-agriculture-food-safety'
   or route like '/technology/smart-agriculture-food-safety/%'
   or route = '/technology/ai-scientific-technologies'
   or route like '/technology/ai-scientific-technologies/%'
   or route = '/research/iird'
   or route like '/research/iird/%';

update public.branch_nav_items
set status = 'published', is_visible = true;

update public.pharma_departments set status = 'published';
update public.pharma_topics set status = 'published';
update public.pharma_overview_stages set status = 'published';
update public.pharma_lifecycle_stages set status = 'published';
update public.safs_portfolio_categories set status = 'published';
update public.safs_topics set status = 'published';
update public.safs_lifecycle_stages set status = 'published';
update public.iaist_product_lines set status = 'published';
update public.iaist_org_units set status = 'published';
update public.iaist_topics set status = 'published';
update public.iaist_lifecycle_stages set status = 'published';

insert into public.pharma_assets (slug, name, program_name, therapeutic_area, modality, target, indication, provenance, confirmed_stage, stage_confirmed_at, status)
values ('e2e-pharma-asset', 'E2E Pharma Asset', 'E2E Program', 'Oncology', 'Small molecule', 'E2E target', 'E2E indication', 'external_license_in', 'preclinical', now(), 'published')
on conflict (slug) do nothing;

insert into public.pharma_products (asset_id, slug, name, indication, development_history, commercial_confirmed_at, status)
select a.id, 'e2e-pharma-product', 'E2E Pharma Product', 'E2E indication', 'Test fixture only.', now(), 'published'
from public.pharma_assets a where a.slug = 'e2e-pharma-asset'
on conflict (slug) do nothing;

insert into public.safs_products (category_id, slug, name, description, confirmed_stage, stage_confirmed_at, status)
select c.id, 'e2e-safs-product', 'E2E SAFS Product', 'Test fixture only.', 'product_development', now(), 'published'
from public.safs_portfolio_categories c where c.slug = 'crop-varieties'
on conflict (slug) do nothing;

insert into public.iaist_technology_handoffs (slug, title, state, source_pipeline_id, summary, status)
select 'e2e-iaist-handoff', 'E2E IAIST Handoff', 'accepted', p.id, 'Test fixture only.', 'published'
from public.pipelines p limit 1
on conflict (slug) do nothing;

insert into public.iaist_products (line_id, origin_handoff_id, slug, name, summary, confirmed_stage, stage_confirmed_at, status)
select l.id, h.id, 'e2e-iaist-product', 'E2E IAIST Product', 'Test fixture only.', 'prototype', now(), 'published'
from public.iaist_product_lines l
join public.iaist_technology_handoffs h on h.slug = 'e2e-iaist-handoff'
where l.slug = 'solar-pv'
on conflict (line_id, slug) do nothing;
