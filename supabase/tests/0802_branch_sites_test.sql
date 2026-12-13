begin;
select no_plan();

-- Structural seed ---------------------------------------------------------------
select is(
  (select count(*) from public.pharma_topics where status <> 'draft'),
  0::bigint,
  'pharma topic labels are seeded as drafts'
);
select is(
  (select count(*) from public.pharma_departments),
  15::bigint,
  'fifteen pharma departments are seeded'
);
select is(
  (select count(*) from public.pharma_overview_stages),
  7::bigint,
  'seven pharma overview stages are seeded'
);
select is(
  (select count(*) from public.pharma_lifecycle_stages),
  17::bigint,
  'seventeen pharma lifecycle stages are seeded'
);
select is(
  (select count(*) from public.pharma_assets),
  0::bigint,
  'no pharma asset is fabricated by the seed'
);
select is(
  (select count(*) from public.pharma_products),
  0::bigint,
  'no pharma product is fabricated by the seed'
);
select is(
  (select count(*) from public.safs_portfolio_categories),
  14::bigint,
  'fourteen SAFS portfolio categories are seeded'
);
select is(
  (select count(*) from public.iaist_product_lines where is_baseline),
  3::bigint,
  'three baseline IAI&ST product lines are seeded'
);
select is(
  (select count(*) from public.iaist_products),
  0::bigint,
  'no IAI&ST product is fabricated by the seed'
);
select is(
  (select count(*) from public.branch_nav_items where status <> 'draft'),
  0::bigint,
  'branch navigation is seeded as drafts'
);

-- Public views and grants ------------------------------------------------------
select has_view('public', 'v_public_branch_nav', 'branch navigation view exists');
select has_view('public', 'v_public_pharma_assets', 'pharma asset view exists');
select has_view('public', 'v_public_safs_products', 'SAFS product view exists');
select has_view('public', 'v_public_iaist_products', 'IAI&ST product view exists');
select ok(
  has_table_privilege('service_role', 'public.pharma_assets', 'INSERT'),
  'service_role can write pharma assets'
);
select ok(
  has_table_privilege('service_role', 'public.iaist_products', 'INSERT'),
  'service_role can write IAI&ST products'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_pharma_assets), 0::bigint, 'anon sees no draft pharma assets');
select is((select count(*) from public.v_public_iaist_products), 0::bigint, 'anon sees no draft IAI&ST products');
select is((select count(*) from public.v_public_branch_nav), 0::bigint, 'anon sees no draft branch navigation');
reset role;

-- Admin and route guards -------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'super@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);

select throws_ok(
  $$insert into public.pages (slug, route, title, status)
    values ('bad-pharma-lab', '/pharmaceuticals/labs', 'Bad lab', 'draft')$$,
  '23514',
  null,
  'pharma routes cannot model laboratories as sub-units'
);
select throws_ok(
  $$insert into public.pages (slug, route, title, status)
    values ('bad-safs-lab', '/technology/smart-agriculture-food-safety/laboratory', 'Bad lab', 'draft')$$,
  '23514',
  null,
  'SAFS routes cannot model laboratories as sub-units'
);
select throws_ok(
  $$insert into public.pages (slug, route, title, status)
    values ('bad-ai-api', '/technology/ai-scientific-technologies/api', 'Bad API', 'draft')$$,
  '23514',
  null,
  'AI APIs are not IAI&ST sub-sites'
);
select throws_ok(
  $$insert into public.pages (slug, route, title, status)
    values ('bad-ai-model', '/technology/ai-scientific-technologies/ai-models', 'Bad model', 'draft')$$,
  '23514',
  null,
  'AI models are not IAI&ST sub-sites'
);
select lives_ok(
  $$insert into public.pages (slug, route, title, status)
    values ('ok-ai-new-section', '/technology/ai-scientific-technologies/new-valid-section', 'Valid section', 'draft')$$,
  'a valid IAI&ST product route is allowed'
);

select throws_ok(
  $$insert into public.pharma_assets (slug, name, provenance, status)
    values ('unconfirmed-asset', 'Unconfirmed asset', 'external_license_in', 'published')$$,
  '23514',
  null,
  'a pharma asset cannot publish without a confirmed stage'
);
select throws_ok(
  $$insert into public.iaist_products (line_id, slug, name, status)
    select id, 'unconfirmed-product', 'Unconfirmed product', 'published'
    from public.iaist_product_lines where slug = 'solar-pv'$$,
  '23514',
  null,
  'an IAI&ST product cannot publish without an origin handoff and stage'
);

-- Launch status ---------------------------------------------------------------
select is(
  (select launch_status from public.branches where slug = 'innova-sci-open-university'),
  'launching_soon'::public.branch_launch_status,
  'external branches default to launching_soon'
);
select is(
  (select launch_status from public.branches where slug = 'innova-sci-institute-of-research-development'),
  'live'::public.branch_launch_status,
  'internal branches launch live'
);
select lives_ok(
  $$update public.branch_categories set status = 'published'$$,
  'super admin publishes categories for the launch test'
);
select lives_ok(
  $$update public.branches set status = 'published' where slug = 'innova-sci-open-university'$$,
  'a launching_soon external branch can publish without a URL'
);
select throws_ok(
  $$update public.branches set launch_status = 'live' where slug = 'innova-sci-open-university'$$,
  '23514',
  null,
  'a live external branch cannot publish without a URL'
);

select * from finish();
rollback;
