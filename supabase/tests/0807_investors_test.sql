begin;
select no_plan();

select has_table('public', 'investor_content', 'investor content table exists');
select has_table('public', 'funding_rounds', 'funding rounds table exists');
select has_table('public', 'report_presentations', 'reports table exists');
select has_table('public', 'corporate_documents', 'corporate documents table exists');
select has_table('public', 'announcements', 'announcements table exists');
select has_table('public', 'data_room_documents', 'data room documents table exists');
select has_table('public', 'data_room_access_requests', 'data room requests table exists');
select has_type('public', 'ir_group', 'investor group enum exists');
select has_type('public', 'dr_request_status', 'data room request enum exists');
select is((select count(*) from public.investor_content), 62::bigint, 'sixty-two structured investor sections are seeded');
select is((select count(*) from public.investor_content where status <> 'draft'), 0::bigint, 'every seeded investor section is draft');
select is((select count(*) from public.funding_rounds), 0::bigint, 'no funding round is fabricated');
select is((select count(*) from public.report_presentations), 0::bigint, 'no report is fabricated');
select is((select count(*) from public.corporate_documents), 0::bigint, 'no corporate document is fabricated');
select is((select count(*) from public.announcements), 0::bigint, 'no announcement is fabricated');
select is((select count(*) from public.data_room_documents), 0::bigint, 'no data-room document is fabricated');
select is((select count(*) from public.data_room_access_requests), 0::bigint, 'no data-room request is fabricated');
select is((select count(*) from public.investor_contacts), 0::bigint, 'no investor contact is fabricated');
select is((select count(*) from public.future_gated_sections where enabled), 0::bigint, 'every future-gated section is disabled');
select hasnt_column('public', 'v_public_investor_content', 'created_by', 'the public investor view hides authors');
select hasnt_column('public', 'v_public_announcements', 'created_at', 'the public announcement view hides workflow timestamps');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_investor_content), 0::bigint, 'anon sees no draft investor section');
select is((select count(*) from public.v_public_announcements), 0::bigint, 'anon sees no announcement');
select is((select count(*) from public.v_public_funding_rounds), 0::bigint, 'anon sees no funding round');
select throws_ok(
  $$insert into public.investor_content (group_key, section_key, title) values ('overview', 'anon-section', 'Anon')$$,
  '42501', null, 'anon cannot create investor content'
);
reset role;

-- Role fixtures ------------------------------------------------------------------
insert into auth.users (id, email) values
  ('d1000000-0000-0000-0000-000000000001', 'ir-super-one@example.test'),
  ('d1000000-0000-0000-0000-000000000002', 'ir-super-two@example.test'),
  ('d1000000-0000-0000-0000-000000000003', 'ir-content@example.test'),
  ('d1000000-0000-0000-0000-000000000004', 'ir-approved@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id in ('d1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000002');
update public.profiles set role = 'content_admin' where id = 'd1000000-0000-0000-0000-000000000003';

-- Content Admin drafts an investor section, but cannot publish it ------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.investor_content (id, group_key, section_key, title, body, status, created_by)
    values ('d2000000-0000-0000-0000-000000000001', 'overview', 'overview_company', 'Company Overview', '{"text":"A sourced overview."}'::jsonb, 'draft', auth.uid())$$,
  'Content Admin can create a draft investor section'
);
select throws_ok(
  $$update public.investor_content set status = 'published' where id = 'd2000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'Content Admin cannot publish investor content'
);
reset role;

-- Super Admin approval and publication ------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, approved_by, approved_at)
    values ('investor_content', 'd2000000-0000-0000-0000-000000000001', 'super_admin', 'approved', auth.uid(), now())$$,
  'Super Admin records investor-content approval'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.investor_content set status = 'published', updated_by = auth.uid() where id = 'd2000000-0000-0000-0000-000000000001'$$,
  'A different Super Admin publishes the investor section'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_investor_content), 1::bigint, 'anon sees the published investor section');
reset role;

-- Funding rounds require approval and are never public by default -----------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.funding_rounds (id, round_name, status, content_status, public_visibility, created_by)
    values ('d2000000-0000-0000-0000-000000000002', 'Test Round', 'closed', 'draft', false, auth.uid())$$,
  '42501', null, 'Content Admin cannot create a funding round'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.funding_rounds (id, round_name, status, content_status, public_visibility, created_by)
    values ('d2000000-0000-0000-0000-000000000002', 'Test Round', 'closed', 'draft', false, auth.uid())$$,
  'Super Admin creates a private draft funding round'
);
select throws_ok(
  $$update public.funding_rounds set content_status = 'published', public_visibility = true, updated_by = auth.uid() where id = 'd2000000-0000-0000-0000-000000000002'$$,
  '42501', null, 'a Super Admin cannot publish funding without approval'
);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, approved_by, approved_at)
    values ('funding_round', 'd2000000-0000-0000-0000-000000000002', 'super_admin', 'approved', auth.uid(), now())$$,
  'Super Admin records funding approval'
);
select lives_ok(
  $$update public.funding_rounds set content_status = 'published', public_visibility = true, updated_by = auth.uid() where id = 'd2000000-0000-0000-0000-000000000002'$$,
  'Super Admin publishes the funding round'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_funding_rounds), 1::bigint, 'anon sees only the approved public funding round');
reset role;

-- Future-gated sections need evidence and remain Super Admin only ------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$update public.future_gated_sections set enabled = true, enabled_by = auth.uid() where section_key = 'analyst_coverage'$$,
  '23514', null, 'enabling a gated section without justification fails'
);
select lives_ok(
  $$update public.future_gated_sections set enabled = true, justification = 'Analyst coverage is now available and verified by the IR team.', milestone_evidence = 'Signed coverage report on file.', enabled_by = auth.uid() where section_key = 'analyst_coverage'$$,
  'Super Admin can enable a gated section with evidence'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$update public.future_gated_sections set enabled = false where section_key = 'analyst_coverage'$$,
  'Content Admin update is filtered by RLS'
);
select is((select enabled from public.future_gated_sections where section_key = 'analyst_coverage'), true, 'Content Admin cannot change a gated section');
reset role;

-- Data room requests cannot be marked approved without a complete grant ------------
select throws_ok(
  $$insert into public.data_room_access_requests (requester_name, requester_organization, requester_email, status)
    values ('Test Requester', 'Test Fund', 'requester@example.test', 'approved')$$,
  '23514', null, 'approved data-room request requires approver, tier and expiry'
);
select lives_ok(
  $$insert into public.data_room_access_requests (id, requester_name, requester_organization, requester_email, purpose)
    values ('d2000000-0000-0000-0000-000000000003', 'Test Requester', 'Test Fund', 'requester@example.test', 'Due diligence')$$,
  'a data-room request can be created as requested'
);
select is((select status::text from public.data_room_access_requests where id = 'd2000000-0000-0000-0000-000000000003'), 'requested', 'the request starts requested');

-- Report publication requires a clean scan and a source ---------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.report_presentations (id, title, slug, type, document_status, status, storage_path, scan_status)
    values ('d2000000-0000-0000-0000-000000000004', 'Safe Draft Report', 'safe-draft-report', 'annual_report', 'draft', 'draft', 'reports/safe.pdf', 'clean')$$,
  'Content Admin can create a scanned draft report'
);
select throws_ok(
  $$update public.report_presentations set document_status = 'published', status = 'published' where id = 'd2000000-0000-0000-0000-000000000004'$$,
  '42501', null, 'Content Admin cannot publish a report directly'
);
reset role;
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$insert into public.report_presentations (title, slug, type, document_status, status, scan_status)
    values ('Missing Source', 'missing-source', 'annual_report', 'published', 'published', 'clean')$$,
  '23514', null, 'a published report needs a storage path or external URL'
);

-- Data-room tier, NDA, expiry and revocation gates ---------------------------------
insert into public.data_room_documents (id, category, title, storage_path, confidentiality_tier, document_status, scan_status)
values ('d2000000-0000-0000-0000-000000000005', 'financial', 'Tier Two Financials', 'data-room/tier-two.pdf', 2, 'published', 'clean');
insert into public.data_room_access_requests (id, requester_name, requester_organization, requester_email, auth_user_id, status, approved_by, approved_at, approved_tier, expires_at, nda_required, nda_signed)
values ('d2000000-0000-0000-0000-000000000006', 'Approved Investor', 'Test Fund', 'approved@example.test', 'd1000000-0000-0000-0000-000000000004', 'approved', 'd1000000-0000-0000-0000-000000000001', now(), 3, now() + interval '30 days', true, false);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select is(public.dr_active_tier(), 0::smallint, 'an unsigned NDA yields no active tier');
select is((select count(*) from public.data_room_documents), 0::bigint, 'a pending-NDA user sees no data-room document');
reset role;
update public.data_room_access_requests set nda_signed = true, nda_signed_at = now() where id = 'd2000000-0000-0000-0000-000000000006';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select is(public.dr_active_tier(), 3::smallint, 'a signed NDA yields the approved tier');
select is((select count(*) from public.data_room_documents), 1::bigint, 'the approved tier can read the tier-two document');
reset role;
update public.data_room_access_requests set approved_tier = 1 where id = 'd2000000-0000-0000-0000-000000000006';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select is((select count(*) from public.data_room_documents), 0::bigint, 'a wrong-tier grant cannot read the document');
reset role;
update public.data_room_access_requests set approved_tier = 3, expires_at = now() - interval '1 day' where id = 'd2000000-0000-0000-0000-000000000006';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select is(public.dr_active_tier(), 0::smallint, 'an expired grant yields no active tier');
reset role;
update public.data_room_access_requests set expires_at = now() + interval '30 days', revoked_at = now() where id = 'd2000000-0000-0000-0000-000000000006';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select is(public.dr_active_tier(), 0::smallint, 'a revoked grant yields no active tier');
select is((select count(*) from public.data_room_access_requests), 1::bigint, 'the investor sees only their own request');
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.data_room_documents$$, '42501', null, 'anon cannot read data-room documents');
select throws_ok($$select * from public.data_room_access_log$$, '42501', null, 'anon cannot read the data-room log');
reset role;

select * from finish();
rollback;
