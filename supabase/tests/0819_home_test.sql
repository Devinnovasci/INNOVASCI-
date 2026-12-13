begin;
select no_plan();

-- Structure and locked seed -----------------------------------------------------
select has_table('public', 'nav_items', 'nav_items table exists');
select has_table('public', 'footer_groups', 'footer_groups table exists');
select has_table('public', 'footer_links', 'footer_links table exists');
select has_table('public', 'home_teasers', 'home_teasers table exists');
select has_table('public', 'home_featured_items', 'home_featured_items table exists');
select has_table('public', 'home_metric_sources', 'home_metric_sources table exists');
select is((select count(*) from public.nav_items), 12::bigint, 'twelve navigation items are seeded');
select is(
  (select string_agg(label, '|' order by position) from public.nav_items),
  'HOME|ABOUT|PLATFORMS|PIPELINES|BRANCHES|RESEARCH|MEDIA & INSIGHTS|INVESTOR RELATIONS|COLLABORATIONS & PARTNERSHIPS|CAREERS|BENCHMARKS|CONTACT',
  'navigation labels and order are locked'
);
select is((select count(*) from public.home_teasers), 13::bigint, 'thirteen teaser rows are seeded');
select is((select count(*) from public.home_teasers where status = 'draft'), 13::bigint, 'no teaser copy is fabricated or published');
select is((select count(*) from public.home_metric_sources), 6::bigint, 'six metric sources are registered');
select is((select count(*) from public.pages where slug = 'home' and route = '/' and status = 'published'), 1::bigint, 'Home page is published at /');
select is((select count(*) from public.page_sections where page_id = (select id from public.pages where slug = 'home')), 13::bigint, 'thirteen Home sections are seeded');
select is(
  (select string_agg(type, '|' order by position) from public.page_sections where page_id = (select id from public.pages where slug = 'home')),
  'hero|about_teaser|ecosystem|platforms_teaser|pipelines_teaser|branches_teaser|research_teaser|benchmarks_teaser|media_teaser|collaborations_teaser|investors_teaser|careers_teaser|contact_cta',
  'Home section order is locked'
);

-- Anonymous public read ---------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.nav_items), 12::bigint, 'anon sees the published navigation');
select is((select count(*) from public.page_sections where page_id = (select id from public.pages where slug = 'home')), 13::bigint, 'anon sees published Home sections');
select is((select count(*) from public.home_teasers), 0::bigint, 'anon sees no draft teaser copy');
select is((select count(*) from public.footer_groups), 0::bigint, 'anon sees no unpublished footer group');
select is((select count(*) from public.home_featured_items), 0::bigint, 'anon sees no featured pointers to draft teasers');
select throws_ok(
  $$select count(*) from public.home_metric_sources$$,
  '42501', null, 'anon cannot read the metric-source registry'
);
select throws_ok(
  $$insert into public.home_teasers (section_type, status) values ('hero', 'draft')$$,
  '42501', null, 'anon cannot insert teaser copy'
);
select throws_ok(
  $$insert into public.nav_items (key, label, route, position) values ('evil', 'EVIL', '/evil', 99)$$,
  '42501', null, 'anon cannot insert navigation'
);
select lives_ok($$select * from public.public_featured_benchmarks(3)$$, 'featured benchmark RPC is callable');
select lives_ok($$select * from public.public_latest_media(3)$$, 'latest media RPC is callable');
select lives_ok($$select * from public.public_featured_collaborations(3)$$, 'featured collaboration RPC is callable');
select lives_ok($$select * from public.public_latest_announcement()$$, 'latest announcement RPC is callable');
select lives_ok($$select public.public_collaboration_partner_count()$$, 'partner count RPC is callable');
reset role;

-- Role fixtures ------------------------------------------------------------------
insert into auth.users (id, email) values
  ('d1000000-0000-0000-0000-000000000001', 'home-super@example.test'),
  ('d1000000-0000-0000-0000-000000000002', 'home-content@example.test'),
  ('d1000000-0000-0000-0000-000000000003', 'home-system@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id = 'd1000000-0000-0000-0000-000000000001';
update public.profiles set role = 'content_admin' where id = 'd1000000-0000-0000-0000-000000000002';
update public.profiles set role = 'system_admin' where id = 'd1000000-0000-0000-0000-000000000003';

-- Content Admin can draft and submit, but cannot publish or edit locked chrome ----
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.home_teasers set headline = 'Draft hero', status = 'draft'
    where section_type = 'hero'$$,
  'Content Admin can save a teaser draft'
);
select lives_ok(
  $$update public.home_teasers set headline = 'Review hero', status = 'in_review'
    where section_type = 'hero'$$,
  'Content Admin can submit a teaser for review'
);
select throws_ok(
  $$update public.home_teasers set status = 'published' where section_type = 'hero'$$,
  '42501', null, 'Content Admin cannot publish a teaser'
);
select lives_ok(
  $$update public.page_sections set data = data || '{"heading":"Draft hero"}'::jsonb, status = 'draft'
    where page_id = (select id from public.pages where slug = 'home') and type = 'hero'$$,
  'Content Admin can save a Home section draft'
);
select lives_ok(
  $$update public.nav_items set label = 'HACKED' where key = 'home'$$,
  'Content Admin nav update is filtered by RLS'
);
select is((select label from public.nav_items where key = 'home'), 'HOME', 'Content Admin cannot change a locked nav label');
select lives_ok(
  $$update public.home_metric_sources set rpc_name = 'evil' where key = 'careers_counts'$$,
  'Content Admin metric update is filtered by RLS'
);
reset role;
select is((select rpc_name from public.home_metric_sources where key = 'careers_counts'), 'public_careers_counts', 'Content Admin cannot change metric sources');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.page_sections where page_id = (select id from public.pages where slug = 'home')), 12::bigint, 'drafting a Home section hides it from anon');
reset role;

-- System Admin is read-only for copy --------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$update public.home_teasers set headline = 'System edit' where section_type = 'hero'$$,
  'System Admin teaser update is filtered by RLS'
);
select is((select headline from public.home_teasers where section_type = 'hero'), 'Review hero', 'System Admin cannot change teaser copy');
select lives_ok(
  $$update public.page_sections set status = 'published' where type = 'hero'$$,
  'System Admin section update is filtered by RLS'
);
select is(
  (select data ->> 'heading' from public.page_sections where page_id = (select id from public.pages where slug = 'home') and type = 'hero'),
  'Draft hero',
  'System Admin cannot change Home section copy'
);
select lives_ok(
  $$update public.nav_items set label = 'SYSTEM' where key = 'about'$$,
  'System Admin nav update is filtered by RLS'
);
select is((select label from public.nav_items where key = 'about'), 'ABOUT', 'System Admin cannot change a locked nav label');
reset role;

-- Super Admin publishes and controls navigation ----------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$update public.home_teasers set headline = 'Approved hero', status = 'published' where section_type = 'hero'$$,
  'Super Admin can publish a teaser'
);
select lives_ok(
  $$update public.page_sections set data = data || '{"heading":"Approved hero"}'::jsonb, status = 'published'
    where page_id = (select id from public.pages where slug = 'home') and type = 'hero'$$,
  'Super Admin can publish a Home section'
);
select lives_ok(
  $$update public.nav_items set is_visible = false where key = 'home'$$,
  'Super Admin can hide a navigation item'
);
select throws_ok(
  $$update public.nav_items set label = 'HOME 2' where key = 'home'$$,
  '42501', null, 'Super Admin cannot change a locked nav label'
);
select throws_ok(
  $$delete from public.nav_items where key = 'home'$$,
  '42501', null, 'Super Admin cannot delete navigation'
);
select lives_ok(
  $$insert into public.footer_groups (title, position, status) values ('Company', 1, 'published')$$,
  'Super Admin can publish a footer group'
);
select lives_ok(
  $$insert into public.footer_links (group_id, label, route, position)
    select id, 'About', '/about', 1 from public.footer_groups where title = 'Company'$$,
  'Super Admin can add a footer link'
);
select lives_ok(
  $$insert into public.home_metric_sources (key, rpc_name) values ('test_metric', 'public_careers_counts')$$,
  'Super Admin can add a metric source'
);
reset role;

-- Footer and nav public visibility ------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.footer_groups), 1::bigint, 'anon sees a published footer group');
select is((select count(*) from public.footer_links), 1::bigint, 'anon sees a visible footer link');
select is((select count(*) from public.nav_items), 11::bigint, 'hiding a nav item removes it from anon');
reset role;

-- Content Admin cannot edit already-published Home rows --------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.home_teasers set headline = 'Hacked hero' where section_type = 'hero'$$,
  'Content Admin published teaser update is filtered by RLS'
);
select is((select headline from public.home_teasers where section_type = 'hero'), 'Approved hero', 'Content Admin cannot change a published teaser');
select lives_ok(
  $$update public.footer_groups set title = 'Hacked group' where title = 'Company'$$,
  'Content Admin published footer group update is filtered by RLS'
);
select is((select title from public.footer_groups where position = 1), 'Company', 'Content Admin cannot change a published footer group');
reset role;

-- Content Admin cannot add a link directly to a published footer group ------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.footer_links (group_id, label, route, position)
    select id, 'Draft link', '/about', 2 from public.footer_groups where title = 'Company'$$,
  '42501', null, 'Content Admin cannot publish a footer link by adding it to a published group'
);
reset role;

-- Featured pointers must resolve to published content ----------------------------
insert into public.departments (id, slug, name, status)
values ('d2000000-0000-0000-0000-000000000001', 'home-test-department', 'Home Test Department', 'published');
insert into public.research_projects (id, department_id, slug, name, status)
values
  ('d3000000-0000-0000-0000-000000000001', 'd2000000-0000-0000-0000-000000000001', 'home-published-project', 'Published project', 'published'),
  ('d3000000-0000-0000-0000-000000000002', 'd2000000-0000-0000-0000-000000000001', 'home-draft-project', 'Draft project', 'draft');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.home_featured_items (teaser_id, content_type, content_id, position)
    select id, 'research_project', 'd3000000-0000-0000-0000-000000000001', 1
    from public.home_teasers where section_type = 'research_teaser'$$,
  'Super Admin can feature published content'
);
select throws_ok(
  $$insert into public.home_featured_items (teaser_id, content_type, content_id, position)
    select id, 'research_project', 'd3000000-0000-0000-0000-000000000002', 2
    from public.home_teasers where section_type = 'research_teaser'$$,
  '23514', null, 'featured content must be published'
);
reset role;

select * from finish();
rollback;
