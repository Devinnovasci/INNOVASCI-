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
