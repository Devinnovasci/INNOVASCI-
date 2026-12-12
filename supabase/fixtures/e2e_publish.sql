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
on conflict do nothing;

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
on conflict do nothing;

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
