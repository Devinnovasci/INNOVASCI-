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
