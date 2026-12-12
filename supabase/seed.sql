-- Structural seed only. Everything is draft. No descriptions, capabilities,
-- components, relationships, metrics, people, partners or approvals are seeded.
-- Taglines are the exact ones supplied in the Platforms master prompt.

insert into public.platform_categories (slug, name, display_order, status)
values
  ('scientific-discovery', 'SCIENTIFIC & DISCOVERY PLATFORMS', 1, 'draft'),
  ('compute-orchestration-lab-automation', 'COMPUTE, ORCHESTRATION & LAB AUTOMATION', 2, 'draft'),
  ('ai-model-developer', 'AI MODEL & DEVELOPER PLATFORMS', 3, 'draft'),
  ('scientific-simulation-virtual-labs', 'SCIENTIFIC SIMULATION & VIRTUAL LAB PLATFORMS', 4, 'draft')
on conflict (slug) do nothing;

insert into public.platforms (slug, name, acronym, tagline, category_id, platform_type, display_order, status)
values
  (
    'lifesynthara', 'LifeSynthara™', null,
    'AI-Powered Computational Life Sciences, Therapeutic Discovery & Precision Medicine Platform',
    (select id from public.platform_categories where slug = 'scientific-discovery'),
    'scientific_discovery', 1, 'draft'
  ),
  (
    'agriintellix', 'AgriIntelliX™', null,
    'AI-Powered Computational Agriculture, Plant Biotechnology & Sustainable Food Systems Platform',
    (select id from public.platform_categories where slug = 'scientific-discovery'),
    'scientific_discovery', 2, 'draft'
  ),
  (
    'iscf', 'InnovaSci Scientific Compute Fabric', 'ISCF', null,
    (select id from public.platform_categories where slug = 'compute-orchestration-lab-automation'),
    'compute_infrastructure', 1, 'draft'
  ),
  (
    'labsynape', 'LabSynape', null,
    'Autonomous Laboratory Orchestration & Experimental Execution Platform',
    (select id from public.platform_categories where slug = 'compute-orchestration-lab-automation'),
    'lab_automation', 2, 'draft'
  ),
  (
    'modelforge', 'ModelForge™', null,
    'AI Model Development, Training & Adaptation Platform',
    (select id from public.platform_categories where slug = 'ai-model-developer'),
    'model_development', 1, 'draft'
  ),
  (
    'modelgateway', 'ModelGateway™', null, null,
    (select id from public.platform_categories where slug = 'ai-model-developer'),
    'model_serving', 2, 'draft'
  ),
  (
    'virtual-labs', 'InnovaSci Virtual Labs™', null,
    'Virtual Laboratory, Scientific Simulation & Computational Experimentation Platform',
    (select id from public.platform_categories where slug = 'scientific-simulation-virtual-labs'),
    'simulation_virtual_lab', 1, 'draft'
  )
on conflict (slug) do nothing;

-- The page shell is structural. Its copy comes from page_sections added in CPMS.
insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('platforms', '/platforms', 'Platforms', 'published', true, now())
on conflict (slug) do nothing;

-- Pipelines page shell. Copy and sections are CMS-driven; no program is seeded.
insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('pipelines', '/pipelines', 'Pipelines', 'published', true, now())
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Pipelines structural seed (PAGE_04). Published content and programs are
-- created through CPMS; these drafts make the registry navigable.
-- ---------------------------------------------------------------------------

insert into public.pipeline_stage_templates (name, platform_id, status)
select v.name, p.id, 'draft'
from (values
  ('LifeSynthara Discovery & Development', 'lifesynthara'),
  ('AgriIntelliX Seed Development', 'agriintellix'),
  ('AgriIntelliX Crop Breeding', 'agriintellix'),
  ('AgriIntelliX Biological Crop Nutrition', 'agriintellix'),
  ('AgriIntelliX Biological Crop Protection', 'agriintellix')
) as v(name, platform_slug)
join public.platforms p on p.slug = v.platform_slug
on conflict (name) do nothing;

insert into public.pipeline_stage_template_stages
  (template_id, position, key, label, filter_group, is_advanced)
select t.id, v.position, v.key, v.label, v.filter_group, v.is_advanced
from (values
  ('LifeSynthara Discovery & Development', 1, 'discovery', 'Discovery', 'Discovery', false),
  ('LifeSynthara Discovery & Development', 2, 'hit-identification', 'Hit Identification', 'Discovery', false),
  ('LifeSynthara Discovery & Development', 3, 'hit-to-lead', 'Hit-to-Lead', 'Discovery', false),
  ('LifeSynthara Discovery & Development', 4, 'lead-optimization', 'Lead Optimization', 'Preclinical', false),
  ('LifeSynthara Discovery & Development', 5, 'preclinical', 'Preclinical', 'Preclinical', false),
  ('LifeSynthara Discovery & Development', 6, 'ind-enabling', 'IND-Enabling', 'Preclinical', true),
  ('LifeSynthara Discovery & Development', 7, 'phase-i', 'Phase I', 'Clinical', true),
  ('LifeSynthara Discovery & Development', 8, 'phase-ii', 'Phase II', 'Clinical', true),
  ('LifeSynthara Discovery & Development', 9, 'phase-iii', 'Phase III', 'Clinical', true),
  ('LifeSynthara Discovery & Development', 10, 'regulatory', 'Regulatory', 'Translation', true),
  ('LifeSynthara Discovery & Development', 11, 'approved', 'Approved', 'Translation', true),
  ('AgriIntelliX Seed Development', 1, 'research', 'Research', 'Research', false),
  ('AgriIntelliX Seed Development', 2, 'discovery', 'Discovery', 'Research', false),
  ('AgriIntelliX Seed Development', 3, 'computational-design', 'Computational Design', 'Design', false),
  ('AgriIntelliX Seed Development', 4, 'laboratory-validation', 'Laboratory Validation', 'Laboratory', false),
  ('AgriIntelliX Seed Development', 5, 'greenhouse-validation', 'Greenhouse Validation', 'Greenhouse', true),
  ('AgriIntelliX Seed Development', 6, 'field-validation', 'Field Validation', 'Field', true),
  ('AgriIntelliX Seed Development', 7, 'regulatory', 'Regulatory', 'Translation', true),
  ('AgriIntelliX Seed Development', 8, 'pilot', 'Pilot', 'Translation', true),
  ('AgriIntelliX Seed Development', 9, 'commercialization', 'Commercialization', 'Translation', true),
  ('AgriIntelliX Crop Breeding', 1, 'research', 'Research', 'Research', false),
  ('AgriIntelliX Crop Breeding', 2, 'discovery', 'Discovery', 'Research', false),
  ('AgriIntelliX Crop Breeding', 3, 'computational-design', 'Computational Design', 'Design', false),
  ('AgriIntelliX Crop Breeding', 4, 'laboratory-validation', 'Laboratory Validation', 'Laboratory', false),
  ('AgriIntelliX Crop Breeding', 5, 'greenhouse-validation', 'Greenhouse Validation', 'Greenhouse', true),
  ('AgriIntelliX Crop Breeding', 6, 'field-validation', 'Field Validation', 'Field', true),
  ('AgriIntelliX Crop Breeding', 7, 'regulatory', 'Regulatory', 'Translation', true),
  ('AgriIntelliX Crop Breeding', 8, 'pilot', 'Pilot', 'Translation', true),
  ('AgriIntelliX Crop Breeding', 9, 'commercialization', 'Commercialization', 'Translation', true),
  ('AgriIntelliX Biological Crop Nutrition', 1, 'research', 'Research', 'Research', false),
  ('AgriIntelliX Biological Crop Nutrition', 2, 'discovery', 'Discovery', 'Research', false),
  ('AgriIntelliX Biological Crop Nutrition', 3, 'computational-design', 'Computational Design', 'Design', false),
  ('AgriIntelliX Biological Crop Nutrition', 4, 'laboratory-validation', 'Laboratory Validation', 'Laboratory', false),
  ('AgriIntelliX Biological Crop Nutrition', 5, 'greenhouse-validation', 'Greenhouse Validation', 'Greenhouse', true),
  ('AgriIntelliX Biological Crop Nutrition', 6, 'field-validation', 'Field Validation', 'Field', true),
  ('AgriIntelliX Biological Crop Nutrition', 7, 'regulatory', 'Regulatory', 'Translation', true),
  ('AgriIntelliX Biological Crop Nutrition', 8, 'pilot', 'Pilot', 'Translation', true),
  ('AgriIntelliX Biological Crop Nutrition', 9, 'commercialization', 'Commercialization', 'Translation', true),
  ('AgriIntelliX Biological Crop Protection', 1, 'research', 'Research', 'Research', false),
  ('AgriIntelliX Biological Crop Protection', 2, 'discovery', 'Discovery', 'Research', false),
  ('AgriIntelliX Biological Crop Protection', 3, 'computational-design', 'Computational Design', 'Design', false),
  ('AgriIntelliX Biological Crop Protection', 4, 'laboratory-validation', 'Laboratory Validation', 'Laboratory', false),
  ('AgriIntelliX Biological Crop Protection', 5, 'greenhouse-validation', 'Greenhouse Validation', 'Greenhouse', true),
  ('AgriIntelliX Biological Crop Protection', 6, 'field-validation', 'Field Validation', 'Field', true),
  ('AgriIntelliX Biological Crop Protection', 7, 'regulatory', 'Regulatory', 'Translation', true),
  ('AgriIntelliX Biological Crop Protection', 8, 'pilot', 'Pilot', 'Translation', true),
  ('AgriIntelliX Biological Crop Protection', 9, 'commercialization', 'Commercialization', 'Translation', true)
) as v(template_name, position, key, label, filter_group, is_advanced)
join public.pipeline_stage_templates t on t.name = v.template_name
on conflict (template_id, key) do nothing;

insert into public.pipelines
  (platform_id, stage_template_id, name, slug, domain, domain_slug, pipeline_type,
   end_product_type, description, featured, display_order, status)
select
  p.id, t.id, v.name, v.slug, v.domain, v.domain_slug, v.pipeline_type,
  v.end_product_type, v.description, v.featured, v.display_order, 'draft'
from (values
  ('lifesynthara', 'LifeSynthara Discovery & Development', 'LifeSynthara Pipeline', 'lifesynthara', null, null, 'therapeutic', null, null, false, 1),
  ('agriintellix', 'AgriIntelliX Seed Development', 'Seed Development Pipeline', 'seed-development', 'Seed Development', 'seed-development', 'agricultural', 'Improved Seed', null, false, 1),
  ('agriintellix', 'AgriIntelliX Crop Breeding', 'Crop Breeding Pipeline', 'crop-breeding', 'Crop Breeding', 'crop-breeding', 'agricultural', 'New Crop Variety', null, false, 2),
  ('agriintellix', 'AgriIntelliX Biological Crop Nutrition', 'Biological Crop Nutrition Pipeline', 'biological-crop-nutrition', 'Biological Crop Nutrition', 'biological-crop-nutrition', 'agricultural', 'Biofertilizer', null, false, 3),
  ('agriintellix', 'AgriIntelliX Biological Crop Protection', 'Biological Crop Protection Pipeline', 'biological-crop-protection', 'Biological Crop Protection', 'biological-crop-protection', 'agricultural', 'Biopesticide', null, false, 4)
) as v(platform_slug, template_name, name, slug, domain, domain_slug, pipeline_type, end_product_type, description, featured, display_order)
join public.platforms p on p.slug = v.platform_slug
join public.pipeline_stage_templates t on t.name = v.template_name
on conflict (platform_id, slug) do nothing;

-- ---------------------------------------------------------------------------
-- Research hub structural seed (PAGE_06). One empty row per locked section.
-- RMS records and all impact numbers are owned by IIR&D and are never seeded.
-- ---------------------------------------------------------------------------
insert into public.research_hub_content (section_key, content, display_order, status)
select v.section_key::public.research_hub_section, '{}'::jsonb, v.ord, 'draft'
from (values
  ('hero', 1), ('overview', 2), ('institute', 3),
  ('impact', 4), ('cta', 5), ('navigation', 6)
) as v(section_key, ord)
where not exists (
  select 1 from public.research_hub_content h
  where h.section_key = v.section_key::public.research_hub_section and h.archived_at is null
);

-- ---------------------------------------------------------------------------
-- Media & Insights structural seed (PAGE_07). Taxonomy, approval matrix and
-- the CMS page shell only. No articles, events, authors or assets are seeded.
-- ---------------------------------------------------------------------------

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('media-insights', '/media-insights', 'Media & Insights', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select p.id, 'hero', 1,
  jsonb_build_object(
    'eyebrow', 'MEDIA & INSIGHTS',
    'heading', 'MEDIA & INSIGHTS',
    'body', 'Stay informed about InnovaSci''s scientific research, technologies, discoveries, and organizational milestones.',
    'primary_cta_label', 'Explore Insights',
    'primary_cta_href', '/media-insights/insights',
    'secondary_cta_label', 'Media Resources',
    'secondary_cta_href', '/media-insights/press'
  ), 'published'
from public.pages p
where p.slug = 'media-insights'
  and not exists (
    select 1 from public.page_sections s where s.page_id = p.id and s.type = 'hero' and s.archived_at is null
  );

insert into public.contact_routes (route_key, label, display_order, status)
values ('media', 'Media Contact', 1, 'published')
on conflict (route_key) do nothing;

insert into public.content_categories
  (slug, name, description, content_type, show_in_menu, display_order, status)
values
  ('news-announcements', 'NEWS & ANNOUNCEMENTS', 'Company and platform news.', 'news', true, 1, 'draft'),
  ('research-publications', 'RESEARCH & PUBLICATIONS', 'Scientific papers, reports and research outputs.', null, true, 2, 'draft'),
  ('science-technology-insights', 'SCIENCE & TECHNOLOGY INSIGHTS', 'Scientific and technical articles.', 'insight', true, 3, 'draft'),
  ('media-coverage', 'MEDIA COVERAGE', 'External coverage and mentions.', 'media_coverage', true, 4, 'draft'),
  ('events', 'EVENTS', 'Conferences, webinars, talks and exhibitions.', 'event', true, 5, 'draft'),
  ('press-media-kit', 'PRESS & MEDIA KIT', 'Resources for journalists and media.', 'press_resource', true, 6, 'draft'),
  ('brand-design-kit', 'BRAND & DESIGN KIT', 'Approved InnovaSci visual assets.', 'media_asset', true, 7, 'draft'),
  ('company', 'Company', null, 'news', false, 10, 'draft'),
  ('research', 'Research', null, 'news', false, 11, 'draft'),
  ('technology', 'Technology', null, 'news', false, 12, 'draft'),
  ('platforms', 'Platforms', null, 'news', false, 13, 'draft'),
  ('partnerships', 'Partnerships', null, 'news', false, 14, 'draft'),
  ('milestones', 'Milestones', null, 'news', false, 15, 'draft'),
  ('ai-machine-learning', 'AI & Machine Learning', null, 'insight', false, 20, 'draft'),
  ('computational-science', 'Computational Science', null, 'insight', false, 21, 'draft'),
  ('drug-discovery', 'Drug Discovery', null, 'insight', false, 22, 'draft'),
  ('computational-biology', 'Computational Biology', null, 'insight', false, 23, 'draft'),
  ('cheminformatics', 'Cheminformatics', null, 'insight', false, 24, 'draft'),
  ('agricultural-ai', 'Agricultural AI', null, 'insight', false, 25, 'draft'),
  ('plant-science', 'Plant Science', null, 'insight', false, 26, 'draft'),
  ('food-safety', 'Food Safety', null, 'insight', false, 27, 'draft'),
  ('autonomous-laboratories', 'Autonomous Laboratories', null, 'insight', false, 28, 'draft'),
  ('scientific-computing', 'Scientific Computing', null, 'insight', false, 29, 'draft'),
  ('digital-twins', 'Digital Twins', null, 'insight', false, 30, 'draft'),
  ('scientific-data', 'Scientific Data', null, 'insight', false, 31, 'draft'),
  ('founder-leadership-perspectives', 'Founder & Leadership Perspectives', null, 'blog', false, 40, 'draft'),
  ('researcher-perspectives', 'Researcher Perspectives', null, 'blog', false, 41, 'draft'),
  ('engineering', 'Engineering', null, 'blog', false, 42, 'draft'),
  ('product', 'Product', null, 'blog', false, 43, 'draft'),
  ('company-culture', 'Company Culture', null, 'blog', false, 44, 'draft'),
  ('education', 'Education', null, 'blog', false, 45, 'draft'),
  ('industry-perspectives', 'Industry Perspectives', null, 'blog', false, 46, 'draft')
on conflict (slug) do nothing;

insert into public.approval_matrix (content_type, required_scope)
values
  ('news', 'editorial'),
  ('press_release', 'executive_communications'),
  ('insight', 'scientific'),
  ('blog', 'editorial'),
  ('media_coverage', 'external_source_verification'),
  ('event', 'event'),
  ('platform_update', 'editorial'),
  ('pipeline_update', 'scientific'),
  ('pipeline_update', 'executive_communications'),
  ('press_resource', 'editorial'),
  ('media_asset', 'brand')
on conflict (content_type, required_scope) do nothing;

-- ---------------------------------------------------------------------------
-- Branches structural seed (PAGE_05). Categories and the six known entities
-- are draft; external URLs, descriptions, logos and statuses stay in BPMS.
-- ---------------------------------------------------------------------------

insert into public.routes_registry (route, label)
values
  ('/research/iird', 'IIR&D'),
  ('/technology/ai-scientific-technologies', 'IAI&ST'),
  ('/pharmaceuticals', 'InnovaSci Pharmaceuticals'),
  ('/technology/smart-agriculture-food-safety', 'ISA&FS')
on conflict (route) do nothing;

insert into public.branch_categories (slug, name, tagline, display_order, status)
values
  ('education', 'EDUCATION', 'Build knowledge. Develop scientific talent.', 1, 'draft'),
  ('research-development', 'RESEARCH & DEVELOPMENT', 'Discover. Research. Validate. Innovate.', 2, 'draft'),
  ('technology-commercialization', 'TECHNOLOGY & COMMERCIALIZATION', 'Transform innovation into real-world technologies and products.', 3, 'draft')
on conflict (slug) do nothing;

insert into public.branches
  (slug, name, short_name, category_id, entity_type, destination_type,
   internal_route, launch_behavior, display_order, status)
values
  (
    'innova-sci-open-university', 'InnovaSci Open University', 'ISOU',
    (select id from public.branch_categories where slug = 'education'),
    'PLATFORM', 'EXTERNAL', null, 'new_tab', 1, 'draft'
  ),
  (
    'innova-sci-open-academy', 'InnovaSci Open Academy', 'ISOA',
    (select id from public.branch_categories where slug = 'education'),
    'PLATFORM', 'EXTERNAL', null, 'new_tab', 2, 'draft'
  ),
  (
    'innova-sci-institute-of-research-development',
    'InnovaSci Institute of Research & Development', 'IIR&D',
    (select id from public.branch_categories where slug = 'research-development'),
    'INSTITUTE', 'INTERNAL', '/research/iird', 'same_tab', 1, 'draft'
  ),
  (
    'innova-sci-ai-scientific-technologies',
    'InnovaSci AI & Scientific Technologies', 'IAI&ST',
    (select id from public.branch_categories where slug = 'technology-commercialization'),
    'DIVISION', 'INTERNAL', '/technology/ai-scientific-technologies', 'same_tab', 1, 'draft'
  ),
  (
    'innova-sci-pharmaceuticals', 'InnovaSci Pharmaceuticals', 'IP',
    (select id from public.branch_categories where slug = 'technology-commercialization'),
    'DIVISION', 'INTERNAL', '/pharmaceuticals', 'same_tab', 2, 'draft'
  ),
  (
    'innova-sci-smart-agriculture-food-safety',
    'InnovaSci Smart Agriculture & Food Safety', 'ISA&FS',
    (select id from public.branch_categories where slug = 'technology-commercialization'),
    'DIVISION', 'INTERNAL', '/technology/smart-agriculture-food-safety', 'same_tab', 3, 'draft'
  )
on conflict (slug) do nothing;

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('branches', '/branches', 'Branches', 'published', true, now())
on conflict (slug) do nothing;

insert into public.page_sections (page_id, type, position, data, status)
select p.id, 'hero', 1,
  jsonb_build_object(
    'eyebrow', 'BRANCHES',
    'heading', 'Our Branches',
    'body', 'Explore the education, research, technology, and commercialization ecosystem of InnovaSci AI Labs.'
  ), 'published'
from public.pages p
where p.slug = 'branches'
  and not exists (
    select 1 from public.page_sections s
    where s.page_id = p.id and s.type = 'hero' and s.archived_at is null
  );

insert into public.page_sections (page_id, type, position, data, status)
select p.id, 'cta', 2,
  jsonb_build_object(
    'heading', 'Explore the ecosystem',
    'body', 'Continue from our branches to the platforms we build, the partners we work with, and the teams behind them.',
    'links', jsonb_build_array(
      jsonb_build_object('label', 'Platforms', 'href', '/platforms'),
      jsonb_build_object('label', 'Collaborations & Partnerships', 'href', '/collaborations'),
      jsonb_build_object('label', 'Contact', 'href', '/contact')
    )
  ), 'published'
from public.pages p
where p.slug = 'branches'
  and not exists (
    select 1 from public.page_sections s
    where s.page_id = p.id and s.type = 'cta' and s.archived_at is null
  );

insert into public.seo_meta (content_type, content_id, title, description, canonical_path)
select 'pages', p.id, 'Branches',
  'Explore the education, research, technology, and commercialization ecosystem of InnovaSci AI Labs.',
  '/branches'
from public.pages p
where p.slug = 'branches'
on conflict (content_type, content_id) do nothing;
