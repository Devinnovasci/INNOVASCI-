begin;
select no_plan();

-- ---------------------------------------------------------------------------
-- Structure: MMS owns presentation tables only. Canonical entities stay where
-- they are; publications are read from the RMS.
-- ---------------------------------------------------------------------------
select has_table('public', 'content_categories', 'content_categories exists');
select has_table('public', 'authors', 'authors exists');
select has_table('public', 'content_items', 'content_items exists');
select has_table('public', 'content_item_authors', 'content_item_authors exists');
select has_table('public', 'content_relations', 'content_relations exists');
select has_table('public', 'media_coverage_items', 'media_coverage_items exists');
select has_table('public', 'event_items', 'event_items exists');
select has_table('public', 'press_resource_files', 'press_resource_files exists');
select has_table('public', 'publication_media_presentation', 'publication media presentation exists');
select has_table('public', 'approval_scopes', 'approval scopes exist');
select has_table('public', 'approval_matrix', 'approval matrix exists');
select has_table('public', 'newsletter_subscribers', 'newsletter subscribers exist');
select has_table('public', 'content_views', 'content views exist');
select hasnt_table('public', 'media_publications', 'no duplicate publications table');
select hasnt_table('public', 'media_events', 'no duplicate events table');
select hasnt_table('public', 'media_authors', 'no duplicate authors table');
select hasnt_table('public', 'media_platforms', 'no duplicate platforms table');
select hasnt_column('public', 'publication_media_presentation', 'title', 'presentation does not duplicate title');
select hasnt_column('public', 'publication_media_presentation', 'authors', 'presentation does not duplicate authors');
select hasnt_column('public', 'publication_media_presentation', 'doi', 'presentation does not duplicate DOI');
select hasnt_column('public', 'publication_media_presentation', 'journal', 'presentation does not duplicate journal');
select hasnt_column('public', 'publication_media_presentation', 'publication_date', 'presentation does not duplicate publication date');
select has_column('public', 'publication_media_presentation', 'media_facing_summary', 'presentation stores the media-facing summary');

select has_view('public', 'v_media_content', 'content view exists');
select has_view('public', 'v_media_publications', 'publication view exists');
select has_view('public', 'v_media_events', 'event view exists');
select has_view('public', 'v_media_coverage', 'coverage view exists');
select has_view('public', 'v_media_press_resources', 'press resource view exists');
select has_view('public', 'v_media_relations', 'relation view exists');
select has_function('public', 'search_media', 'media search RPC exists');
select has_function('public', 'flip_media_event_status', 'event status flip function exists');
select has_function('public', 'increment_content_view', 'content view increment RPC exists');
select is(
  (select count(*) from public.approval_matrix),
  11::bigint,
  'approval matrix seeds the locked scopes'
);
select is(
  (select count(distinct content_type) from public.approval_matrix),
  10::bigint,
  'all ten media content types have approval rules'
);

select is((select relrowsecurity from pg_class where oid = 'public.content_items'::regclass), true, 'content_items has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.authors'::regclass), true, 'authors has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.content_categories'::regclass), true, 'content_categories has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.content_relations'::regclass), true, 'content_relations has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.media_coverage_items'::regclass), true, 'media_coverage_items has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.event_items'::regclass), true, 'event_items has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.press_resource_files'::regclass), true, 'press_resource_files has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.publication_media_presentation'::regclass), true, 'presentation has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.approval_scopes'::regclass), true, 'approval_scopes has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.approval_matrix'::regclass), true, 'approval_matrix has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.newsletter_subscribers'::regclass), true, 'newsletter_subscribers has RLS');
select is((select relrowsecurity from pg_class where oid = 'public.content_views'::regclass), true, 'content_views has RLS');

select has_trigger('public', 'content_items', 'content_items_publish_guard', 'content publish guard exists');
select has_trigger('public', 'content_items', 'content_items_audit', 'content audit trigger exists');
select has_trigger('public', 'publish_approvals', 'publish_approvals_guard', 'approval guard exists');
select has_trigger('public', 'publication_media_presentation', 'publication_media_presentation_guard', 'publication presentation guard exists');

-- ---------------------------------------------------------------------------
-- Roles and draft/publish boundaries.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'media-super@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'media-content@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'media-system@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'media-scientific@example.test'),
  ('55555555-5555-5555-5555-555555555555', 'media-executive@example.test'),
  ('66666666-6666-6666-6666-666666666666', 'media-metadata@example.test');
update public.profiles set role = 'super_admin' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set role = 'content_admin' where id in (
  '22222222-2222-2222-2222-222222222222',
  '44444444-4444-4444-4444-444444444444',
  '55555555-5555-5555-5555-555555555555',
  '66666666-6666-6666-6666-666666666666'
);
update public.profiles set role = 'system_admin' where id = '33333333-3333-3333-3333-333333333333';
insert into public.approval_scopes (user_id, scope, granted_by) values
  ('44444444-4444-4444-4444-444444444444', 'scientific', '11111111-1111-1111-1111-111111111111'),
  ('55555555-5555-5555-5555-555555555555', 'executive_communications', '11111111-1111-1111-1111-111111111111'),
  ('55555555-5555-5555-5555-555555555555', 'editorial', '11111111-1111-1111-1111-111111111111'),
  ('66666666-6666-6666-6666-666666666666', 'metadata_verification', '11111111-1111-1111-1111-111111111111');

insert into public.content_categories (slug, name, content_type, status)
values ('test-media-news', 'Test Media News', 'news', 'published');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.content_items (content_type, title, slug, status, published_at)
    values ('news', 'Content Admin published', 'content-admin-published', 'published', now())$$,
  '42501',
  null,
  'Content Admin cannot create published content'
);
select lives_ok(
  $$insert into public.content_items (content_type, title, slug, status)
    values ('news', 'Content Admin draft', 'content-admin-draft', 'draft')$$,
  'Content Admin can create a draft'
);
select throws_ok(
  $$update public.content_items set status='published', published_at=now()
    where slug='content-admin-draft'$$,
  '42501',
  null,
  'Content Admin cannot publish a draft'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.content_items (content_type, title, slug, status, created_by)
    values ('news', 'Unapproved published', 'unapproved-published', 'draft', '11111111-1111-1111-1111-111111111111')$$,
  'Super Admin can create a draft'
);
select throws_ok(
  $$update public.content_items set status = 'published', published_at = now()
    where slug = 'unapproved-published'$$,
  '42501',
  null,
  'Publishing without every approval is rejected by the database'
);

-- ---------------------------------------------------------------------------
-- Public visibility: drafts stay invisible; published rows reach anon.
-- ---------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '', true);
insert into public.content_items (content_type, title, slug, excerpt, status, published_at)
values
  ('news', 'Public fixture', 'public-media-fixture', 'Visible to anon.', 'published', now()),
  ('news', 'Draft fixture', 'draft-media-fixture', 'Never visible to anon.', 'draft', null);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_media_content where slug = 'public-media-fixture'), 1::bigint, 'anon reads published content');
select is((select count(*) from public.v_media_content where slug = 'draft-media-fixture'), 0::bigint, 'anon cannot read draft content');
select is((select count(*) from public.search_media('draft fixture', null, null, null, null, null, null, null, null, null) where slug = 'draft-media-fixture'), 0::bigint, 'search_media never returns drafts');
select is((select count(*) from public.search_media('public fixture', null, null, null, null, null, null, null, null, null) where slug = 'public-media-fixture'), 1::bigint, 'search_media returns published content');
select throws_ok(
  $$select count(*) from public.newsletter_subscribers$$,
  '42501',
  null,
  'anon cannot read newsletter subscribers'
);

reset role;
select set_config('request.jwt.claims', '', true);

-- ---------------------------------------------------------------------------
-- Coverage is archived separately and external. Events flip to past.
-- ---------------------------------------------------------------------------
insert into public.content_items (content_type, title, slug, status, published_at)
values
  ('media_coverage', 'External coverage fixture', 'external-coverage-fixture', 'published', now()),
  ('event', 'Event fixture', 'event-media-fixture', 'published', now());
insert into public.media_coverage_items
  (content_item_id, source, publication_name, coverage_type, external_url)
select id, 'Example Source', 'Example Publication', 'news', 'https://example.test/coverage'
from public.content_items where slug = 'external-coverage-fixture';
insert into public.event_items
  (content_item_id, event_type, starts_at, ends_at, event_status)
select id, 'webinar', now() - interval '1 day', now() - interval '1 hour', 'upcoming'
from public.content_items where slug = 'event-media-fixture';

select lives_ok($$select public.flip_media_event_status()$$, 'event status flip runs');
select is(
  (select event_status::text from public.event_items e join public.content_items c on c.id = e.content_item_id where c.slug = 'event-media-fixture'),
  'past',
  'past events flip automatically'
);
select is(
  (select count(*) from public.v_media_coverage where slug = 'external-coverage-fixture'),
  1::bigint,
  'coverage view exposes external coverage'
);

-- ---------------------------------------------------------------------------
-- Publication presentation: metadata-only overlay, RMS stays canonical.
-- ---------------------------------------------------------------------------
insert into public.departments (slug, name, status)
values ('media-test-department', 'Media Test Department', 'published');
insert into public.publications (department_id, slug, title, abstract, publication_type, published_year, status)
select id, 'media-presentation-test', 'RMS canonical title', 'RMS abstract', 'peer_reviewed', 2026, 'published'
from public.departments where slug = 'media-test-department';
insert into public.publication_media_presentation (publication_id, media_facing_summary, status)
select id, 'Media summary only', 'published' from public.publications where slug = 'media-presentation-test';
select is(
  (select title from public.v_media_publications where slug = 'media-presentation-test'),
  'RMS canonical title',
  'publication view reads title from the RMS'
);
select is(
  (select media_facing_summary from public.v_media_publications where slug = 'media-presentation-test'),
  'Media summary only',
  'publication view reads the media-facing summary from the overlay'
);


-- ---------------------------------------------------------------------------
-- Approval matrix: every content type is gated independently.
-- ---------------------------------------------------------------------------
insert into public.content_items (content_type, title, slug, status, created_by)
values
  ('news', 'Matrix news', 'matrix-news', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('press_release', 'Matrix press release', 'matrix-press-release', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('insight', 'Matrix insight', 'matrix-insight', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('blog', 'Matrix blog', 'matrix-blog', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('media_coverage', 'Matrix coverage', 'matrix-coverage', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('event', 'Matrix event', 'matrix-event', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('platform_update', 'Matrix platform update', 'matrix-platform-update', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('pipeline_update', 'Matrix pipeline update', 'matrix-pipeline-update', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('press_resource', 'Matrix press resource', 'matrix-press-resource', 'draft', '11111111-1111-1111-1111-111111111111'),
  ('media_asset', 'Matrix brand asset', 'matrix-brand-asset', 'draft', '11111111-1111-1111-1111-111111111111');
insert into public.platforms (slug, name, status)
values ('media-draft-platform', 'Media Draft Platform', 'draft');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-news'$$, '42501', null, 'news needs editorial approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-press-release'$$, '42501', null, 'press release needs executive approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-insight'$$, '42501', null, 'insight needs scientific approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-blog'$$, '42501', null, 'blog needs editorial approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-coverage'$$, '42501', null, 'coverage needs external-source approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-event'$$, '42501', null, 'event needs event approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-platform-update'$$, '42501', null, 'platform update needs editorial approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-pipeline-update'$$, '42501', null, 'pipeline update needs scientific and executive approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-press-resource'$$, '42501', null, 'press resource needs editorial approval');
select throws_ok($$update public.content_items set status='published', published_at=now() where slug='matrix-brand-asset'$$, '42501', null, 'brand asset needs brand approval');
select throws_ok($$update public.content_items set content_type='insight' where slug='content-admin-draft'$$, '23514', null, 'content type is immutable after creation');

-- Pipeline updates require both independent scopes.
insert into public.publish_approvals
  (content_type, content_id, required_scope, status, requested_by)
select 'content_item', id, 'scientific', 'pending', '11111111-1111-1111-1111-111111111111'
from public.content_items where slug = 'matrix-pipeline-update';
insert into public.publish_approvals
  (content_type, content_id, required_scope, status, requested_by)
select 'content_item', id, 'executive_communications', 'pending', '11111111-1111-1111-1111-111111111111'
from public.content_items where slug = 'matrix-pipeline-update';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select throws_ok(
  $$update public.publish_approvals set status='approved', approved_by='44444444-4444-4444-4444-444444444444'
    where required_scope='executive_communications'
      and content_id=(select id from public.content_items where slug='matrix-pipeline-update')$$,
  'P0001',
  null,
  'a scientific-scope user cannot approve an executive sign-off'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}', true);
select lives_ok(
  $$update public.publish_approvals set status='approved', approved_by='55555555-5555-5555-5555-555555555555'
    where required_scope='executive_communications'
      and content_id=(select id from public.content_items where slug='matrix-pipeline-update')$$,
  'executive-scope user approves the executive sign-off'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);
select lives_ok(
  $$update public.publish_approvals set status='approved', approved_by='44444444-4444-4444-4444-444444444444'
    where required_scope='scientific'
      and content_id=(select id from public.content_items where slug='matrix-pipeline-update')$$,
  'scientific-scope user approves the scientific sign-off'
);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$update public.content_items set status='published', published_at=now() where slug='matrix-pipeline-update'$$,
  'pipeline update publishes only after both scopes approve'
);

-- An author cannot approve their own content.
insert into public.publish_approvals
  (content_type, content_id, required_scope, status, requested_by)
select 'content_item', id, 'editorial', 'pending', '11111111-1111-1111-1111-111111111111'
from public.content_items where slug = 'matrix-news';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$update public.publish_approvals set status='approved', approved_by='11111111-1111-1111-1111-111111111111'
    where required_scope='editorial'
      and content_id=(select id from public.content_items where slug='matrix-news')$$,
  'P0001',
  null,
  'an author cannot self-approve'
);

-- Every relation resolves to a canonical published row.
insert into public.publish_approvals
  (content_type, content_id, required_scope, status, requested_by, approved_by, approved_at)
select 'content_item', id, 'editorial', 'approved',
       '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-555555555555', now()
from public.content_items where slug = 'matrix-news';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.content_relations (content_item_id, target_type, target_id)
    select id, 'platform', '00000000-0000-0000-0000-000000000000'
    from public.content_items where slug='matrix-news'$$,
  '23503',
  null,
  'a relation target must exist in its canonical table'
);
select lives_ok(
  $$insert into public.content_relations (content_item_id, target_type, target_id)
    select c.id, 'platform', p.id
    from public.content_items c, public.platforms p
    where c.slug='matrix-news' and p.slug='media-draft-platform'$$,
  'a relation can point at a canonical draft row'
);
select throws_ok(
  $$update public.content_items set status='published', published_at=now() where slug='matrix-news'$$,
  'P0001',
  null,
  'publishing rejects relations to non-published canonical rows'
);

-- ---------------------------------------------------------------------------
-- Publication presentation needs metadata verification.
-- ---------------------------------------------------------------------------
reset role;
select set_config('request.jwt.claims', '', true);
update public.publication_media_presentation
set media_facing_summary = 'Unverified summary',
    status = 'draft',
    created_by = '11111111-1111-1111-1111-111111111111'
where publication_id = (select id from public.publications where slug = 'media-presentation-test');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$update public.publication_media_presentation set status='published'
    where publication_id=(select id from public.publications where slug='media-presentation-test')$$,
  '42501',
  null,
  'publication presentation needs metadata verification before publishing'
);

reset role;
select set_config('request.jwt.claims', '', true);
insert into public.publish_approvals
  (content_type, content_id, required_scope, status, requested_by, approved_by, approved_at)
select 'publication_media_presentation', id, 'metadata_verification', 'approved',
       '11111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', now()
from public.publication_media_presentation
where publication_id = (select id from public.publications where slug = 'media-presentation-test');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$update public.publication_media_presentation set status='published'
    where publication_id=(select id from public.publications where slug='media-presentation-test')$$,
  'verified publication presentation publishes'
);

reset role;
select set_config('request.jwt.claims', '', true);

select * from finish();
rollback;
