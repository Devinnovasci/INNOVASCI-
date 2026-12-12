begin;
select no_plan();

-- ---------------------------------------------------------------------------
-- Structure: the hub adds exactly two base tables plus one column.
-- ---------------------------------------------------------------------------
select has_table('public', 'research_hub_content', 'research_hub_content exists');
select has_table('public', 'laboratory_platforms', 'laboratory_platforms exists');
select has_column('public', 'laboratories', 'platform_id', 'laboratories gains a nullable platform_id');
select hasnt_table('public', 'research_departments', 'no duplicate department table');
select hasnt_table('public', 'research_laboratories', 'no duplicate laboratory table');
select hasnt_table('public', 'research_hub_publications', 'no duplicate publication table');
select is(
  (select count(*) from information_schema.tables
   where table_schema = 'public' and table_type = 'BASE TABLE'
     and table_name in ('research_hub_content', 'laboratory_platforms')),
  2::bigint,
  'the hub owns only its two new base tables'
);
select is(
  (select count(*) from unnest(enum_range(null::public.research_hub_section))),
  6::bigint,
  'six locked hub sections exist'
);
select is(
  (select count(*) from public.research_hub_content),
  6::bigint,
  'structural seed creates one row per locked section'
);
select has_view('public', 'v_research_departments', 'departments view exists');
select has_view('public', 'v_research_laboratories', 'laboratories view exists');
select has_view('public', 'v_research_publications', 'publications view exists');
select has_view('public', 'v_research_ip', 'IP view exists');
select has_materialized_view('public', 'mv_research_impact', 'impact materialized view exists');
select has_function('public', 'search_research_publications', 'publication search RPC exists');
select has_function('public', 'refresh_research_impact', 'impact refresh RPC exists');
select is(
  (select relrowsecurity from pg_class where oid = 'public.research_hub_content'::regclass),
  true,
  'research_hub_content has RLS'
);
select is(
  (select relrowsecurity from pg_class where oid = 'public.laboratory_platforms'::regclass),
  true,
  'laboratory_platforms has RLS'
);
select has_trigger('public', 'research_hub_content', 'research_hub_guard', 'hub guard trigger exists');
select has_trigger('public', 'research_hub_content', 'research_hub_validate_featured', 'featured validation trigger exists');
select has_trigger('public', 'departments', 'departments_featured_cleanup', 'featured cleanup trigger exists');
select has_trigger('public', 'laboratories', 'laboratories_platform_guard', 'laboratory platform column guard exists');
select has_trigger('public', 'laboratories', 'laboratories_platform_column_guard', 'laboratory platform super-admin guard exists');

-- ---------------------------------------------------------------------------
-- RLS: anon sees published rows only; Content Admin cannot publish;
-- System Admin cannot edit hub content; Super Admin can.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'super@example.test'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'system@example.test'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'content@example.test');
update public.profiles set role = 'super_admin' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
update public.profiles set role = 'system_admin' where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
update public.profiles set role = 'content_admin' where id = 'cccccccc-cccc-cccc-cccc-cccccccccccc';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.research_hub_content set status = 'published' where section_key = 'hero'$$,
  'Super Admin publishes a hub section'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is(
  (select count(*) from public.research_hub_content where section_key = 'hero'),
  1::bigint,
  'anon reads the published hub section'
);
select is(
  (select count(*) from public.research_hub_content where section_key = 'overview'),
  0::bigint,
  'anon cannot read draft hub sections'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$update public.research_hub_content set status = 'published' where section_key = 'overview'$$,
  '42501',
  null,
  'Content Admin cannot publish a hub section'
);
select lives_ok(
  $$update public.research_hub_content set status = 'in_review' where section_key = 'overview'$$,
  'Content Admin may submit a hub section for review'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
update public.research_hub_content set display_order = 99 where section_key = 'overview';
select is(
  (select display_order from public.research_hub_content where section_key = 'overview'),
  2,
  'System Admin cannot edit hub content'
);

-- Laboratory platform links are Super Admin only.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
insert into public.departments (slug, name, status)
values ('test-research-department', 'Test Research Department', 'published');
insert into public.laboratories (department_id, slug, name, status)
select id, 'test-research-laboratory', 'Test Research Laboratory', 'published'
from public.departments where slug = 'test-research-department';
insert into public.laboratory_platforms (laboratory_id, platform_id, status)
select l.id, p.id, 'published'
from public.laboratories l, public.platforms p
where l.slug = 'test-research-laboratory' and p.slug = 'modelforge';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.laboratory_platforms (laboratory_id, platform_id, status)
    select l.id, p.id, 'published'
    from public.laboratories l, public.platforms p
    where l.slug = 'test-research-laboratory' and p.slug = 'modelgateway'$$,
  '42501',
  null,
  'Content Admin cannot change laboratory platform links'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
select lives_ok(
  $$update public.laboratories set platform_id = (select id from public.platforms where slug = 'modelforge')
    where slug = 'test-research-laboratory'$$,
  'Super Admin may set the primary laboratory platform'
);

select * from finish();
rollback;
