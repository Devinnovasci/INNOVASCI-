begin;
select no_plan();

-- ---------------------------------------------------------------------------
-- Structural seed
-- ---------------------------------------------------------------------------
select is((select count(*) from public.platform_categories), 4::bigint, 'four categories are seeded');
select is((select count(*) from public.platforms), 7::bigint, 'seven platform shells are seeded');
select is(
  (select string_agg(name, ' | ' order by display_order) from public.platform_categories),
  'SCIENTIFIC & DISCOVERY PLATFORMS | COMPUTE, ORCHESTRATION & LAB AUTOMATION | AI MODEL & DEVELOPER PLATFORMS | SCIENTIFIC SIMULATION & VIRTUAL LAB PLATFORMS',
  'category names and order match the locked taxonomy'
);
select is(
  (select count(*) from public.platforms where status <> 'draft'),
  0::bigint,
  'no platform is published by the seed'
);
select is(
  (select c.slug from public.platforms p join public.platform_categories c on c.id = p.category_id where p.slug = 'labsynape'),
  'compute-orchestration-lab-automation',
  'LabSynape is a physical lab automation platform'
);
select is(
  (select c.slug from public.platforms p join public.platform_categories c on c.id = p.category_id where p.slug = 'virtual-labs'),
  'scientific-simulation-virtual-labs',
  'Virtual Labs is a separate simulation category'
);
select is(
  (select count(*) from public.platforms p join public.platform_categories c on c.id = p.category_id
   where p.slug in ('modelforge', 'modelgateway') and c.slug = 'ai-model-developer'),
  2::bigint,
  'ModelForge and ModelGateway are only in AI Model & Developer Platforms'
);
select is(
  (select platform_type from public.platforms where slug = 'virtual-labs'),
  'simulation_virtual_lab'::public.platform_type,
  'Virtual Labs has the virtual-lab platform type'
);

-- ---------------------------------------------------------------------------
-- Anonymous cannot read drafts
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.platform_categories), 0::bigint, 'anon sees no draft categories');
select is((select count(*) from public.platforms), 0::bigint, 'anon sees no draft platforms');
select is((select count(*) from public.platform_capabilities), 0::bigint, 'anon sees no draft capabilities');
reset role;

-- Test principals ------------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'super@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'system@example.test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'content@example.test');
update public.profiles set role = 'super_admin' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.profiles set role = 'system_admin' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
update public.profiles set role = 'content_admin' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

-- ---------------------------------------------------------------------------
-- Content Admin: drafts only, no category, no relationships, no publish
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.platforms (slug, name, tagline, status)
    values ('content-draft', 'Content Draft', 'A draft tagline', 'draft')$$,
  'content admin can create a draft platform'
);
select throws_ok(
  $$update public.platforms set category_id = (select id from public.platform_categories limit 1)
    where slug = 'content-draft'$$,
  '42501',
  null,
  'content admin cannot set a category'
);
select throws_ok(
  $$update public.platforms set status = 'published' where slug = 'content-draft'$$,
  '42501',
  null,
  'content admin cannot publish'
);
select throws_ok(
  $$insert into public.platform_relationships (from_platform_id, to_platform_id, kind)
    select a.id, b.id, 'uses' from public.platforms a, public.platforms b
    where a.slug = 'iscf' and b.slug = 'modelforge'$$,
  '42501',
  null,
  'content admin cannot create relationships'
);
select lives_ok(
  $$update public.platforms set tagline = 'An edited draft tagline' where slug = 'content-draft'$$,
  'content admin can edit draft copy'
);
reset role;

-- ---------------------------------------------------------------------------
-- System Admin: no content edits
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$update public.platforms set tagline = 'System admin edit' where slug = 'content-draft'$$,
  'system admin update is filtered by RLS'
);
select is(
  (select tagline from public.platforms where slug = 'content-draft'),
  'An edited draft tagline',
  'system admin cannot edit platform content'
);
select throws_ok(
  $$insert into public.platform_categories (slug, name, display_order) values ('system-cat', 'System Cat', 99)$$,
  '42501',
  null,
  'system admin cannot create categories'
);
reset role;

-- ---------------------------------------------------------------------------
-- Super Admin publishes the taxonomy and seven platforms
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select lives_ok($$update public.platform_categories set status = 'published'$$, 'super admin publishes categories');
select lives_ok($$update public.platforms set status = 'published' where slug <> 'content-draft'$$, 'super admin publishes platforms');

select lives_ok(
  $$insert into public.platforms (slug, name, category_id, platform_type, status, is_demo, display_order)
    select 'demo-platform', 'Demo Platform', id, 'other', 'published', true, 99
    from public.platform_categories where slug = 'ai-model-developer'$$,
  'super admin can publish a demo row'
);
select lives_ok(
  $$insert into public.platform_relationships (from_platform_id, to_platform_id, kind, status)
    select a.id, b.id, 'provisions_compute', 'draft'
    from public.platforms a, public.platforms b
    where a.slug = 'iscf' and b.slug = 'modelforge'$$,
  'super admin creates a compute relationship'
);
select throws_ok(
  $$update public.platform_relationships set status = 'published'
    where from_platform_id = (select id from public.platforms where slug = 'iscf')
      and to_platform_id = (select id from public.platforms where slug = 'modelforge')$$,
  '42501',
  null,
  'compute relationship needs System Admin sign-off'
);
reset role;

-- Approval rules -------------------------------------------------------------
select throws_ok(
  $$insert into public.publish_approvals
      (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    select 'platform_relationships', r.id, 'system_admin', 'approved',
           'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now()
    from public.platform_relationships r
    where r.from_platform_id = (select id from public.platforms where slug = 'iscf')
      and r.to_platform_id = (select id from public.platforms where slug = 'modelforge')$$,
  'P0001',
  null,
  'the requester cannot sign off their own relationship'
);
select throws_ok(
  $$insert into public.publish_approvals
      (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    select 'platform_relationships', r.id, 'system_admin', 'approved',
           'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', now()
    from public.platform_relationships r
    where r.from_platform_id = (select id from public.platforms where slug = 'iscf')
      and r.to_platform_id = (select id from public.platforms where slug = 'modelforge')$$,
  'P0001',
  null,
  'the approver must hold the required sign-off role'
);
select lives_ok(
  $$insert into public.publish_approvals
      (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    select 'platform_relationships', r.id, 'system_admin', 'approved',
           'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', now()
    from public.platform_relationships r
    where r.from_platform_id = (select id from public.platforms where slug = 'iscf')
      and r.to_platform_id = (select id from public.platforms where slug = 'modelforge')$$,
  'a second role can sign off'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.platform_relationships set status = 'published'
    where from_platform_id = (select id from public.platforms where slug = 'iscf')
      and to_platform_id = (select id from public.platforms where slug = 'modelforge')$$,
  'signed-off relationship publishes'
);
reset role;

-- ---------------------------------------------------------------------------
-- Public read surface
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.platform_categories), 4::bigint, 'anon sees four published categories');
select is((select count(*) from public.platforms), 7::bigint, 'anon sees seven published platforms');
select is(
  (select count(*) from public.platforms where slug = 'demo-platform'),
  0::bigint,
  'anon never sees demo rows'
);
select is(
  (select count(*) from public.platforms where slug = 'content-draft'),
  0::bigint,
  'anon never sees unpublished rows'
);
select is((select count(*) from public.platform_relationships), 1::bigint, 'anon sees the published relationship');
select is(
  (select count(*) from public.search_platforms('compute', null, null, null)),
  1::bigint,
  'search matches published platforms only'
);
select is(
  (select count(*) from public.search_platforms('modelforge', null, null, null)),
  1::bigint,
  'search matches names'
);
select is(
  (select count(*) from public.search_platforms(null, 'ai-model-developer', null, null)),
  2::bigint,
  'category filter returns only that category'
);
select is(
  (select count(*) from public.search_platforms(null, null, null, true)),
  0::bigint,
  'featured filter is honoured'
);
select is(
  (select count(*) from public.search_platforms(null, null, 'simulation_virtual_lab', null)),
  1::bigint,
  'platform type filter is honoured'
);
select is(
  (select count(*) from public.search_platforms('', null, null, null)),
  7::bigint,
  'empty search returns every published platform'
);
select throws_ok('select * from public.platform_views', '42501', null, 'anon cannot read analytics');
reset role;

-- Analytics are service-role only -------------------------------------------
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
select lives_ok(
  $$insert into public.platform_views (platform_id, day, views)
    select id, current_date, 3 from public.platforms where slug = 'iscf'$$,
  'service role records a platform view'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select is((select sum(views) from public.platform_views), 3::bigint, 'admins can read analytics');
select ok((select count(*) from public.audit_log where table_name = 'platforms') > 0, 'platform changes are audited');
select ok((select count(*) from public.content_revisions where content_type = 'platforms') > 0, 'platform changes are versioned');
reset role;

-- ---------------------------------------------------------------------------
-- Demo, draft and unpublished relationships stay hidden
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.platforms set status = 'archived' where slug = 'modelforge'$$,
  'super admin can archive a platform'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.platforms), 6::bigint, 'archived platforms disappear from public reads');
select is((select count(*) from public.platform_relationships), 0::bigint, 'relationships to archived platforms disappear');
select is(
  (select count(*) from public.search_platforms('modelforge', null, null, null)),
  0::bigint,
  'archived platforms disappear from search'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.platforms set status = 'published' where slug = 'modelforge'$$,
  'super admin restores the platform'
);
reset role;

-- ---------------------------------------------------------------------------
-- Components: ModelForge/ModelGateway are never sub-components
-- ---------------------------------------------------------------------------
select throws_ok(
  $$insert into public.platform_components (parent_platform_id, name, status)
    select id, 'ModelForge', 'published' from public.platforms where slug = 'lifesynthara'$$,
  '23514',
  null,
  'ModelForge cannot be a LifeSynthara sub-component'
);
select throws_ok(
  $$insert into public.platform_components (parent_platform_id, name, status)
    select id, 'ModelGateway™', 'published' from public.platforms where slug = 'agriintellix'$$,
  '23514',
  null,
  'ModelGateway cannot be an AgriIntelliX sub-component'
);
select lives_ok(
  $$insert into public.platform_components (parent_platform_id, name, status)
    select id, 'LifeSynapse', 'published' from public.platforms where slug = 'lifesynthara'$$,
  'a real sub-component is accepted'
);

-- ---------------------------------------------------------------------------
-- Publishing rules
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.platform_categories (slug, name, display_order, status)
    values ('draft-category', 'DRAFT CATEGORY', 99, 'draft')$$,
  'super admin creates a draft category'
);
select lives_ok(
  $$insert into public.platforms (slug, name, category_id, platform_type, status)
    select 'draft-category-platform', 'Draft Category Platform', id, 'other', 'draft'
    from public.platform_categories where slug = 'draft-category'$$,
  'a platform may point at a draft category while in draft'
);
select throws_ok(
  $$update public.platforms set status = 'published' where slug = 'draft-category-platform'$$,
  'P0001',
  null,
  'a platform cannot publish under a draft category'
);
select throws_ok(
  $$insert into public.platform_categories (slug, name, display_order)
    values ('duplicate-order', 'DUPLICATE ORDER', 1)$$,
  '23505',
  null,
  'category display order is unique among live rows'
);
reset role;

-- ---------------------------------------------------------------------------
-- Slug immutability and redirects
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$update public.platforms set slug = 'life-synthara' where slug = 'lifesynthara'$$,
  '42501',
  null,
  'content admin cannot change a slug'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select throws_ok(
  $$update public.platforms set slug = 'life-synthara' where slug = 'lifesynthara'$$,
  'P0001',
  null,
  'a published slug needs a redirect row'
);
select lives_ok(
  $$insert into public.platform_redirects (platform_id, old_slug, new_slug)
    select id, 'lifesynthara', 'life-synthara' from public.platforms where slug = 'lifesynthara'$$,
  'super admin records a redirect'
);
select lives_ok(
  $$update public.platforms set slug = 'life-synthara' where slug = 'lifesynthara'$$,
  'super admin changes the slug after recording a redirect'
);
reset role;

-- ---------------------------------------------------------------------------
-- SEO visibility follows the owning record
-- ---------------------------------------------------------------------------
insert into public.seo_meta (content_type, content_id, title)
select 'platforms', id, 'LifeSynthara' from public.platforms where slug = 'life-synthara';
insert into public.seo_meta (content_type, content_id, title)
select 'platforms', id, 'Draft SEO' from public.platforms where slug = 'content-draft';

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.seo_meta where content_type = 'platforms'), 1::bigint, 'only published platform SEO rows are public');
reset role;

select * from finish();
rollback;
