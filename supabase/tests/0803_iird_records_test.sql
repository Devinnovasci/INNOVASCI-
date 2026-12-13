begin;
select no_plan();

-- Structure ---------------------------------------------------------------------
select has_table('public', 'research_teams', 'research teams table exists');
select has_table('public', 'iird_posts', 'IIR&D posts table exists');
select has_table('public', 'iird_positions', 'IIR&D positions table exists');
select has_table('public', 'technology_transfers', 'technology transfers table exists');
select has_table('public', 'shared_facilities', 'shared facilities table exists');
select has_table('public', 'lifecycle_nodes', 'lifecycle nodes table exists');
select has_table('public', 'lifecycle_edges', 'lifecycle edges table exists');
select has_view('public', 'v_public_research_teams', 'public team view exists');
select has_view('public', 'v_public_iird_posts', 'public post view exists');
select has_view('public', 'v_public_technology_transfers', 'public transfer view exists');
select has_view('public', 'v_public_lifecycle_edges', 'public lifecycle edge view exists');
select has_view('public', 'v_public_pharma_partnerships', 'public pharma partner view exists');
select is((select count(*) from public.transfer_route_targets), 3::bigint, 'three transfer routes are seeded');
select is((select count(*) from public.research_teams), 0::bigint, 'no research team is fabricated');
select is((select count(*) from public.iird_posts), 0::bigint, 'no news post is fabricated');
select is((select count(*) from public.technology_transfers), 0::bigint, 'no transfer is fabricated');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_research_teams), 0::bigint, 'anon sees no draft team');
select is((select count(*) from public.v_public_iird_posts), 0::bigint, 'anon sees no draft post');
select is((select count(*) from public.v_public_technology_transfers), 0::bigint, 'anon sees no draft transfer');
reset role;

-- Super Admin publishes confirmed records ----------------------------------------
insert into auth.users (id, email) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'rms-super@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

insert into auth.users (id, email) values
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'rms-approver@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);

select lives_ok(
  $$insert into public.departments (slug, name, status)
    values ('test-department', 'Test department', 'published')$$,
  'super admin can create a published department'
);

select lives_ok(
  $$insert into public.research_teams (department_id, slug, name, description, focus, status)
    select id, 'test-team', 'Test team', 'Test description', array['focus one'], 'published'
    from public.departments where slug = 'test-department'$$,
  'super admin can publish a team'
);

select lives_ok(
  $$insert into public.researchers (slug, name, researcher_kind, consent_public, status)
    values ('test-researcher', 'Test researcher', 'scientist', false, 'published')$$,
  'super admin can publish a researcher without public consent'
);
select lives_ok(
  $$insert into public.research_team_members (team_id, researcher_id, role)
    select t.id, r.id, 'Member'
    from public.research_teams t, public.researchers r
    where t.slug = 'test-team' and r.slug = 'test-researcher'$$,
  'super admin can link a member to a team'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_research_team_members), 0::bigint, 'a member without consent is not public');
select is((select member_count from public.v_public_research_teams where slug = 'test-team'), 0, 'member count excludes non-consented researchers');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
update public.researchers set consent_public = true where slug = 'test-researcher';

select lives_ok(
  $$insert into public.iird_posts (slug, title, post_type, summary, published_at, status)
    values ('test-post', 'Test post', 'news', 'Test summary', now(), 'published')$$,
  'super admin can publish a post'
);

select lives_ok(
  $$insert into public.iird_positions (slug, title, position_type, closes_at, status)
    values ('test-position', 'Test position', 'research_position', current_date + 30, 'published')$$,
  'super admin can publish an open position'
);

select lives_ok(
  $$insert into public.shared_facilities (slug, name, description, status)
    values ('test-facility', 'Test facility', 'Test description', 'published')$$,
  'super admin can publish a shared facility'
);

select lives_ok(
  $$insert into public.lifecycle_nodes (key, label, position, status)
    values ('test-start', 'Test start', 1, 'published'), ('test-end', 'Test end', 2, 'published')$$,
  'super admin can publish lifecycle nodes'
);

select lives_ok(
  $$insert into public.lifecycle_edges (from_node_id, to_node_id, label, status)
    select a.id, b.id, 'advance', 'published'
    from public.lifecycle_nodes a, public.lifecycle_nodes b
    where a.key = 'test-start' and b.key = 'test-end'$$,
  'super admin can publish a lifecycle transition'
);

select lives_ok(
  $$insert into public.technology_transfers (slug, title, route, output_summary, state, status, created_by)
    values ('test-transfer', 'Test transfer', 'institute_led', 'Test output', 'in_review', 'draft', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')$$,
  'super admin can create a draft transfer'
);

select throws_ok(
  $$update public.technology_transfers
    set approved_by = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', approved_at = now(), state = 'approved'
    where slug = 'test-transfer'$$,
  '42501',
  null,
  'a transfer cannot be approved by its creator'
);

select lives_ok(
  $$update public.technology_transfers
    set approved_by = 'cccccccc-cccc-cccc-cccc-cccccccccccc', approved_at = now(), state = 'approved', status = 'published'
    where slug = 'test-transfer'$$,
  'a different super admin can approve and publish a transfer'
);

select set_config('request.jwt.claims', '{"role":"anon"}', true);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_research_teams where slug = 'test-team'), 1::bigint, 'anon sees the published team');
select is((select member_count from public.v_public_research_teams where slug = 'test-team'), 1, 'member count includes a consented researcher');
select is((select count(*) from public.v_public_research_team_members), 1::bigint, 'a consented member is public');
select is((select count(*) from public.v_public_iird_posts where slug = 'test-post'), 1::bigint, 'anon sees the published post');
select is((select count(*) from public.v_public_iird_positions where slug = 'test-position'), 1::bigint, 'anon sees the open position');
select is((select count(*) from public.v_public_shared_facilities where slug = 'test-facility'), 1::bigint, 'anon sees the published facility');
select is((select count(*) from public.v_public_lifecycle_edges), 1::bigint, 'anon sees the published lifecycle edge');
select is((select count(*) from public.v_public_technology_transfers where slug = 'test-transfer'), 1::bigint, 'anon sees the approved transfer');
select throws_ok(
  $$insert into public.research_teams (department_id, slug, name, status)
    select id, 'anon-team', 'Anon team', 'draft' from public.departments where slug = 'test-department'$$,
  '42501',
  null,
  'anon cannot write research teams'
);
reset role;

-- Content Admin cannot publish ---------------------------------------------------
insert into auth.users (id, email) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'rms-content@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'content_admin' where id = 'dddddddd-dddd-dddd-dddd-dddddddddddd';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"dddddddd-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.research_teams (department_id, slug, name, status)
    select id, 'content-team', 'Content team', 'draft' from public.departments where slug = 'test-department'$$,
  'Content Admin can create a draft team'
);
select throws_ok(
  $$insert into public.research_teams (department_id, slug, name, status)
    select id, 'content-published-team', 'Content published team', 'published'
    from public.departments where slug = 'test-department'$$,
  '42501',
  null,
  'Content Admin cannot publish a team'
);
select lives_ok(
  $$insert into public.pharma_topics (section_key, label, status)
    values ('development', 'Draft topic', 'draft')$$,
  'Content Admin can create a branch draft'
);
select throws_ok(
  $$insert into public.pharma_topics (section_key, label, status)
    values ('development', 'Published topic', 'published')$$,
  '42501',
  null,
  'Content Admin cannot publish a branch record'
);
reset role;

select * from finish();
rollback;
