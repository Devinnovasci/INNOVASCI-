begin;
select no_plan();

-- Structure and seed -------------------------------------------------------------
select has_table('public', 'partners', 'partners table exists');
select has_table('public', 'collaborations', 'collaborations table exists');
select has_table('public', 'collaboration_projects', 'projects table exists');
select has_table('public', 'case_studies', 'case studies table exists');
select has_table('public', 'partnership_documents', 'documents table exists');
select has_table('public', 'partnership_applications', 'applications table exists');
select has_table('public', 'partnership_timeline_events', 'timeline table exists');
select has_type('public', 'collaboration_status', 'collaboration status enum exists');
select has_type('public', 'application_workflow', 'application workflow enum exists');
select is((select count(*) from public.partner_types), 12::bigint, 'twelve partner types are seeded');
select is((select count(*) from public.collaboration_models), 12::bigint, 'twelve collaboration models are seeded');
select is((select count(*) from public.collaboration_areas), 12::bigint, 'twelve collaboration areas are seeded');
select is((select count(*) from public.partners), 0::bigint, 'no partner is fabricated');
select is((select count(*) from public.collaborations), 0::bigint, 'no collaboration is fabricated');
select is((select count(*) from public.case_studies), 0::bigint, 'no case study is fabricated');
select is((select count(*) from public.partnership_applications), 0::bigint, 'no application is fabricated');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.partners), 0::bigint, 'anon sees no partner');
select is((select count(*) from public.v_public_partners), 0::bigint, 'public partner view is empty');
select is((select count(*) from public.v_public_collaborations), 0::bigint, 'public collaboration view is empty');
select throws_ok(
  $$insert into public.partners (name, slug, partner_type_id, created_by)
    values ('Anon Partner', 'anon-partner', (select id from public.partner_types where slug = 'university'), 'c1000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'anon cannot create a partner'
);
reset role;

-- Role fixtures ------------------------------------------------------------------
insert into auth.users (id, email) values
  ('c1000000-0000-0000-0000-000000000001', 'collab-super@example.test'),
  ('c1000000-0000-0000-0000-000000000002', 'collab-super-two@example.test'),
  ('c1000000-0000-0000-0000-000000000003', 'collab-content@example.test'),
  ('c1000000-0000-0000-0000-000000000004', 'collab-system@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id in ('c1000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000002');
update public.profiles set role = 'content_admin' where id = 'c1000000-0000-0000-0000-000000000003';
update public.profiles set role = 'system_admin' where id = 'c1000000-0000-0000-0000-000000000004';

-- Content Admin creates a private draft partner ----------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.partners (id, name, slug, partner_type_id, short_description, status, visibility, relationship_verified, disclosure_approved, description_accurate, created_by)
    values ('c2000000-0000-0000-0000-000000000001', 'Test University', 'test-university', (select id from public.partner_types where slug = 'university'), 'A test partner', 'draft', 'internal_only', true, true, true, auth.uid())$$,
  'Content Admin can create a private draft partner'
);
select throws_ok(
  $$update public.partners set visibility = 'public' where id = 'c2000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'Content Admin cannot make a partner public'
);
select throws_ok(
  $$update public.partners set status = 'published' where id = 'c2000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'Content Admin cannot publish a partner'
);
reset role;

-- Super Admin approval and a different Super Admin publisher ---------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    values ('partner', 'c2000000-0000-0000-0000-000000000001', 'super_admin', 'approved', null, auth.uid(), now())$$,
  'Super Admin records partner publication approval'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.partners set status = 'published', visibility = 'public', partner_status = 'active', updated_by = auth.uid()
    where id = 'c2000000-0000-0000-0000-000000000001'$$,
  'A different Super Admin publishes the partner'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_partners), 1::bigint, 'public view exposes the approved partner');
select is((select count(*) from public.partners), 1::bigint, 'anon sees the published partner');
reset role;

-- Collaboration draft, approval, publication ------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.collaborations (id, title, slug, partner_id, collaboration_model_id, description, objective, collaboration_status, status, visibility, created_by)
    values ('c2000000-0000-0000-0000-000000000002', 'Test Collaboration', 'test-collaboration', 'c2000000-0000-0000-0000-000000000001', (select id from public.collaboration_models where slug = 'research-collaboration'), 'Joint test work', 'Test the collaboration pipeline', 'active', 'draft', 'internal_only', auth.uid())$$,
  'Content Admin can create a private draft collaboration'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    values ('collaboration', 'c2000000-0000-0000-0000-000000000002', 'super_admin', 'approved', null, auth.uid(), now())$$,
  'Super Admin records collaboration publication approval'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.collaborations set status = 'published', visibility = 'public', updated_by = auth.uid()
    where id = 'c2000000-0000-0000-0000-000000000002'$$,
  'A different Super Admin publishes the collaboration'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_collaborations), 1::bigint, 'public view exposes the published collaboration');
reset role;

-- Case study: confidentiality review and publication ------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.case_studies (id, title, slug, partner_id, collaboration_id, challenge, status, visibility, created_by)
    values ('c2000000-0000-0000-0000-000000000003', 'Test Case Study', 'test-case-study', 'c2000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000002', '{"text":"A reviewed challenge"}'::jsonb, 'draft', 'internal_only', auth.uid())$$,
  'Content Admin can create a private draft case study'
);
select throws_ok(
  $$update public.case_studies set status = 'published', visibility = 'public' where id = 'c2000000-0000-0000-0000-000000000003'$$,
  '42501', null, 'Content Admin cannot publish a case study'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    values ('case_study', 'c2000000-0000-0000-0000-000000000003', 'super_admin', 'approved', null, auth.uid(), now())$$,
  'Super Admin records case study publication approval'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.case_studies set status = 'published', visibility = 'public', confidentiality_reviewed_by = auth.uid(), updated_by = auth.uid()
    where id = 'c2000000-0000-0000-0000-000000000003'$$,
  'A different Super Admin publishes the reviewed case study'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_case_studies), 1::bigint, 'public view exposes the approved case study');
reset role;

-- Documents: public only after a clean scan --------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.partnership_documents (partner_id, document_type, title, storage_path, visibility, scan_status, uploaded_by)
    values ('c2000000-0000-0000-0000-000000000001', 'mou', 'Unsafe document', 'partnerships/unsafe.pdf', 'public', 'pending', auth.uid())$$,
  '23514', null, 'A pending document cannot be public'
);
select lives_ok(
  $$insert into public.partnership_documents (id, partner_id, document_type, title, storage_path, visibility, scan_status, uploaded_by)
    values ('c2000000-0000-0000-0000-000000000004', 'c2000000-0000-0000-0000-000000000001', 'mou', 'Safe document', 'partnerships/safe.pdf', 'internal_only', 'pending', auth.uid())$$,
  'Super Admin can store an internal pending document'
);
select lives_ok(
  $$update public.partnership_documents set scan_status = 'clean' where id = 'c2000000-0000-0000-0000-000000000004'$$,
  'Scan status can be recorded as clean'
);
select lives_ok(
  $$update public.partnership_documents set visibility = 'public' where id = 'c2000000-0000-0000-0000-000000000004'$$,
  'A clean document can be made public'
);
reset role;

-- Application reference, triage and final decision -------------------------------
select lives_ok(
  $$select public.next_partnership_application_reference()$$,
  'The application reference generator works'
);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.partnership_applications (id, reference, organization, contact_name, email, proposed_collaboration, workflow_status, consent_at)
    values ('c2000000-0000-0000-0000-000000000005', 'PART-TEST-0001', 'Test Org', 'Test Contact', 'contact@example.test', 'A proposed collaboration', 'submission', now())$$,
  'Super Admin can create an application fixture'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$update public.partnership_applications set workflow_status = 'admin_review', internal_notes = 'Triage started'
    where id = 'c2000000-0000-0000-0000-000000000005'$$,
  'Content Admin can triage an application'
);
select throws_ok(
  $$update public.partnership_applications set workflow_status = 'approved' where id = 'c2000000-0000-0000-0000-000000000005'$$,
  '42501', null, 'Content Admin cannot approve an application'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$update public.partnership_applications set workflow_status = 'approved', resulting_partner_id = 'c2000000-0000-0000-0000-000000000001'
    where id = 'c2000000-0000-0000-0000-000000000005'$$,
  'Super Admin can approve an application'
);
reset role;


-- Audit, investor publication and parent-child publication gates -----------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select ok(
  (select count(*) from public.audit_log where table_name = 'partners' and row_id = 'c2000000-0000-0000-0000-000000000001' and action = 'UPDATE') >= 1,
  'partner publication and visibility changes are audited'
);
select ok(
  (select count(*) from public.audit_log where table_name = 'partnership_applications' and row_id = 'c2000000-0000-0000-0000-000000000005' and action = 'UPDATE') >= 1,
  'application decisions are audited'
);
select lives_ok(
  $$insert into public.partners (id, name, slug, partner_type_id, status, visibility, relationship_verified, disclosure_approved, description_accurate, partner_status, created_by)
    values ('c2000000-0000-0000-0000-000000000006', 'Test Investor', 'test-investor', (select id from public.partner_types where slug = 'investor'), 'draft', 'public', true, true, true, 'active', auth.uid())$$,
  'Super Admin can create an investor-type partner draft'
);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    values ('partner', 'c2000000-0000-0000-0000-000000000006', 'super_admin', 'approved', null, auth.uid(), now())$$,
  'Investor partner has a Super Admin publication approval'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$update public.partners set status = 'published', updated_by = auth.uid() where id = 'c2000000-0000-0000-0000-000000000006'$$,
  '23514', null, 'An investor-type partner without a non-investment collaboration cannot be published'
);
select lives_ok(
  $$insert into public.partners (id, name, slug, partner_type_id, status, visibility, relationship_verified, disclosure_approved, description_accurate, partner_status, created_by)
    values ('c2000000-0000-0000-0000-000000000007', 'Draft Parent', 'draft-parent', (select id from public.partner_types where slug = 'university'), 'draft', 'public', true, true, true, 'active', auth.uid())$$,
  'A draft parent partner fixture exists'
);
select lives_ok(
  $$insert into public.collaborations (id, title, slug, partner_id, collaboration_model_id, objective, collaboration_status, status, visibility, created_by)
    values ('c2000000-0000-0000-0000-000000000008', 'Draft Child', 'draft-child', 'c2000000-0000-0000-0000-000000000007', (select id from public.collaboration_models where slug = 'research-collaboration'), 'Test child gate', 'active', 'draft', 'internal_only', auth.uid())$$,
  'A draft collaboration can reference a non-published partner'
);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, requested_by, approved_by, approved_at)
    values ('collaboration', 'c2000000-0000-0000-0000-000000000008', 'super_admin', 'approved', null, auth.uid(), now())$$,
  'The draft collaboration has a Super Admin approval'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$update public.collaborations set status = 'published', visibility = 'public', updated_by = auth.uid() where id = 'c2000000-0000-0000-0000-000000000008'$$,
  '23514', null, 'A child cannot become public while its partner is not published'
);
reset role;

-- Page composition, document privacy and storage policy --------------------------
select is(
  (select count(*) from public.page_sections s join public.pages p on p.id = s.page_id
   where p.slug = 'collaborations' and s.status = 'published' and s.archived_at is null),
  10::bigint,
  'all ten collaboration sections are published in locked order'
);
select is(
  (select array_agg(s.type order by s.position) from public.page_sections s join public.pages p on p.id = s.page_id where p.slug = 'collaborations'),
  array['collab_hero','collab_why','partners','areas','models','projects','stories','ecosystem','partner_with_us','contact']::text[],
  'collaboration section order is locked'
);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  'select * from public.partnership_documents',
  '42501', null, 'anon cannot read partnership document metadata'
);
select is((select count(*) from public.v_public_partners), 1::bigint, 'only the approved public partner is visible');
select throws_ok('select * from public.partnership_applications', '42501', null, 'anon cannot read partnership applications');
select throws_ok('select * from public.partnership_application_files', '42501', null, 'anon cannot read application files');
reset role;

-- Content Admin cannot read documents or change their visibility.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*) from public.partnership_documents), 0::bigint, 'Content Admin cannot read partnership documents');
with changed as (
  update public.partnership_documents set visibility = 'internal_only'
  where id = 'c2000000-0000-0000-0000-000000000004' returning 1
)
select is((select count(*) from changed), 0::bigint, 'Content Admin cannot change document visibility');
reset role;

-- Unlisted and archived records are invisible to anon.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$update public.partners set visibility = 'unlisted', updated_by = auth.uid()
    where id = 'c2000000-0000-0000-0000-000000000001'$$,
  'Super Admin can unlist a published partner'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.partners), 0::bigint, 'anon cannot read an unlisted partner');
select is((select count(*) from public.v_public_partners), 0::bigint, 'unlisted partners are excluded from the public view');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$update public.partners set visibility = 'public', status = 'archived', updated_by = auth.uid()
    where id = 'c2000000-0000-0000-0000-000000000001'$$,
  'Super Admin can archive a published partner'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.partners), 0::bigint, 'anon cannot read an archived partner');
select is((select count(*) from public.v_public_partners), 0::bigint, 'archived partners are excluded from the public view');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.partners set status = 'published', visibility = 'public', updated_by = auth.uid()
    where id = 'c2000000-0000-0000-0000-000000000001'$$,
  'A different Super Admin can restore the public partner fixture'
);
reset role;

select is(
  (select count(*) from pg_policies
   where schemaname = 'storage' and tablename = 'objects' and policyname = 'private_documents_read'
     and qual like '%private-documents%'),
  0::bigint,
  'authenticated storage reads exclude the private-documents bucket'
);

select * from finish();
rollback;
