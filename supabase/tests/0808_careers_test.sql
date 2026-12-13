begin;
select no_plan();

select has_table('public', 'jobs', 'jobs table exists');
select has_table('public', 'applications', 'applications table exists');
select has_table('public', 'candidates', 'candidates table exists');
select has_table('public', 'candidate_consents', 'candidate consents table exists');
select has_table('public', 'assessment_pipelines', 'assessment pipelines table exists');
select has_type('public', 'application_status', 'application status enum exists');
select is((select count(*) from public.career_areas), 21::bigint, 'twenty-one career areas are seeded');
select is((select count(*) from public.career_areas where status <> 'published'), 0::bigint, 'seeded career areas are published');
select is((select count(*) from public.jobs), 0::bigint, 'no job is fabricated');
select is((select count(*) from public.candidates), 0::bigint, 'no candidate is fabricated');
select is((select count(*) from public.applications), 0::bigint, 'no application is fabricated');
update public.branches set status = 'published' where slug = 'innova-sci-institute-of-research-development';
select hasnt_column('public', 'v_public_jobs', 'compensation_confirmed_by', 'the public jobs view hides compensation approval');
select hasnt_column('public', 'v_public_jobs', 'created_by', 'the public jobs view hides authors');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_jobs), 0::bigint, 'anon sees no job');
select is((select count(*) from public.v_public_career_areas), 21::bigint, 'anon sees the published career areas');
select throws_ok(
  $$insert into public.candidates (full_name, email, email_hash) values ('Anon Candidate', 'anon@example.test', 'anon-hash')$$,
  '42501', null, 'anon cannot create a candidate'
);
reset role;

-- Role fixtures ------------------------------------------------------------------
insert into auth.users (id, email) values
  ('e1000000-0000-0000-0000-000000000001', 'careers-super-one@example.test'),
  ('e1000000-0000-0000-0000-000000000002', 'careers-super-two@example.test'),
  ('e1000000-0000-0000-0000-000000000003', 'careers-content@example.test'),
  ('e1000000-0000-0000-0000-000000000004', 'careers-system@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id in ('e1000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000002');
update public.profiles set role = 'content_admin' where id = 'e1000000-0000-0000-0000-000000000003';
update public.profiles set role = 'system_admin' where id = 'e1000000-0000-0000-0000-000000000004';

-- Content Admin builds a pipeline and a draft job ---------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.assessment_pipelines (id, name, status) values ('e2000000-0000-0000-0000-000000000001', 'Research Pipeline', 'draft')$$,
  'Content Admin creates an assessment pipeline'
);
select lives_ok(
  $$insert into public.assessment_stages (pipeline_id, position, label, stage_type)
    values ('e2000000-0000-0000-0000-000000000001', 1, 'Research discussion', 'research_discussion')$$,
  'Content Admin adds a pipeline stage'
);
select lives_ok(
  $$insert into public.jobs (id, slug, title, listing_kind, branch_id, career_area_id, employment_type, work_mode, experience_level, assessment_pipeline_id, status, created_by)
    values ('e2000000-0000-0000-0000-000000000002', 'research-scientist', 'Research Scientist', 'job',
      (select id from public.branches where slug = 'innova-sci-institute-of-research-development'),
      (select id from public.career_areas where slug = 'ai-machine-learning'), 'full_time', 'hybrid', 'mid',
      'e2000000-0000-0000-0000-000000000001', 'draft', auth.uid())$$,
  'Content Admin creates a draft job with a pipeline'
);
select throws_ok(
  $$update public.jobs set status = 'published' where id = 'e2000000-0000-0000-0000-000000000002'$$,
  '42501', null, 'Content Admin cannot publish a job'
);
select throws_ok(
  $$insert into public.jobs (slug, title, branch_id, career_area_id, employment_type, work_mode, experience_level, status)
    values ('no-pipeline-job', 'No Pipeline', (select id from public.branches where slug = 'innova-sci-institute-of-research-development'), (select id from public.career_areas where slug = 'ai-machine-learning'), 'full_time', 'on_site', 'entry', 'published')$$,
  '23514', null, 'a published job requires an assessment pipeline'
);
reset role;

-- Super Admin approval and publication -------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.publish_approvals (content_type, content_id, required_signoff_role, status, approved_by, approved_at)
    values ('job', 'e2000000-0000-0000-0000-000000000002', 'super_admin', 'approved', auth.uid(), now())$$,
  'Super Admin records job approval'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$update public.jobs set status = 'published', published_at = now(), updated_by = auth.uid() where id = 'e2000000-0000-0000-0000-000000000002'$$,
  'A different Super Admin publishes the job'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_jobs), 1::bigint, 'anon sees the published job');
select is((public.public_careers_counts()).open_positions, 1, 'public counts include the open job');
reset role;

-- Candidate and application privacy -------------------------------------------------
insert into public.candidates (id, full_name, email, email_hash, skills, research_interests, in_talent_pool, comms_opt_in, retention_until)
values ('e2000000-0000-0000-0000-000000000003', 'Dr Test Candidate', 'candidate@example.test', 'candidate-hash', array['python','machine learning'], 'scientific machine learning', true, true, current_date + 365);
insert into public.candidate_consents (candidate_id, purpose, notice_version)
values ('e2000000-0000-0000-0000-000000000003', 'application', 'careers-v1'),
       ('e2000000-0000-0000-0000-000000000003', 'talent_community', 'careers-v1');
insert into public.applications (id, candidate_id, job_id, cover_letter)
values ('e2000000-0000-0000-0000-000000000004', 'e2000000-0000-0000-0000-000000000003', 'e2000000-0000-0000-0000-000000000002', 'I build scientific machine-learning systems.');
insert into public.jobs (id, slug, title, listing_kind, branch_id, career_area_id, employment_type, work_mode, experience_level, assessment_pipeline_id, status)
values ('e2000000-0000-0000-0000-000000000005', 'other-scientist', 'Other Scientist', 'job',
  (select id from public.branches where slug = 'innova-sci-institute-of-research-development'),
  (select id from public.career_areas where slug = 'ai-machine-learning'), 'full_time', 'on_site', 'mid',
  'e2000000-0000-0000-0000-000000000001', 'draft');
insert into public.applications (id, candidate_id, job_id, cover_letter)
values ('e2000000-0000-0000-0000-000000000006', 'e2000000-0000-0000-0000-000000000003', 'e2000000-0000-0000-0000-000000000005', 'Application to a different job.');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is((select count(*) from public.candidates), 0::bigint, 'a non-reviewer cannot read candidates');
select is((select count(*) from public.applications), 0::bigint, 'a non-reviewer cannot read applications');
select throws_ok(
  $$select public.search_talent('{}'::text[], '{}'::uuid[], '', 50)$$,
  '42501', null, 'talent search requires a reviewer or Super Admin'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select is((select count(*) from public.candidates), 0::bigint, 'a System Admin cannot read candidates');
select is((select count(*) from public.applications), 0::bigint, 'a System Admin cannot read applications');
reset role;

-- Reviewer scope and controlled transition ------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.job_reviewers (job_id, profile_id, granted_by)
    values ('e2000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000003', auth.uid())$$,
  'Super Admin assigns a job reviewer'
);
select is((select count(*) from public.job_reviewers where job_id = 'e2000000-0000-0000-0000-000000000002'), 1::bigint, 'the reviewer row exists');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select is(auth.uid()::text, 'e1000000-0000-0000-0000-000000000003', 'the reviewer identity is set');
select is((select count(*) from public.candidates), 1::bigint, 'the assigned reviewer can read the candidate');
select is((select count(*) from public.applications), 1::bigint, 'the assigned reviewer can read the application');
select throws_ok(
  $$select public.advance_application('e2000000-0000-0000-0000-000000000006', 'under_review', 'Wrong job')$$,
  '42501', null, 'a reviewer cannot advance an application for another job'
);
select throws_ok(
  $$update public.applications set application_status = 'under_review' where id = 'e2000000-0000-0000-0000-000000000004'$$,
  '42501', null, 'direct application status updates are blocked'
);
select lives_ok(
  $$select public.advance_application('e2000000-0000-0000-0000-000000000004', 'under_review', 'Review started')$$,
  'a reviewer advances an application through the function'
);
select is((select application_status::text from public.applications where id = 'e2000000-0000-0000-0000-000000000004'), 'under_review', 'the application status changed');
select is((select count(*) from public.application_events where application_id = 'e2000000-0000-0000-0000-000000000004'), 1::bigint, 'the transition is logged');
select throws_ok(
  $$select public.advance_application('e2000000-0000-0000-0000-000000000004', 'submitted', 'Backwards')$$,
  '23514', null, 'an invalid transition is rejected'
);
select is((select count(*) from public.search_talent('{}'::text[], '{}'::uuid[], 'scientific', 50)), 1::bigint, 'the reviewer can search the consented talent pool');
select throws_ok(
  $$select public.erase_candidate('e2000000-0000-0000-0000-000000000003')$$,
  '42501', null, 'a reviewer cannot erase a candidate'
);
reset role;

-- Erasure and public people consent -------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"e1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$select public.erase_candidate('e2000000-0000-0000-0000-000000000003')$$,
  'Super Admin erases the candidate'
);
reset role;
select is((select anonymized_at is not null from public.candidates where id = 'e2000000-0000-0000-0000-000000000003'), true, 'the candidate is anonymized');
insert into public.team_profiles (name, people_group, status, consented_public, consent_recorded_at)
values ('Consented Person', 'scientists', 'published', true, now()),
       ('Unconsented Person', 'scientists', 'draft', false, null);
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.team_profiles), 1::bigint, 'anon sees only consented public people');
reset role;

select * from finish();
rollback;
