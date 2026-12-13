begin;
select no_plan();

-- ---------------------------------------------------------------------------
-- Structural seed
-- ---------------------------------------------------------------------------
select is((select count(*) from public.branch_categories), 3::bigint, 'three branch categories are seeded');
select is((select count(*) from public.branches), 6::bigint, 'six branch entities are seeded');
select is(
  (select string_agg(name, ' | ' order by display_order) from public.branch_categories),
  'EDUCATION | RESEARCH & DEVELOPMENT | TECHNOLOGY & COMMERCIALIZATION',
  'branch category names and order are locked'
);
select is(
  (select count(*) from public.branches where status <> 'draft'),
  0::bigint,
  'no branch is published by the seed'
);
select is(
  (select count(*) from public.branches where destination_type = 'EXTERNAL' and external_url is not null),
  0::bigint,
  'external branch URLs are not fabricated by the seed'
);
select is(
  (select count(*) from public.branches where slug in ('iscf', 'labsynape') or short_name in ('ISCF', 'LabSynape')),
  0::bigint,
  'ISCF and LabSynape are never branch entities'
);

-- ---------------------------------------------------------------------------
-- Anonymous cannot read draft branches
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.branches), 0::bigint, 'anon sees no draft branches');
select is((select count(*) from public.branch_categories), 0::bigint, 'anon sees no draft branch categories');
select is((select count(*) from public.v_public_branches), 0::bigint, 'the public view is empty');
select is((select count(*) from public.branch_events), 0::bigint, 'anon sees no branch events');
reset role;

insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'super@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'system@example.test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'content@example.test');
update public.profiles set role = 'super_admin' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.profiles set role = 'system_admin' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
update public.profiles set role = 'content_admin' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

-- ---------------------------------------------------------------------------
-- Content Admin: copy only, no category, routing, ordering or publishing
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);

select lives_ok(
  $$update public.branches set tagline = 'Content admin draft copy'
    where slug = 'innova-sci-open-university'$$,
  'content admin can edit branch copy'
);
select throws_ok(
  $$update public.branches set category_id = (select id from public.branch_categories where slug = 'research-development')
    where slug = 'innova-sci-open-university'$$,
  '42501',
  null,
  'content admin cannot move a branch between categories'
);
select throws_ok(
  $$update public.branches set destination_type = 'INTERNAL', internal_route = '/research/iird'
    where slug = 'innova-sci-open-university'$$,
  '42501',
  null,
  'content admin cannot change a branch destination'
);
select throws_ok(
  $$update public.branches set external_url = 'https://example.com/changed'
    where slug = 'innova-sci-open-university'$$,
  '42501',
  null,
  'content admin cannot change an external URL'
);
select throws_ok(
  $$update public.branches set display_order = 99 where slug = 'innova-sci-open-university'$$,
  '42501',
  null,
  'content admin cannot reorder branches'
);
select throws_ok(
  $$update public.branches set external_url_confirmed = true
    where slug = 'innova-sci-open-university'$$,
  '42501',
  null,
  'content admin cannot confirm an unreachable external URL'
);
select lives_ok(
  $$update public.branches set status = 'in_review' where slug = 'innova-sci-open-university'$$,
  'content admin may submit for review'
);
select throws_ok(
  $$update public.branches set status = 'published' where slug = 'innova-sci-open-university'$$,
  '42501',
  null,
  'content admin cannot publish'
);
reset role;

-- ---------------------------------------------------------------------------
-- System Admin: no content edits
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
select lives_ok(
  $$update public.branches set tagline = 'System admin edit' where slug = 'innova-sci-open-university'$$,
  'system admin update is filtered by RLS'
);
select is(
  (select tagline from public.branches where slug = 'innova-sci-open-university'),
  'Content admin draft copy',
  'system admin cannot edit branch content'
);
select throws_ok(
  $$insert into public.branch_categories (slug, name, display_order) values ('system-cat', 'System Cat', 99)$$,
  '42501',
  null,
  'system admin cannot create branch categories'
);
reset role;

-- ---------------------------------------------------------------------------
-- Super Admin guard rails
-- ---------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select throws_ok(
  $$insert into public.branches (slug, name, short_name, category_id, entity_type, destination_type, launch_behavior)
    select 'iscf', 'ISCF', 'ISCF', id, 'PLATFORM', 'INTERNAL', 'same_tab'
    from public.branch_categories where slug = 'education'$$,
  '23514',
  null,
  'ISCF is rejected as a branch slug'
);
select throws_ok(
  $$insert into public.branches (slug, name, short_name, category_id, entity_type, destination_type, launch_behavior)
    select 'some-branch', 'Some Branch', 'LabSynape', id, 'BRANCH', 'INTERNAL', 'same_tab'
    from public.branch_categories where slug = 'education'$$,
  '23514',
  null,
  'LabSynape is rejected as a short name'
);
select throws_ok(
  $$update public.branches set external_url = 'http://example.com/isou' where slug = 'innova-sci-open-university'$$,
  '23514',
  null,
  'external URLs must use HTTPS'
);
select throws_ok(
  $$update public.branches set status = 'published' where slug = 'innova-sci-institute-of-research-development'$$,
  '23514',
  null,
  'branch cannot publish inside a draft category'
);

select lives_ok($$update public.branch_categories set status = 'published'$$, 'super admin publishes categories');
select lives_ok(
  $$update public.branches set status = 'published' where slug = 'innova-sci-open-university'$$,
  'an external branch can publish in the honest launching_soon state without a URL'
);
select throws_ok(
  $$update public.branches set launch_status = 'live' where slug = 'innova-sci-open-university'$$,
  '23514',
  null,
  'a live external branch cannot publish without an HTTPS URL'
);
select lives_ok(
  $$update public.branches set external_url = 'https://example.com/isou'
    where slug = 'innova-sci-open-university'$$,
  'super admin can enter an external URL before validation'
);
select throws_ok(
  $$update public.branches set launch_status = 'live', status = 'published'
    where slug = 'innova-sci-open-university'$$,
  '23514',
  null,
  'an unvalidated live external URL needs explicit confirmation before publication'
);
select lives_ok(
  $$update public.branches set external_url_confirmed = true,
      external_url_confirmed_reason = 'Manual owner check'
    where slug = 'innova-sci-open-university'$$,
  'super admin can explicitly confirm an unreachable URL'
);
select lives_ok(
  $$update public.branches set launch_status = 'live', status = 'published'
    where slug = 'innova-sci-open-university'$$,
  'the explicit confirmation permits live publication'
);
select is(
  (select count(*) from public.audit_log
   where action = 'external_url_override' and table_name = 'branches'
     and diff->>'external_url' = 'https://example.com/isou'),
  1::bigint,
  'the external URL confirmation is recorded in audit_log'
);
select lives_ok(
  $$update public.branches set status = 'published'
    where destination_type = 'INTERNAL'$$,
  'super admin publishes registered internal branches'
);
select lives_ok(
  $$update public.branches set external_url = 'https://example.com/isou', external_url_ok = true,
      external_url_checked_at = now(), launch_status = 'live', status = 'published'
    where slug = 'innova-sci-open-university'$$,
  'super admin publishes a checked live external branch'
);
select lives_ok(
  $$update public.branches set external_url = 'https://example.com/isoa', external_url_ok = true,
      external_url_checked_at = now(), launch_status = 'live', status = 'published'
    where slug = 'innova-sci-open-academy'$$,
  'super admin publishes the second live external branch'
);
select lives_ok(
  $$update public.branches set tagline = 'Edited after publish', external_url_ok = null
    where slug = 'innova-sci-open-university'$$,
  'copy edits to a published external branch do not require revalidation'
);

select throws_ok(
  $$update public.branches set slug = 'renamed-after-publish'
    where slug = 'innova-sci-institute-of-research-development'$$,
  '42501',
  null,
  'a published branch slug is immutable'
);

select lives_ok(
  $$insert into public.branch_categories (slug, name, tagline, display_order, status)
    values ('innovation-services', 'INNOVATION SERVICES', 'Services that connect the ecosystem.', 4, 'published')$$,
  'a fourth category can be added in BPMS'
);
select lives_ok(
  $$insert into public.branches
      (slug, name, short_name, category_id, entity_type, destination_type, external_url, external_url_ok, launch_behavior, display_order, status)
    select 'innova-sci-innovation-services', 'InnovaSci Innovation Services', 'ISIS', id, 'BRANCH', 'EXTERNAL',
           'https://example.com/innovation-services', true, 'new_tab', 1, 'published'
    from public.branch_categories where slug = 'innovation-services'$$,
  'a seventh entity can be added with no schema change'
);

select lives_ok(
  $$insert into public.branches
      (slug, name, short_name, category_id, entity_type, destination_type, internal_route, launch_behavior, status)
    select 'unregistered-route', 'Unregistered Route', 'UR', id, 'BRANCH', 'INTERNAL',
           '/not-deployed/yet', 'same_tab', 'draft'
    from public.branch_categories where slug = 'innovation-services'$$,
  'a draft may point at an undeployed route'
);
select throws_ok(
  $$update public.branches set status = 'published' where slug = 'unregistered-route'$$,
  '23514',
  null,
  'an undeployed internal route cannot publish without an override'
);
select lives_ok(
  $$update public.branches set route_override = true,
      route_override_reason = 'Subsite deployment is scheduled'
    where slug = 'unregistered-route'$$,
  'a Super Admin can set an explicit route override'
);
select lives_ok(
  $$update public.branches set status = 'published' where slug = 'unregistered-route'$$,
  'the override permits publication'
);
select is(
  (select count(*) from public.audit_log
   where action = 'route_override' and table_name = 'branches'
     and diff->>'internal_route' = '/not-deployed/yet'),
  1::bigint,
  'the route override is recorded in audit_log'
);

select lives_ok(
  $$insert into public.branches
      (slug, name, category_id, entity_type, destination_type, external_url, external_url_ok, launch_behavior, status, is_demo)
    select 'demo-branch', 'Demo Branch', id, 'BRANCH', 'EXTERNAL',
           'https://example.com/demo', true, 'new_tab', 'published', true
    from public.branch_categories where slug = 'innovation-services'$$,
  'a demo row can be published for tests'
);
reset role;

-- ---------------------------------------------------------------------------
-- Public read surface
-- ---------------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_branches), 8::bigint, 'anon sees the eight published non-demo entities');
select is(
  (select count(*) from public.v_public_branches where slug = 'demo-branch'),
  0::bigint,
  'demo rows are hidden'
);
select is(
  (select count(*) from public.v_public_branches where category_slug = 'innovation-services'),
  2::bigint,
  'the fourth category is present without a code change'
);
select is(
  (select launch_behavior::text from public.v_public_branches where short_name = 'ISOU'),
  'new_tab',
  'the external launch behavior is stored data'
);
select is(
  (select launch_behavior::text from public.v_public_branches where short_name = 'IIR&D'),
  'same_tab',
  'the internal launch behavior is stored data'
);
select is((select count(*) from public.branch_events), 0::bigint, 'anon cannot read branch events');
reset role;

-- ---------------------------------------------------------------------------
-- Privacy-safe event counter
-- ---------------------------------------------------------------------------
select lives_ok(
  $$select public.increment_branch_event(
      (select id from public.branches where slug = 'innova-sci-institute-of-research-development'), 'click')$$,
  'the service role can increment a branch event'
);
select lives_ok(
  $$select public.increment_branch_event(
      (select id from public.branches where slug = 'innova-sci-institute-of-research-development'), 'click')$$,
  'the same day and event increments rather than duplicating'
);
select is(
  (select count from public.branch_events
   where branch_id = (select id from public.branches where slug = 'innova-sci-institute-of-research-development')
     and event = 'click' and day = current_date),
  2,
  'the event counter aggregates by day and event'
);
select is(
  (select count(*) from public.branch_events where event not in ('view', 'click', 'external_redirect')),
  0::bigint,
  'only the allowed event names exist'
);
select throws_ok(
  $$select public.increment_branch_event(
      (select id from public.branches where slug = 'demo-branch'), 'view')$$,
  'P0001',
  'Branch is not public',
  'tracking rejects a non-public branch'
);

-- ---------------------------------------------------------------------------
-- Unpublished categories hide their entities
-- ---------------------------------------------------------------------------
update public.branch_categories set status = 'draft' where slug = 'innovation-services';
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(
  (select count(*) from public.v_public_branches where category_slug = 'innovation-services'),
  0::bigint,
  'entities in an unpublished category disappear'
);
reset role;

select * from finish();
rollback;
