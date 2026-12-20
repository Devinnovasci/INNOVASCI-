begin;
select no_plan();

-- Structure and seed -------------------------------------------------------------
select has_table('public', 'about_sections', 'about sections table exists');
select has_table('public', 'about_values', 'about values table exists');
select has_table('public', 'about_milestones', 'about milestones table exists');
select has_table('public', 'about_people', 'about people table exists');
select has_table('public', 'about_leadership', 'about leadership table exists');
select has_table('public', 'about_presence', 'about presence table exists');
select has_table('public', 'about_impact_metrics', 'about impact metrics table exists');
select has_table('public', 'about_menu_items', 'about menu table exists');
select has_type('public', 'people_group', 'people_group enum exists');
select has_type('public', 'about_section_type', 'about_section_type enum exists');
select hasnt_column('public', 'about_people', 'branch_name', 'About people do not duplicate branch names');
select is((select count(*) from public.about_sections), 18::bigint, '18 locked About sections are seeded');
select is(
  (select array_agg(section_type::text order by display_order) from public.about_sections),
  array['hero','company_intro','mission','vision','values_grid','story_timeline','what_we_build','scientific_ecosystem','organization_tree','people_grid','research_teaser','technology_teaser','global_presence','partnerships_teaser','impact_metrics','milestones','latest_news','cta'],
  'locked section order is exact'
);
select is((select count(*) from public.about_menu_items), 13::bigint, '13 About menu items are seeded');
select is((select count(distinct group_label) from public.about_menu_items), 4::bigint, 'the About mega-menu has four groups');
select is((select count(*) from public.about_milestones where kind = 'story'), 5::bigint, 'five story stages are seeded without dates');
select is((select count(*) from public.about_values), 0::bigint, 'no value is fabricated');
select is((select count(*) from public.about_people), 0::bigint, 'no person is fabricated');
select is((select count(*) from public.about_presence where status = 'published'), 0::bigint, 'no location is published without the owner publish step');
select is((select count(*) from public.about_presence where not officially_confirmed), 0::bigint, 'every location row is owner-confirmed');
select is((select count(*) from public.about_impact_metrics), 0::bigint, 'no impact metric is fabricated');
select is((select count(*) from public.pages where slug = 'about' and status = 'published'), 1::bigint, 'the About page shell is published');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.about_sections), 0::bigint, 'anon sees no draft About section');
select is((select count(*) from public.about_milestones), 0::bigint, 'anon sees no draft story row');
select is((select count(*) from public.about_menu_items), 13::bigint, 'anon sees the visible About menu');
select is((select count(*) from public.pages where slug = 'about'), 1::bigint, 'anon sees the published About page shell');
select throws_ok(
  $$insert into public.about_values (title, display_order) values ('Anon value', 1)$$,
  '42501', null, 'anon cannot write About values'
);
reset role;

-- Super Admin fixture ------------------------------------------------------------
insert into auth.users (id, email) values
  ('e1000000-0000-0000-0000-000000000001', 'about-super@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id = 'e1000000-0000-0000-0000-000000000001';

insert into auth.users (id, email) values
  ('e1000000-0000-0000-0000-000000000002', 'about-content@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'content_admin' where id = 'e1000000-0000-0000-0000-000000000002';

insert into auth.users (id, email) values
  ('e1000000-0000-0000-0000-000000000003', 'about-system@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'system_admin' where id = 'e1000000-0000-0000-0000-000000000003';

-- Content Admin: drafts only -----------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.about_sections (page_id, section_type, display_order, status)
    select id, 'mission', 101, 'draft' from public.pages where slug = 'about'$$,
  'Content Admin can create a draft About section'
);
select throws_ok(
  $$update public.about_sections set status = 'published' where display_order = 101$$,
  '42501', null, 'Content Admin cannot publish an About section'
);
select throws_ok(
  $$insert into public.seo_meta (content_type, content_id)
    select 'about', id from public.pages where slug = 'about'$$,
  '42501', null, 'Content Admin cannot edit About SEO'
);
select throws_ok(
  $$insert into public.about_sections (page_id, section_type, display_order, status, content)
    select id, 'custom_embed', 102, 'draft', '{"url":"https://www.youtube.com/embed/test"}'::jsonb
    from public.pages where slug = 'about'$$,
  '42501', null, 'Content Admin cannot create a custom embed'
);
select throws_ok(
  $$insert into public.about_settings (key, value) values ('embed_hosts', '[]'::jsonb)$$,
  '42501', null, 'Content Admin cannot edit About settings'
);
reset role;

-- System Admin: read only --------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$update public.about_sections set title = 'System edit' where display_order = 101$$,
  'System Admin update is rejected by RLS without an exception'
);
select is((select title from public.about_sections where display_order = 101), null::text, 'System Admin cannot change About content');
reset role;

-- Super Admin: publish, schedule, revisions --------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.about_sections (page_id, section_type, display_order, status)
    select id, 'rich_text', 104, 'draft' from public.pages where slug = 'about'$$,
  'Super Admin can create an empty draft section'
);
select throws_ok(
  $$update public.about_sections set status = 'published' where display_order = 104$$,
  '23514', null, 'an About section without a title or content cannot be published'
);
select lives_ok(
  $$update public.about_sections set title = 'Mission statement', status = 'published', publish_at = now() - interval '1 hour', unpublish_at = now() + interval '1 day'
    where display_order = 101$$,
  'Super Admin can publish an About section'
);
select is((select version from public.about_sections where display_order = 101), 2, 'section version increments on update');
select cmp_ok(
  (select count(*) from public.content_revisions where content_type = 'about_sections'),
  '>=', 2::bigint, 'section updates create revisions'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.about_sections set status = 'draft' where display_order = 101$$,
  'Content Admin update of a published section is rejected without an exception'
);
select is((select status from public.about_sections where display_order = 101), 'published'::public.content_status, 'Content Admin cannot unpublish an About section');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);

select set_config('request.jwt.claims', '{"role":"anon"}', true);
reset role;
set local role anon;
select is((select count(*) from public.about_sections where display_order = 101), 1::bigint, 'anon sees the published scheduled section');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
update public.about_sections set publish_at = now() + interval '1 hour', unpublish_at = null where display_order = 101;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
reset role;
set local role anon;
select is((select count(*) from public.about_sections where display_order = 101), 0::bigint, 'future publish_at hides the section');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
update public.about_sections set publish_at = now() - interval '2 hours', unpublish_at = now() - interval '1 hour' where display_order = 101;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
reset role;
set local role anon;
select is((select count(*) from public.about_sections where display_order = 101), 0::bigint, 'past unpublish_at hides the section');
reset role;

-- Embeds -------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.about_sections (page_id, section_type, display_order, status, content)
    select id, 'custom_embed', 103, 'draft', '{"url":"https://not-approved.example/embed"}'::jsonb
    from public.pages where slug = 'about'$$,
  '23514', null, 'custom embed host must be allow-listed'
);
select lives_ok(
  $$insert into public.about_settings (key, value) values ('embed_hosts', '["www.youtube.com"]'::jsonb)
    on conflict (key) do update set value = excluded.value$$,
  'Super Admin can update the embed allow-list'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$update public.about_settings set value = '["evil.example"]'::jsonb where key = 'embed_hosts'$$,
  'System Admin settings update is rejected by RLS without an exception'
);
select is((select value from public.about_settings where key = 'embed_hosts'), '["www.youtube.com"]'::jsonb, 'System Admin cannot change About settings');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.about_sections (page_id, section_type, display_order, status, content)
    select id, 'custom_embed', 103, 'draft', '{"url":"https://www.youtube.com/embed/test"}'::jsonb
    from public.pages where slug = 'about'$$,
  'Super Admin can create an allow-listed custom embed'
);

-- People, presence and impact validation -----------------------------------------
select throws_ok(
  $$insert into public.about_people (slug, full_name, status) values ('no-consent', 'No Consent', 'published')$$,
  '23514', null, 'a person without consent cannot be published'
);
select lives_ok(
  $$insert into public.about_people (slug, full_name, consent_confirmed, status)
    values ('about-person', 'About Person', true, 'published')$$,
  'a consented person can be published'
);
select lives_ok(
  $$insert into public.about_leadership (person_id, group_key, display_order)
    select id, 'leadership', 1 from public.about_people where slug = 'about-person'$$,
  'a published person can be assigned to a leadership group'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$delete from public.about_leadership where display_order = 1$$,
  'Content Admin leadership delete is rejected without an exception'
);
select is((select count(*) from public.about_leadership), 1::bigint, 'Content Admin cannot delete a leadership assignment');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.about_presence (category, name, status) values ('headquarters', 'Unconfirmed HQ', 'published')$$,
  '23514', null, 'a presence without official confirmation cannot be published'
);
select lives_ok(
  $$insert into public.about_presence (category, name, officially_confirmed, status)
    values ('headquarters', 'Confirmed HQ', true, 'published')$$,
  'a confirmed presence can be published'
);
select throws_ok(
  $$insert into public.about_impact_metrics (category, label, as_of, source_note, status)
    values ('scientific', 'Unverified metric', current_date, ' ', 'published')$$,
  '23514', null, 'an impact metric needs a source note'
);
select lives_ok(
  $$insert into public.about_impact_metrics (category, label, value_numeric, unit, as_of, source_note, status)
    values ('scientific', 'Verified metric', 12, 'units', current_date, 'Approved source', 'published')$$,
  'a sourced impact metric can be published'
);
select throws_ok(
  $$insert into public.about_milestones (kind, title, status) values ('milestone', 'No date', 'published')$$,
  '23514', null, 'a milestone needs an event date'
);
select lives_ok(
  $$insert into public.about_milestones (kind, title, status) values ('story', 'Story without date', 'published')$$,
  'a story stage may publish without a date'
);
select throws_ok(
  $$insert into public.about_menu_items (group_label, group_order, label, route, display_order)
    values ('COMPANY', 1, 'Unsafe', 'https://evil.example', 99)$$,
  '23514', null, 'About menu routes must be internal'
);
reset role;

-- Public reads -------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.about_people where slug = 'about-person'), 1::bigint, 'anon sees the consented person');
select is((select count(*) from public.about_leadership), 1::bigint, 'anon sees leadership for a consented person');
select is((select count(*) from public.about_presence where name = 'Confirmed HQ'), 1::bigint, 'anon sees the confirmed location');
select is((select count(*) from public.about_impact_metrics where label = 'Verified metric'), 1::bigint, 'anon sees the sourced metric');
select is((select count(*) from public.about_milestones where title = 'Story without date'), 1::bigint, 'anon sees the dated-free story row');
reset role;

-- SEO and menu are Super Admin only ----------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.seo_meta (content_type, content_id, title)
    select 'about', id, 'About SEO' from public.pages where slug = 'about'$$,
  'Super Admin can write About SEO'
);
select lives_ok(
  $$insert into public.about_menu_items (group_label, group_order, label, route, display_order)
    values ('COMPANY', 1, 'Extra About link', '/about/extra', 99)$$,
  'Super Admin can add an About menu item'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.seo_meta where content_type = 'about'), 1::bigint, 'anon can read About SEO');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.about_menu_items (group_label, group_order, label, route, display_order)
    values ('COMPANY', 1, 'Content link', '/about/content-link', 100)$$,
  '42501', null, 'Content Admin cannot edit About navigation'
);
reset role;

select * from finish();
rollback;
