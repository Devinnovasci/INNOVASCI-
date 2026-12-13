begin;
select no_plan();

select has_table('public', 'contact_categories', 'contact categories table exists');
select has_table('public', 'contact_routes', 'contact routes table exists');
select has_table('public', 'contact_inquiries', 'contact inquiries table exists');
select has_table('public', 'contact_form_fields', 'contact form fields table exists');
select has_type('public', 'inquiry_status', 'inquiry status enum exists');
select is((select count(*) from public.contact_categories), 12::bigint, 'twelve contact categories are seeded');
select is((select count(*) from public.contact_form_fields), 34::bigint, 'thirty-four category fields are seeded');
select is((select count(*) from public.contact_routes where status = 'published'), 12::bigint, 'twelve contact routes are published');
select is((select count(*) from public.contact_inquiries), 0::bigint, 'no inquiry is fabricated');
select hasnt_column('public', 'v_contact_categories', 'route_id', 'the public category view hides routing');
select hasnt_column('public', 'v_contact_categories', 'required_function_key', 'the public category view hides restricted functions');
select hasnt_column('public', 'v_contact_route_labels', 'destination_email', 'the public route view hides destination emails');
select is((select count(*) from public.contact_categories where required_function_key is not null), 1::bigint, 'only the pharmaceutical category is restricted');

select is((select public.resolve_route((select id from public.contact_categories where slug = 'general'))), (select id from public.contact_routes where route_key = 'general'), 'general inquiries route to General');
select is((select public.resolve_route((select id from public.contact_categories where slug = 'technology-platform'), (select id from public.platforms where slug = 'modelgateway'))), (select id from public.contact_routes where route_key = 'model_gateway'), 'ModelGateway inquiries override to ModelGateway');
select is((select public.resolve_route((select id from public.contact_categories where slug = 'advanced-materials'), null, (select id from public.branches where slug = 'innova-sci-ai-scientific-technologies'))), (select id from public.contact_routes where route_key = 'iaist'), 'advanced-materials inquiries override to IA&ST');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_contact_categories), 12::bigint, 'anon sees the published active categories');
select is((select count(*) from public.v_contact_route_labels), 12::bigint, 'anon sees public route labels');
select throws_ok($$select * from public.contact_routes$$, '42501', null, 'anon cannot read contact routes');
reset role;

-- Role fixtures ------------------------------------------------------------------
insert into auth.users (id, email) values
  ('f1000000-0000-0000-0000-000000000001', 'contact-super@example.test'),
  ('f1000000-0000-0000-0000-000000000002', 'contact-content@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id = 'f1000000-0000-0000-0000-000000000001';
update public.profiles set role = 'content_admin' where id = 'f1000000-0000-0000-0000-000000000002';

-- Only a Super Admin can change routing or form configuration ---------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.contact_categories (slug, name, status) values ('content-made', 'Content Made', 'draft')$$,
  '42501', null, 'Content Admin cannot create a contact category'
);
select lives_ok(
  $$update public.contact_categories set description = 'Changed by content admin' where slug = 'general'$$,
  'Content Admin category update is filtered by RLS'
);
reset role;
select is((select description from public.contact_categories where slug = 'general'), 'General questions and routing.', 'the category description is unchanged');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.contact_categories (slug, name, form_variant, status) values ('super-made', 'Super Made', 'general', 'draft')$$,
  'Super Admin can create a contact category'
);
select lives_ok(
  $$insert into public.contact_routes (route_key, label, label_public, status) values ('draft_route', 'Draft Route', true, 'draft')$$,
  'Super Admin can create a draft route'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_contact_route_labels), 12::bigint, 'draft routes are absent from the public labels');
reset role;

-- Inquiries and restricted category access ----------------------------------------
insert into public.contact_inquiries (id, category_id, route_id, name, email, subject, message, consent_notice_version, priority)
values ('f2000000-0000-0000-0000-000000000001', (select id from public.contact_categories where slug = 'general'), (select id from public.contact_routes where route_key = 'general'), 'General Person', 'general@example.test', 'General question', 'A general question.', 'contact-v1', 'normal'),
       ('f2000000-0000-0000-0000-000000000002', (select id from public.contact_categories where slug = 'pharmaceutical'), (select id from public.contact_routes where route_key = 'pharmaceuticals'), 'Safety Reporter', 'safety@example.test', 'Safety report', 'A safety report.', 'contact-v1', 'high');
insert into public.contact_attachments (inquiry_id, storage_path, mime, size_bytes, scan_status)
values ('f2000000-0000-0000-0000-000000000001', 'contact/general/one.pdf', 'application/pdf', 100, 'clean'),
       ('f2000000-0000-0000-0000-000000000002', 'contact/pharma/two.pdf', 'application/pdf', 100, 'clean');
insert into public.contact_inquiry_events (inquiry_id, kind, body)
values ('f2000000-0000-0000-0000-000000000001', 'note', 'General note'),
       ('f2000000-0000-0000-0000-000000000002', 'note', 'Restricted note');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$select public.set_inquiry_status('f2000000-0000-0000-0000-000000000002', 'in_progress', 'No grant')$$,
  '42501', null, 'even a Super Admin needs the function grant to change a restricted inquiry'
);
select is((select count(*) from public.contact_attachments), 1::bigint, 'a Super Admin without the grant sees only unrestricted attachments');
select is((select count(*) from public.contact_inquiry_events where body in ('General note','Restricted note')), 1::bigint, 'a Super Admin without the grant sees only unrestricted notes');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.contact_inquiries), 1::bigint, 'a Content Admin sees the unrestricted inquiry only');
select is((select count(*) from public.contact_attachments), 1::bigint, 'a Content Admin sees only unrestricted attachments');
select is((select count(*) from public.contact_inquiry_events where body in ('General note','Restricted note')), 1::bigint, 'a Content Admin sees only unrestricted notes');
select throws_ok(
  $$update public.contact_inquiries set status = 'in_progress' where id = 'f2000000-0000-0000-0000-000000000001'$$,
  '42501', null, 'direct inquiry status updates are blocked'
);
select lives_ok(
  $$select public.set_inquiry_status('f2000000-0000-0000-0000-000000000001', 'in_progress', 'Working on it')$$,
  'a Content Admin updates status through the ConMS function'
);
select is((select status::text from public.contact_inquiries where id = 'f2000000-0000-0000-0000-000000000001'), 'in_progress', 'the inquiry status changed');
select is((select count(*) from public.contact_inquiry_events where inquiry_id = 'f2000000-0000-0000-0000-000000000001' and kind = 'status_change'), 1::bigint, 'the status change is logged');
select throws_ok(
  $$select public.assign_inquiry('f2000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000002')$$,
  '42501', null, 'assignment to a restricted category needs the function grant'
);
select lives_ok(
  $$select public.assign_inquiry('f2000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000002')$$,
  'the unrestricted inquiry can be assigned'
);
reset role;

-- Super Admin grants the restricted function --------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.function_grants (profile_id, function_key, granted_by)
    values ('f1000000-0000-0000-0000-000000000002', 'drug_safety', auth.uid())$$,
  'Super Admin grants drug-safety access'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select is((select count(*) from public.contact_inquiries), 2::bigint, 'the granted Content Admin sees the restricted inquiry');
select is((select count(*) from public.contact_attachments), 2::bigint, 'the grant also unlocks restricted attachments');
select is((select count(*) from public.contact_inquiry_events where body in ('General note','Restricted note')), 2::bigint, 'the grant also unlocks restricted notes');
select lives_ok(
  $$select public.assign_inquiry('f2000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000002')$$,
  'the granted Content Admin assigns the restricted inquiry'
);
select lives_ok(
  $$insert into public.contact_inquiry_events (inquiry_id, kind, body) values ('f2000000-0000-0000-0000-000000000001', 'response', 'Reply sent')$$,
  'a response event is recorded'
);
reset role;
select is((select first_responded_at is not null from public.contact_inquiries where id = 'f2000000-0000-0000-0000-000000000001'), true, 'the first response timestamp is set');
select is((select retention_until is not null from public.contact_inquiries where id = 'f2000000-0000-0000-0000-000000000001'), false, 'retention starts only when resolved or closed');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$select public.set_inquiry_status('f2000000-0000-0000-0000-000000000001', 'resolved', 'Resolved')$$,
  'the inquiry is resolved'
);
reset role;
select is((select retention_until from public.contact_inquiries where id = 'f2000000-0000-0000-0000-000000000001'), current_date + 730, 'resolving an inquiry sets two-year retention');
select lives_ok(
  $$select public.set_inquiry_status('f2000000-0000-0000-0000-000000000001', 'spam', 'Spam')$$,
  'an inquiry can be marked spam'
);
select is((select message from public.contact_inquiries where id = 'f2000000-0000-0000-0000-000000000001'), '[redacted]', 'spam redacts the inquiry body');
select is((select count(*) from public.contact_attachments where inquiry_id = 'f2000000-0000-0000-0000-000000000001'), 0::bigint, 'spam removes attachments');
select is((select count(*) from public.contact_inquiry_events where inquiry_id = 'f2000000-0000-0000-0000-000000000001' and body = 'General note'), 0::bigint, 'spam removes prior notes');

-- Public content ------------------------------------------------------------------
insert into public.office_locations (name, status) values ('Published Office', 'published'), ('Draft Office', 'draft');
insert into public.contact_faqs (question, answer, status) values ('Published question?', 'Published answer.', 'published'), ('Draft question?', 'Draft answer.', 'draft');
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.office_locations), 1::bigint, 'anon sees only published offices');
select is((select count(*) from public.contact_faqs), 1::bigint, 'anon sees only published FAQs');
select is((select count(*) from public.contact_form_fields where category_id = (select id from public.v_contact_categories where slug = 'general')), 9::bigint, 'anon sees enabled fields for a published category');
reset role;

select * from finish();
rollback;
