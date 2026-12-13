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

update public.branches
set launch_status = 'live'
where destination_type = 'INTERNAL' and launch_status <> 'live';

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

-- BRANCH_01..06 structural pages (draft). Copy is added through the CMS.
insert into public.pages (slug, route, title, status, is_visible)
values
  ('pharmaceuticals', '/pharmaceuticals', 'Pharmaceuticals', 'draft', true),
  ('pharmaceuticals-about', '/pharmaceuticals/about', 'About Pharmaceuticals', 'draft', true),
  ('pharmaceuticals-pipeline', '/pharmaceuticals/pipeline', 'Pipeline', 'draft', true),
  ('pharmaceuticals-development', '/pharmaceuticals/development', 'Development', 'draft', true),
  ('pharmaceuticals-regulatory', '/pharmaceuticals/regulatory', 'Regulatory', 'draft', true),
  ('pharmaceuticals-cmc-manufacturing', '/pharmaceuticals/cmc-manufacturing', 'CMC & Manufacturing', 'draft', true),
  ('pharmaceuticals-quality', '/pharmaceuticals/quality', 'Quality', 'draft', true),
  ('pharmaceuticals-medical-affairs', '/pharmaceuticals/medical-affairs', 'Medical Affairs', 'draft', true),
  ('pharmaceuticals-drug-safety', '/pharmaceuticals/drug-safety', 'Drug Safety', 'draft', true),
  ('pharmaceuticals-market-access', '/pharmaceuticals/market-access', 'Market Access', 'draft', true),
  ('pharmaceuticals-products', '/pharmaceuticals/products', 'Products', 'draft', true),
  ('pharmaceuticals-commercialization', '/pharmaceuticals/commercialization', 'Commercialization', 'draft', true),
  ('pharmaceuticals-business-development', '/pharmaceuticals/business-development', 'Business Development', 'draft', true),
  ('pharmaceuticals-research-collaboration', '/pharmaceuticals/research-collaboration', 'Research Collaboration', 'draft', true),
  ('pharmaceuticals-patients-healthcare', '/pharmaceuticals/patients-healthcare', 'Patients & Healthcare', 'draft', true),
  ('pharmaceuticals-careers', '/pharmaceuticals/careers', 'Careers', 'draft', true),
  ('pharmaceuticals-news-insights', '/pharmaceuticals/news-insights', 'News & Insights', 'draft', true),
  ('pharmaceuticals-contact', '/pharmaceuticals/contact', 'Contact', 'draft', true),
  ('technology-smart-agriculture-food-safety', '/technology/smart-agriculture-food-safety', 'Smart Agriculture & Food Safety', 'draft', true),
  ('technology-smart-agriculture-food-safety-about', '/technology/smart-agriculture-food-safety/about', 'About ISA&FS', 'draft', true),
  ('technology-smart-agriculture-food-safety-portfolio', '/technology/smart-agriculture-food-safety/portfolio', 'Portfolio', 'draft', true),
  ('technology-smart-agriculture-food-safety-product-development', '/technology/smart-agriculture-food-safety/product-development', 'Product Development', 'draft', true),
  ('technology-smart-agriculture-food-safety-production-processing', '/technology/smart-agriculture-food-safety/production-processing', 'Production & Processing', 'draft', true),
  ('technology-smart-agriculture-food-safety-quality-food-safety', '/technology/smart-agriculture-food-safety/quality-food-safety', 'Quality & Food Safety', 'draft', true),
  ('technology-smart-agriculture-food-safety-regulatory-compliance', '/technology/smart-agriculture-food-safety/regulatory-compliance', 'Regulatory & Compliance', 'draft', true),
  ('technology-smart-agriculture-food-safety-market-access', '/technology/smart-agriculture-food-safety/market-access', 'Market Access', 'draft', true),
  ('technology-smart-agriculture-food-safety-commercialization', '/technology/smart-agriculture-food-safety/commercialization', 'Commercialization', 'draft', true),
  ('technology-smart-agriculture-food-safety-supply-chain', '/technology/smart-agriculture-food-safety/supply-chain', 'Supply Chain', 'draft', true),
  ('technology-smart-agriculture-food-safety-partnerships', '/technology/smart-agriculture-food-safety/partnerships', 'Partnerships', 'draft', true),
  ('technology-smart-agriculture-food-safety-rd-innovation', '/technology/smart-agriculture-food-safety/rd-innovation', 'R&D Innovation', 'draft', true),
  ('technology-smart-agriculture-food-safety-sustainability', '/technology/smart-agriculture-food-safety/sustainability', 'Sustainability', 'draft', true),
  ('technology-smart-agriculture-food-safety-farmers-customers', '/technology/smart-agriculture-food-safety/farmers-customers', 'Farmers & Customers', 'draft', true),
  ('technology-smart-agriculture-food-safety-product-stewardship', '/technology/smart-agriculture-food-safety/product-stewardship', 'Product Stewardship', 'draft', true),
  ('technology-smart-agriculture-food-safety-products', '/technology/smart-agriculture-food-safety/products', 'Products', 'draft', true),
  ('technology-smart-agriculture-food-safety-careers', '/technology/smart-agriculture-food-safety/careers', 'Careers', 'draft', true),
  ('technology-smart-agriculture-food-safety-news-events', '/technology/smart-agriculture-food-safety/news-events', 'News & Events', 'draft', true),
  ('technology-ai-scientific-technologies', '/technology/ai-scientific-technologies', 'AI & Scientific Technologies', 'draft', true),
  ('technology-ai-scientific-technologies-about', '/technology/ai-scientific-technologies/about', 'About IAI&ST', 'draft', true),
  ('technology-ai-scientific-technologies-products', '/technology/ai-scientific-technologies/products', 'Products', 'draft', true),
  ('technology-ai-scientific-technologies-lab-to-market', '/technology/ai-scientific-technologies/lab-to-market', 'Lab to Market', 'draft', true),
  ('technology-ai-scientific-technologies-quality-certification', '/technology/ai-scientific-technologies/quality-certification', 'Quality & Certification', 'draft', true),
  ('technology-ai-scientific-technologies-manufacturing-supply-chain', '/technology/ai-scientific-technologies/manufacturing-supply-chain', 'Manufacturing & Supply Chain', 'draft', true),
  ('technology-ai-scientific-technologies-markets', '/technology/ai-scientific-technologies/markets', 'Markets', 'draft', true),
  ('technology-ai-scientific-technologies-partners', '/technology/ai-scientific-technologies/partners', 'Partners', 'draft', true),
  ('technology-ai-scientific-technologies-service-support', '/technology/ai-scientific-technologies/service-support', 'Service & Support', 'draft', true),
  ('technology-ai-scientific-technologies-sustainability', '/technology/ai-scientific-technologies/sustainability', 'Sustainability', 'draft', true),
  ('technology-ai-scientific-technologies-licensing', '/technology/ai-scientific-technologies/licensing', 'Licensing', 'draft', true),
  ('technology-ai-scientific-technologies-research-interface', '/technology/ai-scientific-technologies/research-interface', 'Research Interface', 'draft', true),
  ('technology-ai-scientific-technologies-resources', '/technology/ai-scientific-technologies/resources', 'Resources', 'draft', true),
  ('technology-ai-scientific-technologies-news-events', '/technology/ai-scientific-technologies/news-events', 'News & Events', 'draft', true),
  ('technology-ai-scientific-technologies-careers', '/technology/ai-scientific-technologies/careers', 'Careers', 'draft', true),
  ('technology-ai-scientific-technologies-contact', '/technology/ai-scientific-technologies/contact', 'Contact', 'draft', true),
  ('research-iird', '/research/iird', 'IIR&D', 'draft', true),
  ('research-iird-about', '/research/iird/about', 'About IIR&D', 'draft', true),
  ('research-iird-departments', '/research/iird/departments', 'Departments', 'draft', true),
  ('research-iird-programs', '/research/iird/programs', 'Research Programs', 'draft', true),
  ('research-iird-projects', '/research/iird/projects', 'Research Projects', 'draft', true),
  ('research-iird-portfolio', '/research/iird/portfolio', 'Research Portfolio', 'draft', true),
  ('research-iird-laboratories', '/research/iird/laboratories', 'Laboratories', 'draft', true),
  ('research-iird-researchers', '/research/iird/researchers', 'Researchers', 'draft', true),
  ('research-iird-teams', '/research/iird/teams', 'Teams', 'draft', true),
  ('research-iird-leadership', '/research/iird/leadership', 'Scientific Leadership', 'draft', true),
  ('research-iird-facilities', '/research/iird/facilities', 'Shared Research Facilities', 'draft', true),
  ('research-iird-resources', '/research/iird/resources', 'Scientific Resources', 'draft', true),
  ('research-iird-technology', '/research/iird/technology', 'Technology & Innovation', 'draft', true),
  ('research-iird-technology-transfer', '/research/iird/technology/transfer', 'Technology Transfer', 'draft', true),
  ('research-iird-lifecycle', '/research/iird/lifecycle', 'Research Lifecycle', 'draft', true),
  ('research-iird-publications', '/research/iird/publications', 'Publications', 'draft', true),
  ('research-iird-partnerships', '/research/iird/partnerships', 'Partnerships', 'draft', true),
  ('research-iird-ip', '/research/iird/ip', 'Intellectual Property', 'draft', true),
  ('research-iird-news-events', '/research/iird/news-events', 'News & Events', 'draft', true),
  ('research-iird-careers', '/research/iird/careers', 'Careers', 'draft', true),
  ('research-iird-explore', '/research/iird/explore', 'Research Explorer', 'draft', true)

on conflict (slug) do nothing;

-- Branch sub-site navigation. All items are draft until the page is published.

insert into public.branch_nav_items (branch_id, route, label, display_order, is_visible, status)
select b.id, v.route, v.label, v.ord, true, 'draft'
from (values
  ('/pharmaceuticals', 'Home', 1),
  ('/pharmaceuticals/about', 'About', 2),
  ('/pharmaceuticals/pipeline', 'Pipeline', 3),
  ('/pharmaceuticals/development', 'Development', 4),
  ('/pharmaceuticals/regulatory', 'Regulatory', 5),
  ('/pharmaceuticals/cmc-manufacturing', 'CMC & Manufacturing', 6),
  ('/pharmaceuticals/quality', 'Quality', 7),
  ('/pharmaceuticals/medical-affairs', 'Medical Affairs', 8),
  ('/pharmaceuticals/drug-safety', 'Drug Safety', 9),
  ('/pharmaceuticals/market-access', 'Market Access', 10),
  ('/pharmaceuticals/products', 'Products', 11),
  ('/pharmaceuticals/commercialization', 'Commercialization', 12),
  ('/pharmaceuticals/business-development', 'Business Development', 13),
  ('/pharmaceuticals/research-collaboration', 'Research Collaboration', 14),
  ('/pharmaceuticals/patients-healthcare', 'Patients & Healthcare', 15),
  ('/pharmaceuticals/careers', 'Careers', 16),
  ('/pharmaceuticals/news-insights', 'News & Insights', 17),
  ('/pharmaceuticals/contact', 'Contact', 18)
) as v(route, label, ord)
join public.branches b on b.slug = 'innova-sci-pharmaceuticals'
on conflict (branch_id, route) do nothing;

insert into public.branch_nav_items (branch_id, route, label, display_order, is_visible, status)
select b.id, v.route, v.label, v.ord, true, 'draft'
from (values
  ('/technology/smart-agriculture-food-safety', 'Home', 1),
  ('/technology/smart-agriculture-food-safety/about', 'About', 2),
  ('/technology/smart-agriculture-food-safety/portfolio', 'Portfolio', 3),
  ('/technology/smart-agriculture-food-safety/product-development', 'Product Development', 4),
  ('/technology/smart-agriculture-food-safety/production-processing', 'Production & Processing', 5),
  ('/technology/smart-agriculture-food-safety/quality-food-safety', 'Quality & Food Safety', 6),
  ('/technology/smart-agriculture-food-safety/regulatory-compliance', 'Regulatory & Compliance', 7),
  ('/technology/smart-agriculture-food-safety/market-access', 'Market Access', 8),
  ('/technology/smart-agriculture-food-safety/commercialization', 'Commercialization', 9),
  ('/technology/smart-agriculture-food-safety/supply-chain', 'Supply Chain', 10),
  ('/technology/smart-agriculture-food-safety/partnerships', 'Partnerships', 11),
  ('/technology/smart-agriculture-food-safety/rd-innovation', 'R&D Innovation', 12),
  ('/technology/smart-agriculture-food-safety/sustainability', 'Sustainability', 13),
  ('/technology/smart-agriculture-food-safety/farmers-customers', 'Farmers & Customers', 14),
  ('/technology/smart-agriculture-food-safety/product-stewardship', 'Product Stewardship', 15),
  ('/technology/smart-agriculture-food-safety/products', 'Products', 16),
  ('/technology/smart-agriculture-food-safety/careers', 'Careers', 17),
  ('/technology/smart-agriculture-food-safety/news-events', 'News & Events', 18)
) as v(route, label, ord)
join public.branches b on b.slug = 'innova-sci-smart-agriculture-food-safety'
on conflict (branch_id, route) do nothing;

insert into public.branch_nav_items (branch_id, route, label, display_order, is_visible, status)
select b.id, v.route, v.label, v.ord, true, 'draft'
from (values
  ('/technology/ai-scientific-technologies', 'Home', 1),
  ('/technology/ai-scientific-technologies/about', 'About', 2),
  ('/technology/ai-scientific-technologies/products', 'Products', 3),
  ('/technology/ai-scientific-technologies/lab-to-market', 'Lab to Market', 4),
  ('/technology/ai-scientific-technologies/quality-certification', 'Quality & Certification', 5),
  ('/technology/ai-scientific-technologies/manufacturing-supply-chain', 'Manufacturing & Supply Chain', 6),
  ('/technology/ai-scientific-technologies/markets', 'Markets', 7),
  ('/technology/ai-scientific-technologies/partners', 'Partners', 8),
  ('/technology/ai-scientific-technologies/service-support', 'Service & Support', 9),
  ('/technology/ai-scientific-technologies/sustainability', 'Sustainability', 10),
  ('/technology/ai-scientific-technologies/licensing', 'Licensing', 11),
  ('/technology/ai-scientific-technologies/research-interface', 'Research Interface', 12),
  ('/technology/ai-scientific-technologies/resources', 'Resources', 13),
  ('/technology/ai-scientific-technologies/news-events', 'News & Events', 14),
  ('/technology/ai-scientific-technologies/careers', 'Careers', 15),
  ('/technology/ai-scientific-technologies/contact', 'Contact', 16)
) as v(route, label, ord)
join public.branches b on b.slug = 'innova-sci-ai-scientific-technologies'
on conflict (branch_id, route) do nothing;

insert into public.branch_nav_items (branch_id, route, label, display_order, is_visible, status)
select b.id, v.route, v.label, v.ord, true, 'draft'
from (values
  ('/research/iird', 'Home', 1),
  ('/research/iird/about', 'About the Institute', 2),
  ('/research/iird/departments', 'Research', 3),
  ('/research/iird/laboratories', 'Laboratories', 4),
  ('/research/iird/researchers', 'Scientists & Teams', 5),
  ('/research/iird/teams', 'Teams', 6),
  ('/research/iird/resources', 'Scientific Resources', 7),
  ('/research/iird/technology', 'Technology & Innovation', 8),
  ('/research/iird/publications', 'Publications', 9),
  ('/research/iird/partnerships', 'Partnerships', 10),
  ('/research/iird/ip', 'Intellectual Property', 11),
  ('/research/iird/news-events', 'News & Events', 12),
  ('/research/iird/careers', 'Careers', 13)
) as v(route, label, ord)
join public.branches b on b.slug = 'innova-sci-institute-of-research-development'
on conflict (branch_id, route) do nothing;

-- Branch taxonomy: labels only, all draft. No assets, products, partners or claims.
insert into public.pharma_departments (slug, name, is_independent_function, display_order, status)
values
  ('executive-leadership','Executive Leadership',false,1,'draft'),
  ('therapeutic-development','Therapeutic Development',false,2,'draft'),
  ('clinical-development','Clinical Development',false,3,'draft'),
  ('clinical-operations','Clinical Operations',false,4,'draft'),
  ('regulatory-affairs','Regulatory Affairs',false,5,'draft'),
  ('cmc-manufacturing','CMC & Manufacturing',false,6,'draft'),
  ('quality','Quality',true,7,'draft'),
  ('medical-affairs','Medical Affairs',false,8,'draft'),
  ('pharmacovigilance','Pharmacovigilance',false,9,'draft'),
  ('market-access','Market Access',false,10,'draft'),
  ('commercial','Commercial',false,11,'draft'),
  ('business-development','Business Development',false,12,'draft'),
  ('supply-chain','Supply Chain',false,13,'draft'),
  ('legal-ip','Legal & IP',false,14,'draft'),
  ('corporate-operations','Corporate Operations',false,15,'draft')
on conflict (slug) do nothing;

insert into public.pharma_overview_stages (position, label, status)
values
  (1,'Discover','draft'),(2,'Develop','draft'),(3,'Validate','draft'),(4,'Regulate','draft'),
  (5,'Access','draft'),(6,'Deliver','draft'),(7,'Protect','draft')
on conflict (position) do nothing;

insert into public.pharma_lifecycle_stages (key, label, position, lane, loops_to_rd, status)
values
  ('discovery','Discovery',1,'institute',false,'draft'),
  ('validation','Validation',2,'institute',false,'draft'),
  ('candidate','Candidate',3,'bridge',false,'draft'),
  ('development-handoff','Development Handoff',4,'bridge',false,'draft'),
  ('internal-development','Internal Development',5,'main',false,'draft'),
  ('licensing-partnership','Licensing / Partnership',6,'main',false,'draft'),
  ('clinical-development','Clinical Development',7,'main',false,'draft'),
  ('regulatory','Regulatory',8,'main',false,'draft'),
  ('cmc-manufacturing','CMC / Manufacturing',9,'main',false,'draft'),
  ('quality','Quality',10,'main',false,'draft'),
  ('market-access','Market Access',11,'main',false,'draft'),
  ('commercialization','Commercialization',12,'main',false,'draft'),
  ('market','Market',13,'post_market',false,'draft'),
  ('pharmacovigilance','Pharmacovigilance',14,'post_market',false,'draft'),
  ('patient-safety','Patient Safety',15,'post_market',false,'draft'),
  ('real-world-evidence','Real-World Evidence',16,'loop',true,'draft'),
  ('future-development','Future Development',17,'loop',true,'draft')
on conflict (key) do nothing;

insert into public.pharma_topics (section_key, label, display_order, status)
select v.section_key, v.label, v.ord, 'draft'
from (values
  ('development','Asset Evaluation',1),('development','Translational Strategy',2),('development','Development Planning',3),
  ('development','Biomarker & Indication Strategy',4),('development','Milestones',5),('development','Portfolio Prioritization',6),
  ('regulatory','Regulatory Affairs',1),('regulatory','Regulatory Strategy',2),('regulatory','Health Authority Engagement',3),
  ('regulatory','Submissions',4),('regulatory','Compliance',5),
  ('cmc_manufacturing','CMC',1),('cmc_manufacturing','Process Development',2),('cmc_manufacturing','Formulation Development',3),
  ('cmc_manufacturing','Analytical Development',4),('cmc_manufacturing','Technology Transfer',5),('cmc_manufacturing','Manufacturing',6),('cmc_manufacturing','Supply',7),
  ('quality','QA',1),('quality','QC',2),('quality','QMS',3),('quality','GxP',4),('quality','Audits',5),('quality','Inspections',6),('quality','Supplier Quality',7),('quality','Continuous Improvement',8),
  ('medical_affairs','Medical Strategy',1),('medical_affairs','Medical Information',2),('medical_affairs','Scientific Communications',3),('medical_affairs','KOL & Investigator Engagement',4),('medical_affairs','Medical Education',5),('medical_affairs','Evidence Generation',6),
  ('drug_safety','Pharmacovigilance',1),('drug_safety','Adverse Event Management',2),('drug_safety','Surveillance',3),('drug_safety','Signal Detection',4),('drug_safety','Risk Management',5),('drug_safety','Reporting',6),('drug_safety','Post-Market Surveillance',7),
  ('market_access','Health Economics',1),('market_access','Outcomes Research',2),('market_access','Pricing',3),('market_access','Reimbursement',4),('market_access','Payer',5),('market_access','Access',6),
  ('commercialization','Launch',1),('commercialization','Market Development',2),('commercialization','Commercial Planning',3),('commercialization','Brand',4),('commercialization','Marketing',5),('commercialization','Sales',6),('commercialization','Distribution',7),
  ('business_development','Licensing In',1),('business_development','Licensing Out',2),('business_development','Co-Development',3),('business_development','Asset Acquisition',4),('business_development','Alliances',5)
) as v(section_key,label,ord)
where not exists (select 1 from public.pharma_topics t where t.section_key = v.section_key and t.label = v.label and t.archived_at is null);

insert into public.safs_portfolio_categories (slug, name, display_order, status)
values
  ('seeds-planting-materials','Seeds & Planting Materials',1,'draft'),
  ('crop-varieties','Crop Varieties',2,'draft'),
  ('crop-improvement','Crop Improvement',3,'draft'),
  ('cross-bred-varieties','Cross-Bred Varieties',4,'draft'),
  ('biofertilizers','Biofertilizers',5,'draft'),
  ('biopesticides','Biopesticides',6,'draft'),
  ('biocontrol-products','Biocontrol Products',7,'draft'),
  ('biostimulants','Biostimulants',8,'draft'),
  ('soil-health-products','Soil Health Products',9,'draft'),
  ('agricultural-inputs','Agricultural Inputs',10,'draft'),
  ('plant-biotechnology-products','Plant Biotechnology Products',11,'draft'),
  ('food-products','Food Products',12,'draft'),
  ('food-ingredients','Food Ingredients',13,'draft'),
  ('smart-agriculture-solutions','Smart Agriculture Solutions',14,'draft')
on conflict (slug) do nothing;

insert into public.safs_lifecycle_stages (key, label, position, lane, loops_to_rd, status)
values
  ('discovery','Discovery',1,'institute',false,'draft'),
  ('validation','Validation',2,'institute',false,'draft'),
  ('development-handoff','Development Handoff',3,'bridge',false,'draft'),
  ('product-development','Product Development',4,'main',false,'draft'),
  ('production-processing','Production & Processing',5,'main',false,'draft'),
  ('quality-food-safety','Quality & Food Safety',6,'main',false,'draft'),
  ('regulatory-compliance','Regulatory & Compliance',7,'main',false,'draft'),
  ('market-access','Market Access',8,'main',false,'draft'),
  ('commercialization','Commercialization',9,'main',false,'draft'),
  ('market','Market',10,'post_market',false,'draft'),
  ('stewardship','Product Stewardship',11,'loop',true,'draft')
on conflict (key) do nothing;

insert into public.safs_topics (section_key, label, display_order, status)
select v.section_key, v.label, v.ord, 'draft'
from (values
  ('product_development','Seed Development',1),('product_development','Crop Improvement',2),('product_development','Cross-Breeding Programs',3),
  ('product_development','Variety Development',4),('product_development','Bio-Input Development',5),('product_development','Soil Health',6),
  ('product_development','Agricultural Input',7),('product_development','Food Product & Ingredient',8),('product_development','Product Optimization',9),('product_development','Product Lifecycle Management',10),
  ('production_processing','Seed Multiplication',1),('production_processing','Crop Production',2),('production_processing','Bio-Input Production',3),
  ('production_processing','Post-Harvest',4),('production_processing','Processing',5),('production_processing','Food Manufacturing',6),('production_processing','Packaging',7),('production_processing','Storage',8),
  ('quality_food_safety','QA',1),('quality_food_safety','QC',2),('quality_food_safety','Food Quality',3),('quality_food_safety','Microbiological Safety',4),
  ('quality_food_safety','Contaminant Control',5),('quality_food_safety','Testing Coordination',6),('quality_food_safety','Traceability',7),('quality_food_safety','Supplier Quality',8),
  ('quality_food_safety','Standards',9),('quality_food_safety','FSMS',10),('quality_food_safety','Seed Quality',11),('quality_food_safety','Input Quality',12),
  ('regulatory_compliance','Agricultural Regulatory Affairs',1),('regulatory_compliance','Seed Regulatory Affairs',2),('regulatory_compliance','Fertilizer Regulatory Affairs',3),
  ('regulatory_compliance','Biopesticide Regulatory Affairs',4),('regulatory_compliance','Food Regulatory Affairs',5),('regulatory_compliance','Registration',6),('regulatory_compliance','Documentation',7),
  ('market_access','Market Access',1),('market_access','Pricing',2),('market_access','Reimbursement',3),('market_access','Distribution',4),
  ('commercialization','Commercial Planning',1),('commercialization','Market Development',2),('commercialization','Brand',3),('commercialization','Sales',4),
  ('supply_chain','Sourcing',1),('supply_chain','Logistics',2),('supply_chain','Inventory',3),('supply_chain','Traceability',4),
  ('farmers_customers','Farmer Programs',1),('farmers_customers','Support',2),('farmers_customers','Product Education',3),('farmers_customers','Knowledge',4),('farmers_customers','Technical Support',5),('farmers_customers','Customer Support',6),
  ('product_stewardship','Monitoring',1),('product_stewardship','Loop Explainer',2),('product_stewardship','Aggregate Insights',3)
) as v(section_key,label,ord)
where not exists (select 1 from public.safs_topics t where t.section_key = v.section_key and t.label = v.label and t.archived_at is null);

insert into public.iaist_product_lines (slug, name, origin_label, is_baseline, display_order, status)
values
  ('solar-pv','Solar PV','Solar PV Materials',true,1,'draft'),
  ('batteries','Batteries','High-Performance Battery Materials',true,2,'draft'),
  ('sensor-devices','Sensor Devices','Sensor Instrument Materials',true,3,'draft')
on conflict (slug) do nothing;

insert into public.iaist_org_units (slug, name, display_order, status)
values
  ('executive-leadership','Executive Leadership',1,'draft'),
  ('product-engineering','Product Engineering',2,'draft'),
  ('quality-safety','Quality, Safety & Certification',3,'draft'),
  ('manufacturing','Manufacturing',4,'draft'),
  ('supply-chain','Supply Chain',5,'draft'),
  ('markets-sales','Markets & Sales',6,'draft'),
  ('partnerships','Partnerships',7,'draft'),
  ('service-support','Service & Support',8,'draft')
on conflict (slug) do nothing;

insert into public.iaist_lifecycle_stages (line_id, key, label, position, loops_to_rd, status)
select l.id, v.key, v.label, v.position, v.loops_to_rd, 'draft'
from (values
  ('solar-pv','handoff','Handoff',1,false),('solar-pv','cell-module-design','Cell / Module Design',2,false),
  ('solar-pv','prototype','Prototype',3,false),('solar-pv','pilot-line','Pilot Line',4,false),
  ('solar-pv','qualification','Qualification & Reliability Testing',5,false),('solar-pv','certification','Certification',6,false),
  ('solar-pv','scale-up','Scale-up',7,false),('solar-pv','commercial','Commercial',8,false),
  ('batteries','handoff','Handoff',1,false),('batteries','cell-design','Cell Design',2,false),
  ('batteries','prototype','Prototype',3,false),('batteries','testing','Performance, Safety & Abuse Testing',4,false),
  ('batteries','module-pack','Module / Pack Integration',5,false),('batteries','certification','Transport & Safety Certification',6,false),
  ('batteries','scale-up','Scale-up',7,false),('batteries','commercial','Commercial',8,false),
  ('sensor-devices','handoff','Handoff',1,false),('sensor-devices','device-design','Device Design',2,false),
  ('sensor-devices','prototype','Prototype',3,false),('sensor-devices','validation','Calibration & Validation',4,false),
  ('sensor-devices','reliability','Reliability Testing',5,false),('sensor-devices','certification','Certification / Metrology',6,false),
  ('sensor-devices','scale-up','Scale-up',7,false),('sensor-devices','commercial','Commercial',8,false)
) as v(line_slug,key,label,position,loops_to_rd)
join public.iaist_product_lines l on l.slug = v.line_slug
on conflict (line_id, key) do nothing;

insert into public.iaist_topics (section_key, label, display_order, status)
select v.section_key, v.label, v.ord, 'draft'
from (values
  ('quality_certification','QA',1),('quality_certification','QC',2),('quality_certification','QMS',3),('quality_certification','Product Safety',4),
  ('quality_certification','Battery Safety',5),('quality_certification','Hazard Communication',6),('quality_certification','Test Reports',7),
  ('quality_certification','Certifications',8),('quality_certification','Conformity',9),('quality_certification','Standards Families',10),
  ('quality_certification','SDS',11),('quality_certification','Recall / Field Action',12),('quality_certification','Audit & Traceability',13),
  ('manufacturing_supply_chain','In-House Pilot Production',1),('manufacturing_supply_chain','In-House Production',2),('manufacturing_supply_chain','Partner Manufacturing',3),
  ('manufacturing_supply_chain','Contract Manufacturing',4),('manufacturing_supply_chain','Sourcing',5),('manufacturing_supply_chain','Suppliers',6),
  ('manufacturing_supply_chain','Logistics',7),('manufacturing_supply_chain','Inventory',8),('manufacturing_supply_chain','Traceability',9),
  ('markets','Solar PV',1),('markets','Batteries',2),('markets','Sensor Devices',3),
  ('partners','Channel Partners',1),('partners','Integrators & Installers',2),('partners','OEM Customers',3),('partners','Distributors',4),
  ('service_support','Support',1),('service_support','Warranty',2),('service_support','Installation Guidance',3),('service_support','Manuals',4),
  ('service_support','Spare Parts',5),('service_support','Field Service',6),('service_support','RMA',7),
  ('sustainability','Take-Back',1),('sustainability','Recycling',2),('sustainability','Responsible Sourcing',3),('sustainability','LCA',4),
  ('licensing','OEM Licence',1),('licensing','Co-Development',2),('licensing','Manufacturing Licence',3),
  ('lab_to_market','Technology Laboratory Origin',1),('lab_to_market','Technology Handoff',2),('lab_to_market','Lifecycle',3),
  ('lab_to_market','Engineering',4),('lab_to_market','Prototyping',5),('lab_to_market','Testing',6)
) as v(section_key,label,ord)
where not exists (select 1 from public.iaist_topics t where t.section_key = v.section_key and t.label = v.label and t.archived_at is null);

insert into public.iaist_retired_paths (path, http_status, note)
values
  ('/technology/ai-scientific-technologies/ai-models',410,'Retired AI commercialization route'),
  ('/technology/ai-scientific-technologies/api',410,'Retired API route'),
  ('/technology/ai-scientific-technologies/sdk',410,'Retired SDK route'),
  ('/technology/ai-scientific-technologies/developer-portal',410,'Retired developer portal'),
  ('/technology/ai-scientific-technologies/marketplace',410,'Marketplace lives on the ModelGateway platform page'),
  ('/technology/ai-scientific-technologies/billing',410,'Retired billing route')
on conflict (path) do nothing;

-- ---------------------------------------------------------------------------
-- About structural seed. The page shell, 18 locked section rows,
-- grouped navigation, story stage taxonomy and settings only. No values,
-- people, locations, milestones with dates or impact metrics are seeded.
-- ---------------------------------------------------------------------------

insert into public.pages (slug, route, title, status, is_visible, published_at)
values ('about', '/about', 'About InnovaSci', 'published', true, now())
on conflict (slug) do nothing;

insert into public.about_sections (page_id, section_type, display_order, status)
select p.id, v.section_type::public.about_section_type, v.ord, 'draft'
from public.pages p
cross join (values
  ('hero', 1), ('company_intro', 2), ('mission', 3), ('vision', 4),
  ('values_grid', 5), ('story_timeline', 6), ('what_we_build', 7),
  ('scientific_ecosystem', 8), ('organization_tree', 9), ('people_grid', 10),
  ('research_teaser', 11), ('technology_teaser', 12), ('global_presence', 13),
  ('partnerships_teaser', 14), ('impact_metrics', 15), ('milestones', 16),
  ('latest_news', 17), ('cta', 18)
) as v(section_type, ord)
where p.slug = 'about'
  and not exists (
    select 1 from public.about_sections s
    where s.page_id = p.id and s.display_order = v.ord
  );

insert into public.about_menu_items (group_label, group_order, label, route, display_order, is_visible)
values
  ('COMPANY', 1, 'About InnovaSci', '/about', 1, true),
  ('COMPANY', 1, 'Our Story', '/about/story', 2, true),
  ('COMPANY', 1, 'Mission & Vision', '/about/mission', 3, true),
  ('COMPANY', 1, 'Values', '/about/values', 4, true),
  ('SCIENCE & INNOVATION', 2, 'Our Science', '/about/science', 1, true),
  ('SCIENCE & INNOVATION', 2, 'Research & Development', '/research', 2, true),
  ('SCIENCE & INNOVATION', 2, 'Technology Ecosystem', '/about/science#technology-ecosystem', 3, true),
  ('PEOPLE & ORGANIZATION', 3, 'Leadership', '/about/leadership', 1, true),
  ('PEOPLE & ORGANIZATION', 3, 'Team', '/about/team', 2, true),
  ('PEOPLE & ORGANIZATION', 3, 'Organization', '/about/organization', 3, true),
  ('GLOBAL & IMPACT', 4, 'Global Presence', '/about/presence', 1, true),
  ('GLOBAL & IMPACT', 4, 'Collaborations & Partnerships', '/collaborations', 2, true),
  ('GLOBAL & IMPACT', 4, 'Impact', '/about/impact', 3, true)
on conflict (group_label, label, route) do nothing;

insert into public.about_milestones (kind, stage_label, title, display_order, status)
select 'story', v.stage_label, v.stage_label, v.ord, 'draft'
from (values
  ('Foundation', 1),
  ('Early Research', 2),
  ('Platform Development (LifeSynthara, AgriIntelliX)', 3),
  ('Infrastructure (ISCF, LabSynape, ModelForge, ModelGateway)', 4),
  ('Expansion (Education, Research, Technology Commercialization)', 5)
) as v(stage_label, ord)
where not exists (
  select 1 from public.about_milestones m
  where m.kind = 'story' and m.stage_label = v.stage_label and m.archived_at is null
);

insert into public.about_settings (key, value)
values
  ('embed_hosts', '[]'::jsonb),
  ('awards_enabled', 'false'::jsonb)
on conflict (key) do nothing;
