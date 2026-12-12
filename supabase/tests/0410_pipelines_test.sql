begin;
select no_plan();

-- ---------------------------------------------------------------------------
-- Structural seed: enums only, no pipelines/templates/programs
-- ---------------------------------------------------------------------------
select is((select count(*) from public.pipeline_stage_templates), 5::bigint,
  'five structural stage templates are seeded');
select is((select count(*) from public.pipelines), 5::bigint,
  'five structural pipeline shells are seeded');
select is((select count(*) from public.programs), 0::bigint,
  'no programs are seeded');
select is((select count(*) from unnest(enum_range(null::public.program_status))), 7::bigint,
  'program status enum has the locked values');
select is((select count(*) from unnest(enum_range(null::public.partnership_status))), 6::bigint,
  'partnership status enum has the locked values');
select is(
  (select count(*) from information_schema.columns
   where table_schema = 'public' and table_name = 'v_public_programs'
     and column_name like 'partnership_confirmed%'),
  0::bigint,
  'the public program view omits confirmation columns'
);

-- Keep the rest of this file independent from the structural seed.
delete from public.pipelines;
delete from public.pipeline_stage_templates;

-- Test principals ------------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'super@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'system@example.test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'content@example.test');
update public.profiles set role = 'super_admin' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.profiles set role = 'system_admin' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
update public.profiles set role = 'content_admin' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

-- ---------------------------------------------------------------------------
-- Super Admin publishes the two platform records used by the tests
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select lives_ok($$update public.platform_categories set status = 'published'$$,
  'super admin publishes platform categories');
select lives_ok($$update public.platforms set status = 'published'
  where slug in ('lifesynthara', 'agriintellix')$$,
  'super admin publishes the test platforms');

-- Stage templates and stages ------------------------------------------------
insert into public.pipeline_stage_templates (name, platform_id, status)
select 'Life Test Template', id, 'draft' from public.platforms where slug = 'lifesynthara';
insert into public.pipeline_stage_templates (name, platform_id, status)
select 'Agri Test Template', id, 'draft' from public.platforms where slug = 'agriintellix';

insert into public.pipeline_stage_template_stages
  (template_id, position, key, label, filter_group, is_advanced)
select t.id, v.position, v.key, v.label, v.group_name, v.advanced
from public.pipeline_stage_templates t
join (values
  ('Life Test Template', 1, 'discovery', 'Discovery', 'Discovery', false),
  ('Life Test Template', 2, 'lead-optimization', 'Lead Optimization', 'Preclinical', false),
  ('Life Test Template', 3, 'phase-i', 'Phase I', 'Clinical', true),
  ('Agri Test Template', 1, 'research', 'Research', 'Research', false),
  ('Agri Test Template', 2, 'laboratory-validation', 'Laboratory Validation', 'Laboratory', false),
  ('Agri Test Template', 3, 'greenhouse-validation', 'Greenhouse Validation', 'Greenhouse', true)
) as v(template_name, position, key, label, group_name, advanced) on v.template_name = t.name;

select is(
  (select count(*) from public.pipeline_stage_template_stages),
  6::bigint,
  'stage templates contain their own ordered stages'
);

select throws_ok(
  $$insert into public.pipelines (platform_id, name, slug, status)
    select id, 'No Template Pipeline', 'no-template', 'published' from public.platforms where slug = 'lifesynthara'$$,
  '23514',
  null,
  'a pipeline cannot publish without a stage template'
);

select throws_ok(
  $$insert into public.pipelines (platform_id, stage_template_id, name, slug, status)
    select p.id, t.id, 'Draft Template Pipeline', 'draft-template', 'published'
    from public.platforms p, public.pipeline_stage_templates t
    where p.slug = 'lifesynthara' and t.name = 'Life Test Template'$$,
  '23514',
  null,
  'a pipeline cannot publish with a draft stage template'
);

select throws_ok(
  $$insert into public.pipelines (platform_id, stage_template_id, name, slug, status)
    select p.id, t.id, 'Draft Platform Pipeline', 'draft-platform', 'published'
    from public.platforms p, public.pipeline_stage_templates t
    where p.slug = 'iscf' and t.name = 'Life Test Template'$$,
  '23514',
  null,
  'a pipeline cannot publish under an unpublished platform'
);

select lives_ok($$update public.pipeline_stage_templates set status = 'published'$$,
  'super admin publishes the stage templates');

insert into public.pipelines
  (platform_id, stage_template_id, name, slug, domain, domain_slug, pipeline_type,
   end_product_type, description, featured, display_order, status)
select p.id, t.id, 'Life Test Pipeline', 'life-test', null, null, 'therapeutic', null,
  'A test pipeline.', true, 1, 'published'
from public.platforms p, public.pipeline_stage_templates t
where p.slug = 'lifesynthara' and t.name = 'Life Test Template';

insert into public.pipelines
  (platform_id, stage_template_id, name, slug, domain, domain_slug, pipeline_type,
   end_product_type, description, featured, display_order, status)
select p.id, t.id, v.name, v.slug, v.domain, v.domain_slug, 'agricultural', v.end_product,
  'A test domain pipeline.', false, v.ord, 'published'
from public.platforms p
join public.pipeline_stage_templates t on t.name = 'Agri Test Template'
cross join (values
  ('Seed Development Pipeline', 'seed-development', 'Seed Development', 'seed-development', 'Improved Seed', 1),
  ('Crop Breeding Pipeline', 'crop-breeding', 'Crop Breeding', 'crop-breeding', 'New Crop Variety', 2),
  ('Biological Crop Nutrition Pipeline', 'biological-crop-nutrition', 'Biological Crop Nutrition', 'biological-crop-nutrition', 'Biofertilizer', 3),
  ('Biological Crop Protection Pipeline', 'biological-crop-protection', 'Biological Crop Protection', 'biological-crop-protection', 'Biopesticide', 4)
) as v(name, slug, domain, domain_slug, end_product, ord)
where p.slug = 'agriintellix';

select is((select count(*) from public.pipelines), 5::bigint,
  'one LifeSynthara pipeline and four AgriIntelliX domain pipelines exist');
select is(
  (select count(*) from public.pipelines where platform_id = (select id from public.platforms where slug = 'agriintellix')),
  4::bigint,
  'the four AgriIntelliX domains remain separate pipelines'
);
select is(
  (select end_product_type from public.pipelines where domain_slug = 'seed-development'),
  'Improved Seed',
  'Seed Development has its own end product'
);

select throws_ok(
  $$insert into public.pipelines (platform_id, name, slug)
    select id, 'Second Domainless', 'second-domainless' from public.platforms where slug = 'lifesynthara'$$,
  '23505',
  null,
  'a platform has at most one domainless pipeline'
);
-- ---------------------------------------------------------------------------
-- Program integrity, stage isolation and template changes
-- ---------------------------------------------------------------------------
select throws_ok(
  $$insert into public.programs (pipeline_id, name, slug, current_stage_key, status_content)
    select id, 'Bad Stage', 'bad-stage', 'greenhouse-validation', 'draft' from public.pipelines where slug = 'life-test'$$,
  '23514',
  null,
  'a program stage must belong to its pipeline template'
);
select throws_ok(
  $$insert into public.programs (pipeline_id, name, slug, current_stage_key, status_content)
    select id, 'Cross Domain Stage', 'cross-domain-stage', 'phase-i', 'draft'
    from public.pipelines where slug = 'seed-development'$$,
  '23514',
  null,
  'an AgriIntelliX program cannot use a LifeSynthara stage'
);
select throws_ok(
  $$insert into public.programs (pipeline_id, name, slug, current_stage_key, status_content)
    select id, 'Reserved Slug', 'seed-development', 'research', 'draft'
    from public.pipelines where slug = 'seed-development'$$,
  '23514',
  null,
  'a program slug cannot collide with a domain slug'
);
select lives_ok(
  $$insert into public.programs (pipeline_id, name, slug, current_stage_key, status_content)
    select id, 'Life Program', 'life-program', 'lead-optimization', 'draft'
    from public.pipelines where slug = 'life-test'$$,
  'a valid program can be created in a draft state'
);
select is(
  (select platform_id from public.programs where slug = 'life-program'),
  (select id from public.platforms where slug = 'lifesynthara'),
  'the program platform id is copied from its pipeline'
);

select throws_ok(
  $$update public.pipelines set stage_template_id = (
      select id from public.pipeline_stage_templates where name = 'Agri Test Template'
    ) where slug = 'life-test'$$,
  '23514',
  null,
  'a pipeline template cannot change when a program stage is absent'
);

select throws_ok(
  $$insert into public.program_milestones (program_id, stage_key, title)
    select id, 'greenhouse-validation', 'Wrong milestone stage' from public.programs where slug = 'life-program'$$,
  '23514',
  null,
  'a milestone stage must exist in the program template'
);
select throws_ok(
  $$update public.pipeline_stage_template_stages set key = 'lead-optimization-v2'
    where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template')
      and key = 'lead-optimization'$$,
  '23514',
  null,
  'a stage key used by a program cannot change'
);
select throws_ok(
  $$delete from public.pipeline_stage_template_stages
    where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template')
      and key = 'lead-optimization'$$,
  '23514',
  null,
  'a stage used by a program cannot be removed'
);
select lives_ok(
  $$select public.move_pipeline_stage(
      (select id from public.pipeline_stage_template_stages
        where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template')
          and key = 'lead-optimization'),
      'up')$$,
  'super admin can reorder stages'
);
select is(
  (select position from public.pipeline_stage_template_stages
    where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template')
      and key = 'lead-optimization'),
  1,
  'moving a stage up swaps its position'
);
select lives_ok(
  $$select public.reorder_pipeline_stages(
      (select id from public.pipeline_stage_templates where name = 'Life Test Template'),
      (select array_agg(id order by position desc)
        from public.pipeline_stage_template_stages
        where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template')))$$,
  'super admin can save a complete stage order'
);
select is(
  (select string_agg(key, ',' order by position)
    from public.pipeline_stage_template_stages
    where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template')),
  'phase-i,discovery,lead-optimization',
  'saved stage order is applied to every stage'
);
select throws_ok(
  $$select public.reorder_pipeline_stages(
      (select id from public.pipeline_stage_templates where name = 'Life Test Template'),
      array[
        (select id from public.pipeline_stage_template_stages where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template') and key = 'discovery'),
        (select id from public.pipeline_stage_template_stages where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template') and key = 'discovery'),
        (select id from public.pipeline_stage_template_stages where template_id = (select id from public.pipeline_stage_templates where name = 'Life Test Template') and key = 'phase-i')
      ])$$,
  '22023',
  null,
  'a stage order with duplicate stages is rejected'
);

-- ---------------------------------------------------------------------------
-- Public RLS and filters
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_pipelines), 5::bigint,
  'anon sees published pipelines only');
select is((select count(*) from public.programs), 0::bigint,
  'anon sees no draft programs');
select is((select count(*) from public.v_public_programs), 0::bigint,
  'the public program view is empty before publication');
select is(
  (select count(*) from public.public_pipeline_summary()),
  5::bigint,
  'the summary RPC returns each published pipeline'
);
select is(
  (select program_count from public.public_pipeline_summary() where domain_slug = 'seed-development'),
  0,
  'empty domain pipelines report zero programs'
);
reset role;

-- ---------------------------------------------------------------------------
-- Content Admin restrictions and System Admin read-only behavior
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.programs (pipeline_id, name, slug, current_stage_key, status_content)
    select id, 'Content Draft', 'content-draft-program', 'research', 'draft'
    from public.pipelines where slug = 'seed-development'$$,
  'content admin can create a draft program'
);
select throws_ok(
  $$update public.programs set partnership_status = 'available_for_licensing'
    where slug = 'content-draft-program'$$,
  '42501',
  null,
  'content admin cannot set partnership status'
);
select throws_ok(
  $$update public.programs set licensing_status = 'Licensed'
    where slug = 'content-draft-program'$$,
  '42501',
  null,
  'content admin cannot set licensing status'
);
select throws_ok(
  $$update public.programs set status_content = 'published'
    where slug = 'content-draft-program'$$,
  '42501',
  null,
  'content admin cannot publish a program'
);
select lives_ok(
  $$update public.programs set description = 'Edited by content admin'
    where slug = 'content-draft-program'$$,
  'content admin can edit draft program copy'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$update public.programs set description = 'Edited by system admin'
    where slug = 'content-draft-program'$$,
  'system admin update is filtered by RLS'
);
select is(
  (select description from public.programs where slug = 'content-draft-program'),
  'Edited by content admin',
  'system admin cannot edit program content'
);
reset role;

-- ---------------------------------------------------------------------------
-- Partnership confirmation, second sign-off and publication
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.programs set partnership_status = 'available_for_licensing'
    where slug = 'life-program'$$,
  'super admin can set a partnership status'
);
select isnt(
  (select partnership_confirmed_by from public.programs where slug = 'life-program'),
  null::uuid,
  'setting partnership status stamps the confirmer'
);
select isnt(
  (select partnership_confirmed_at from public.programs where slug = 'life-program'),
  null::timestamptz,
  'setting partnership status stamps the confirmation time'
);
select throws_ok(
  $$update public.programs set status_content = 'published'
    where slug = 'life-program'$$,
  '42501',
  null,
  'a program needs a System Admin sign-off before publishing'
);

insert into public.publish_approvals
  (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
select 'programs', id, 'system_admin', 'approved',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', now()
from public.programs where slug = 'life-program';

select lives_ok(
  $$update public.programs set status_content = 'published'
    where slug = 'life-program'$$,
  'a signed-off program publishes'
);
select lives_ok(
  $$update public.programs set description = 'Published copy edit'
    where slug = 'life-program'$$,
  'a published program can be edited without a new sign-off'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(
  (select count(*) from public.v_public_programs),
  1::bigint,
  'anon sees the published program'
);
select is(
  (select partnership_status from public.v_public_programs where slug = 'life-program'),
  'available_for_licensing'::public.partnership_status,
  'the public view returns a confirmed partnership status'
);
select is(
  (select count(*) from public.search_programs(null, 'agriintellix', null, null, null)),
  0::bigint,
  'domain filter returns no unrelated programs'
);
select is(
  (select count(*) from public.search_programs('life program', null, null, null, null)),
  1::bigint,
  'program search matches published records'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.programs set partnership_status = null where slug = 'life-program'$$,
  'super admin can clear partnership status'
);
select is(
  (select partnership_confirmed_by from public.programs where slug = 'life-program'),
  null::uuid,
  'clearing partnership status clears the confirmer'
);
reset role;

-- ---------------------------------------------------------------------------
-- Platform unpublish hides pipelines
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.platforms set status = 'in_review' where slug = 'agriintellix'$$,
  'super admin moves the AgriIntelliX platform out of published'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(
  (select count(*) from public.v_public_pipelines where platform_slug = 'agriintellix'),
  0::bigint,
  'unpublishing a platform hides all of its pipelines'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.platforms set status = 'published' where slug = 'agriintellix'$$,
  'super admin republishes the platform'
);
reset role;

select * from finish();
rollback;
