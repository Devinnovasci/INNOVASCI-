-- Test/e2e fixture ONLY. Never loaded by supabase db reset or production seed.
-- It publishes the structural platform shells and adds only the capabilities,
-- sub-component names and relationships that the Platforms master prompt names.
-- Run with the database owner (psql) after `supabase db reset`.

update public.platform_categories set status = 'published';
update public.platforms set status = 'published';

update public.platforms set featured = true where slug = 'lifesynthara';

insert into public.platform_capabilities (platform_id, label, display_order, status)
select p.id, v.label, v.ord, 'published'
from public.platforms p
join (values
  ('lifesynthara', 'Drug Discovery', 1),
  ('lifesynthara', 'Molecular Design', 2),
  ('lifesynthara', 'Protein Engineering', 3),
  ('agriintellix', 'Crop Intelligence', 1),
  ('agriintellix', 'Plant Science', 2),
  ('iscf', 'Job scheduling', 1),
  ('iscf', 'Resource allocation', 2),
  ('iscf', 'Checkpointing', 3),
  ('labsynape', 'Experiment planning', 1),
  ('labsynape', 'Workflow orchestration', 2),
  ('labsynape', 'Instrument integration', 3),
  ('modelforge', 'Model training', 1),
  ('modelforge', 'Fine-tuning', 2),
  ('modelforge', 'Evaluation', 3),
  ('modelgateway', 'Model routing', 1),
  ('modelgateway', 'API keys', 2),
  ('modelgateway', 'Usage metering', 3),
  ('virtual-labs', 'Virtual laboratories', 1),
  ('virtual-labs', 'Simulations', 2),
  ('virtual-labs', 'Virtual instruments', 3)
) as v(slug, label, ord) on v.slug = p.slug
where not exists (
  select 1 from public.platform_capabilities c where c.platform_id = p.id and c.label = v.label
);

insert into public.platform_components (parent_platform_id, name, display_order, status)
select p.id, v.name, v.ord, 'published'
from public.platforms p
join (values
  ('lifesynthara', 'LifeSynapse', 1),
  ('lifesynthara', 'PhysiQ', 2),
  ('lifesynthara', 'BioSignal', 3),
  ('lifesynthara', 'TheraGuard', 4),
  ('lifesynthara', 'MolecuLoom', 5),
  ('lifesynthara', 'BioLoop', 6),
  ('lifesynthara', 'BioWeave', 7),
  ('lifesynthara', 'Clinova', 8),
  ('lifesynthara', 'LifeDataMesh', 9),
  ('lifesynthara', 'Intent-to-Therapy', 10)
) as v(slug, name, ord) on v.slug = p.slug
where not exists (
  select 1 from public.platform_components c where c.parent_platform_id = p.id and c.name = v.name
);

insert into public.platform_relationships (from_platform_id, to_platform_id, kind, display_order, status)
select f.id, t.id, v.kind::public.relationship_kind, v.ord, 'published'
from (values
  ('iscf', 'modelforge', 'provisions_compute', 1),
  ('iscf', 'lifesynthara', 'provisions_compute', 2),
  ('iscf', 'labsynape', 'provisions_compute', 3),
  ('iscf', 'virtual-labs', 'provisions_compute', 4),
  ('modelforge', 'modelgateway', 'produces_for', 5),
  ('modelgateway', 'modelforge', 'serves_models', 6),
  ('lifesynthara', 'modelgateway', 'consumes_models', 7),
  ('virtual-labs', 'iscf', 'uses', 8)
) as v(from_slug, to_slug, kind, ord)
join public.platforms f on f.slug = v.from_slug
join public.platforms t on t.slug = v.to_slug
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Pipelines fixture (test/e2e only). Generic records used to exercise the
-- CMS-driven pages. These are not production seed data.
-- ---------------------------------------------------------------------------

insert into public.pipeline_stage_templates (name, platform_id, status)
select v.name, p.id, 'published'
from (values
  ('LifeSynthara Discovery & Development', 'lifesynthara'),
  ('AgriIntelliX Seed Development', 'agriintellix'),
  ('AgriIntelliX Crop Breeding', 'agriintellix'),
  ('AgriIntelliX Biological Crop Nutrition', 'agriintellix'),
  ('AgriIntelliX Biological Crop Protection', 'agriintellix')
) as v(name, platform_slug)
join public.platforms p on p.slug = v.platform_slug
on conflict (name) do update set status = excluded.status, platform_id = excluded.platform_id;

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
on conflict (template_id, key) do update set
  position = excluded.position,
  label = excluded.label,
  filter_group = excluded.filter_group,
  is_advanced = excluded.is_advanced;

insert into public.pipelines
  (platform_id, stage_template_id, name, slug, domain, domain_slug, pipeline_type,
   end_product_type, description, featured, display_order, status)
select
  p.id, t.id, v.name, v.slug, v.domain, v.domain_slug, v.pipeline_type,
  v.end_product_type, v.description, v.featured, v.display_order, 'published'
from (values
  ('lifesynthara', 'LifeSynthara Discovery & Development', 'LifeSynthara Pipeline', 'lifesynthara', null, null, 'therapeutic', null, 'Fixture pipeline for the LifeSynthara platform.', true, 1),
  ('agriintellix', 'AgriIntelliX Seed Development', 'Seed Development Pipeline', 'seed-development', 'Seed Development', 'seed-development', 'agricultural', 'Improved Seed', 'Fixture pipeline for the Seed Development domain.', true, 1),
  ('agriintellix', 'AgriIntelliX Crop Breeding', 'Crop Breeding Pipeline', 'crop-breeding', 'Crop Breeding', 'crop-breeding', 'agricultural', 'New Crop Variety', 'Fixture pipeline for the Crop Breeding domain.', false, 2),
  ('agriintellix', 'AgriIntelliX Biological Crop Nutrition', 'Biological Crop Nutrition Pipeline', 'biological-crop-nutrition', 'Biological Crop Nutrition', 'biological-crop-nutrition', 'agricultural', 'Biofertilizer', 'Fixture pipeline for the Biological Crop Nutrition domain.', false, 3),
  ('agriintellix', 'AgriIntelliX Biological Crop Protection', 'Biological Crop Protection Pipeline', 'biological-crop-protection', 'Biological Crop Protection', 'biological-crop-protection', 'agricultural', 'Biopesticide', 'Fixture pipeline for the Biological Crop Protection domain.', false, 4)
) as v(platform_slug, template_name, name, slug, domain, domain_slug, pipeline_type, end_product_type, description, featured, display_order)
join public.platforms p on p.slug = v.platform_slug
join public.pipeline_stage_templates t on t.name = v.template_name
on conflict (platform_id, slug) do update set
  stage_template_id = excluded.stage_template_id,
  name = excluded.name,
  domain = excluded.domain,
  domain_slug = excluded.domain_slug,
  pipeline_type = excluded.pipeline_type,
  end_product_type = excluded.end_product_type,
  description = excluded.description,
  featured = excluded.featured,
  display_order = excluded.display_order,
  status = excluded.status;

insert into public.programs
  (pipeline_id, platform_id, name, slug, program_type, scientific_domain, description,
   current_stage_key, status, priority, featured, product_type, status_content)
select
  pl.id, pl.platform_id, v.name, v.slug, v.program_type, v.scientific_domain, v.description,
  v.current_stage_key, 'active', v.priority, v.featured, v.product_type, 'published'
from (values
  ('lifesynthara', 'Discovery Program', 'discovery-program', 'therapeutic', array['Computational life sciences'], 'Fixture record used to verify the Pipelines module.', 'lead-optimization', 10, true, null),
  ('seed-development', 'Seed Development Program', 'seed-development-program', 'Seed Development', array['Seed Development'], 'Fixture record used to verify the Pipelines module.', 'laboratory-validation', 10, false, 'Improved Seed'),
  ('crop-breeding', 'Crop Breeding Program', 'crop-breeding-program', 'Crop Breeding', array['Crop Breeding'], 'Fixture record used to verify the Pipelines module.', 'computational-design', 10, false, 'New Crop Variety'),
  ('biological-crop-nutrition', 'Biological Crop Nutrition Program', 'biological-crop-nutrition-program', 'Biological Crop Nutrition', array['Biological Crop Nutrition'], 'Fixture record used to verify the Pipelines module.', 'greenhouse-validation', 10, false, 'Biofertilizer'),
  ('biological-crop-protection', 'Biological Crop Protection Program', 'biological-crop-protection-program', 'Biological Crop Protection', array['Biological Crop Protection'], 'Fixture record used to verify the Pipelines module.', 'field-validation', 10, false, 'Biopesticide')
) as v(pipeline_slug, name, slug, program_type, scientific_domain, description, current_stage_key, priority, featured, product_type)
join public.pipelines pl on pl.slug = v.pipeline_slug
on conflict (pipeline_id, slug) do nothing;

insert into public.program_milestones (program_id, stage_key, state, title, status)
select g.id, v.stage_key, v.state::public.milestone_state, v.title, 'published'
from (values
  ('discovery-program', 'lead-optimization', 'active', 'Lead optimization in progress'),
  ('seed-development-program', 'laboratory-validation', 'active', 'Laboratory validation in progress')
) as v(program_slug, stage_key, state, title)
join public.programs g on g.slug = v.program_slug
on conflict do nothing;
