begin;
select no_plan();

-- Structure and seed -------------------------------------------------------------
select has_table('public', 'benchmark_domains', 'benchmark domains table exists');
select has_table('public', 'benchmark_categories', 'benchmark categories table exists');
select has_table('public', 'datasets', 'datasets table exists');
select has_table('public', 'metrics', 'metrics table exists');
select has_table('public', 'evaluation_protocols', 'protocols table exists');
select has_table('public', 'benchmarks', 'benchmarks table exists');
select has_table('public', 'benchmark_approvals', 'approval chain table exists');
select has_table('public', 'benchmark_results', 'results table exists');
select has_table('public', 'model_submissions', 'submissions table exists');
select has_type('public', 'benchmark_status', 'benchmark status enum exists');
select has_type('public', 'benchmark_approval_stage', 'approval stage enum exists');
select is((select count(*) from public.benchmark_domains), 3::bigint, 'three scientific domains are seeded');
select is((select count(*) from public.benchmark_categories), 51::bigint, '51 categories are seeded');
select is((select count(*) from public.metrics), 25::bigint, '25 metric definitions are seeded');
select is((select count(*) from public.methodology_sections), 12::bigint, '12 methodology sections are seeded');
select is((select count(*) from public.benchmarks), 0::bigint, 'no benchmark is fabricated');
select is((select count(*) from public.model_submissions), 0::bigint, 'no submission is fabricated');
select is((select count(*) from public.benchmark_results), 0::bigint, 'no score is fabricated');
select is((select count(*) from public.leaderboard_dimensions), 8::bigint, 'eight leaderboard dimensions are seeded');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.benchmarks), 0::bigint, 'anon sees no draft benchmark');
select is((select count(*) from public.v_public_benchmarks), 0::bigint, 'public benchmark view is empty');
select throws_ok(
  $$insert into public.benchmarks (domain_id, category_id, slug, name, benchmark_type, created_by)
    values ('b2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'anon-bench', 'Anon', 'public', 'b1000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'anon cannot create a benchmark'
);
reset role;

-- Role fixtures ------------------------------------------------------------------
insert into auth.users (id, email) values
  ('b1000000-0000-0000-0000-000000000001', 'bench-super@example.test'),
  ('b1000000-0000-0000-0000-000000000002', 'bench-content@example.test'),
  ('b1000000-0000-0000-0000-000000000003', 'bench-scientific@example.test'),
  ('b1000000-0000-0000-0000-000000000004', 'bench-technical@example.test')
on conflict (id) do nothing;
update public.profiles set role = 'super_admin' where id = 'b1000000-0000-0000-0000-000000000001';
update public.profiles set role = 'content_admin' where id = 'b1000000-0000-0000-0000-000000000002';
insert into public.benchmark_reviewer_scopes (user_id, scope, granted_by) values
  ('b1000000-0000-0000-0000-000000000003', 'scientific_reviewer', 'b1000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000003', 'technical_reviewer', 'b1000000-0000-0000-0000-000000000001'),
  ('b1000000-0000-0000-0000-000000000004', 'technical_reviewer', 'b1000000-0000-0000-0000-000000000001')
on conflict do nothing;

-- Super Admin taxonomy and governance records ------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_domains (id, slug, name, status, created_by)
    values ('b2000000-0000-0000-0000-000000000001', 'test-domain', 'Test Domain', 'published', auth.uid())$$,
  'Super Admin can create a published domain'
);
select lives_ok(
  $$insert into public.benchmark_categories (id, domain_id, slug, name, status, created_by)
    values ('b2000000-0000-0000-0000-000000000002', 'b2000000-0000-0000-0000-000000000001', 'test-category', 'Test Category', 'published', auth.uid())$$,
  'Super Admin can create a published category'
);
select lives_ok(
  $$insert into public.datasets (id, name, kind, version, provenance, licensing, access_level, leakage_check_status, decontamination_status, status, created_by)
    values ('b2000000-0000-0000-0000-000000000003', 'Test Dataset', 'held-out', '1.0', 'test', 'test-only', 'private', 'passed', 'passed', 'published', auth.uid())$$,
  'Super Admin can create a governance-complete dataset'
);
select lives_ok(
  $$insert into public.metrics (id, name, metric_type, version, status, created_by)
    values ('b2000000-0000-0000-0000-000000000004', 'Test Metric', 'accuracy', '1', 'published', auth.uid())$$,
  'Super Admin can create a published metric'
);
select lives_ok(
  $$insert into public.evaluation_protocols (id, name, steps, status, created_by)
    values ('b2000000-0000-0000-0000-000000000005', 'Test Protocol', '[]'::jsonb, 'published', auth.uid())$$,
  'Super Admin can create a published protocol'
);
reset role;

-- Content Admin draft only -------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmarks (id, domain_id, category_id, slug, name, benchmark_type, dataset_id, protocol_id, status, content_status, created_by)
    values ('b2000000-0000-0000-0000-000000000006', 'b2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'test-benchmark', 'Test Benchmark', 'public', 'b2000000-0000-0000-0000-000000000003', 'b2000000-0000-0000-0000-000000000005', 'draft', 'draft', auth.uid())$$,
  'Content Admin can create a draft benchmark'
);
select throws_ok(
  $$update public.benchmarks set status = 'published', content_status = 'published', published_at = now() where id = 'b2000000-0000-0000-0000-000000000006'$$,
  '42501', null, 'Content Admin cannot publish a benchmark'
);
reset role;

-- Super Admin completes the scientific, technical and final chain ----------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_metrics (benchmark_id, metric_id, is_primary)
    values ('b2000000-0000-0000-0000-000000000006', 'b2000000-0000-0000-0000-000000000004', true)$$,
  'Super Admin can attach a primary metric'
);
select lives_ok(
  $$insert into public.benchmark_dimensions (benchmark_id, dimension_id)
    select 'b2000000-0000-0000-0000-000000000006', id from public.leaderboard_dimensions where slug = 'biology'$$,
  'Super Admin can attach a non-overall dimension'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark', 'b2000000-0000-0000-0000-000000000006', 'scientific_reviewer', auth.uid(), 'Scientific review complete')$$,
  'Scientific reviewer signs first'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark', 'b2000000-0000-0000-0000-000000000006', 'technical_reviewer', auth.uid(), 'Technical review complete')$$,
  'Technical reviewer signs after science'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark', 'b2000000-0000-0000-0000-000000000006', 'super_admin', auth.uid(), 'Final approval')$$,
  'Super Admin signs the final stage'
);
select lives_ok(
  $$update public.benchmarks set status = 'published', content_status = 'published', published_at = now(), updated_by = auth.uid()
    where id = 'b2000000-0000-0000-0000-000000000006'$$,
  'Super Admin publishes after the full chain'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_benchmarks), 1::bigint, 'public view exposes the published benchmark');
select is((select count(*) from public.benchmarks), 1::bigint, 'anon sees the published benchmark through RLS');
reset role;

-- Result: draft by content, full chain, publication by Super Admin ----------------
insert into public.model_submissions (id, model_name, model_version, developer, model_type, api_endpoint, contact_email, consent_given, status_token_hash)
values ('b3000000-0000-0000-0000-000000000001', 'TestModel', '1.0', 'Test Lab', 'model', 'https://example.test/api', 'test@example.test', true, 'hash');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000002","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_results (id, benchmark_id, submission_id, metric_id, score, benchmark_version, dataset_version, evaluation_code_version, model_version, metric_version, evaluation_environment, evaluated_on, model_leakage_check, result_visibility, status, model_name, developer, model_type, created_by)
    values ('b4000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000006', 'b3000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000004', 0.91, '1.0', '1.0', 'eval-1', '1.0', '1', 'ISCF', current_date, 'passed', 'public', 'draft', 'TestModel', 'Test Lab', 'model', auth.uid())$$,
  'Content Admin can save a draft result'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark_result', 'b4000000-0000-0000-0000-000000000001', 'scientific_reviewer', auth.uid(), 'Result science reviewed')$$,
  'Scientific reviewer signs result'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark_result', 'b4000000-0000-0000-0000-000000000001', 'technical_reviewer', auth.uid(), 'Result technical reviewed')$$,
  'Technical reviewer signs result'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark_result', 'b4000000-0000-0000-0000-000000000001', 'super_admin', auth.uid(), 'Result final approval')$$,
  'Super Admin signs result'
);
select lives_ok(
  $$update public.benchmark_results set status = 'published', published_at = now(), updated_by = auth.uid()
    where id = 'b4000000-0000-0000-0000-000000000001'$$,
  'Super Admin publishes the approved result'
);
reset role;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_results), 1::bigint, 'public result view exposes the approved score');
select throws_ok(
  $$insert into public.model_submissions (model_name, model_version, developer, model_type, api_endpoint, contact_email, consent_given, status_token_hash)
    values ('Anon', '1', 'Anon', 'model', 'https://example.test', 'anon@example.test', true, 'x')$$,
  '42501', null, 'anon cannot create a submission'
);
reset role;


-- Publication gates: leakage, model leakage and approval separation --------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.datasets (id, name, kind, version, provenance, licensing, access_level, leakage_check_status, decontamination_status, status, created_by)
    values ('b2000000-0000-0000-0000-000000000007', 'Unsafe Dataset', 'held-out', '1.0', 'test', 'test-only', 'private', 'failed', 'passed', 'published', auth.uid())$$,
  'Super Admin can store a dataset with a failed leakage check as a draft fixture'
);
select lives_ok(
  $$insert into public.benchmarks (id, domain_id, category_id, slug, name, benchmark_type, dataset_id, protocol_id, status, content_status, created_by)
    values ('b2000000-0000-0000-0000-000000000008', 'b2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'unsafe-benchmark', 'Unsafe Benchmark', 'public', 'b2000000-0000-0000-0000-000000000007', 'b2000000-0000-0000-0000-000000000005', 'draft', 'published', auth.uid())$$,
  'Super Admin can create a draft benchmark fixture'
);
select lives_ok(
  $$insert into public.benchmark_metrics (benchmark_id, metric_id, is_primary)
    values ('b2000000-0000-0000-0000-000000000008', 'b2000000-0000-0000-0000-000000000004', true)$$,
  'Draft benchmark fixture has a primary metric'
);
select lives_ok(
  $$insert into public.benchmark_dimensions (benchmark_id, dimension_id)
    values ('b2000000-0000-0000-0000-000000000008', (select id from public.leaderboard_dimensions where slug = 'biology'))$$,
  'Draft benchmark fixture has a non-overall dimension'
);
select throws_ok(
  $$update public.benchmarks set status = 'published' where id = 'b2000000-0000-0000-0000-000000000008'$$,
  '23514', null, 'Publishing fails when dataset leakage checks have not passed'
);
select throws_ok(
  $$insert into public.benchmark_results (id, benchmark_id, submission_id, metric_id, score, benchmark_version, dataset_version, evaluation_code_version, model_version, metric_version, evaluation_environment, evaluated_on, model_leakage_check, result_visibility, status, model_name, developer, model_type, created_by)
    values ('b4000000-0000-0000-0000-000000000003', 'b2000000-0000-0000-0000-000000000006', 'b3000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000004', 0.8, '2.0', '1.0', 'eval-1', '1.0', '1', 'ISCF', current_date, 'failed', 'public', 'published', 'TestModel', 'Test Lab', 'model', auth.uid())$$,
  '23514', null, 'Publishing fails when the model leakage check has not passed'
);

-- A researcher cannot self-approve; one user cannot sign two stages ---------------
select lives_ok(
  $$insert into public.benchmarks (id, domain_id, category_id, slug, name, benchmark_type, dataset_id, protocol_id, status, content_status, created_by)
    values ('b2000000-0000-0000-0000-000000000009', 'b2000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000002', 'approval-benchmark', 'Approval Benchmark', 'public', 'b2000000-0000-0000-0000-000000000003', 'b2000000-0000-0000-0000-000000000005', 'draft', 'published', auth.uid())$$,
  'Super Admin can create an approval-chain fixture'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000003","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark', 'b2000000-0000-0000-0000-000000000009', 'scientific_reviewer', auth.uid(), 'Science reviewed')$$,
  'Scientific reviewer signs the approval fixture'
);
select throws_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark', 'b2000000-0000-0000-0000-000000000009', 'technical_reviewer', auth.uid(), 'Same reviewer')$$,
  '23514', null, 'One user cannot sign two approval stages'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000004","role":"authenticated"}', true);
select lives_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark', 'b2000000-0000-0000-0000-000000000009', 'technical_reviewer', auth.uid(), 'Technically reviewed')$$,
  'A different technical reviewer can sign the next stage'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.benchmark_approvals (content_type, content_id, stage, reviewer_id, comments)
    values ('benchmark', 'b2000000-0000-0000-0000-000000000009', 'super_admin', auth.uid(), 'Self approval')$$,
  '42501', null, 'The creating researcher cannot approve their own benchmark'
);
reset role;

-- Locked section order ------------------------------------------------------------
select is(
  (select array_agg(s.type order by s.position) from public.page_sections s join public.pages p on p.id = s.page_id where p.slug = 'benchmarks'),
  array['hero','categories','featured','explorer','leaderboard','comparison','methodology','submit','cta']::text[],
  'benchmark section order is locked'
);

-- Page composition and provenance ------------------------------------------------
select is(
  (select count(*) from public.page_sections s join public.pages p on p.id = s.page_id
   where p.slug = 'benchmarks' and s.status = 'published' and s.archived_at is null),
  9::bigint,
  'all nine benchmark sections are published in locked order'
);
select is(
  (select count(*) from public.v_public_benchmarks where dataset_provenance is not null),
  1::bigint,
  'the public benchmark view exposes dataset provenance'
);
select has_column('public', 'v_public_benchmarks', 'protocol_steps', 'the public view exposes protocol steps');
select has_column('public', 'v_public_benchmarks', 'engine_platform_slug', 'the public view exposes engine platform links');
select is(
  (select count(*) from public.v_public_leaderboard where dimension_id is null),
  0::bigint,
  'no leaderboard row exists without a dimension'
);

-- Internal results require an explicit confidential scope -------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select throws_ok(
  $$insert into public.benchmark_results (id, benchmark_id, submission_id, metric_id, score, benchmark_version, dataset_version, evaluation_code_version, model_version, metric_version, evaluation_environment, evaluated_on, model_leakage_check, result_visibility, status, model_name, developer, model_type, created_by)
    values ('b4000000-0000-0000-0000-000000000002', 'b2000000-0000-0000-0000-000000000006', 'b3000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000004', 0.5, '1.0', '1.0', 'eval-1', '1.0', '1', 'ISCF', current_date, 'passed', 'internal', 'draft', 'TestModel', 'Test Lab', 'model', auth.uid())$$,
  '42501', null, 'even a Super Admin needs confidential scope for an internal result'
);
select lives_ok(
  $$insert into public.benchmark_reviewer_scopes (user_id, scope, granted_by)
    values ('b1000000-0000-0000-0000-000000000001', 'confidential_access', auth.uid())$$,
  'Super Admin can grant the confidential access scope'
);
select lives_ok(
  $$insert into public.benchmark_results (id, benchmark_id, submission_id, metric_id, score, benchmark_version, dataset_version, evaluation_code_version, model_version, metric_version, evaluation_environment, evaluated_on, model_leakage_check, result_visibility, status, model_name, developer, model_type, created_by)
    values ('b4000000-0000-0000-0000-000000000002', 'b2000000-0000-0000-0000-000000000006', 'b3000000-0000-0000-0000-000000000001', 'b2000000-0000-0000-0000-000000000004', 0.5, '1.1', '1.0', 'eval-1', '1.0', '1', 'ISCF', current_date, 'passed', 'internal', 'draft', 'TestModel', 'Test Lab', 'model', auth.uid())$$,
  'a scoped Super Admin can save an internal result'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_results), 1::bigint, 'internal results never appear in the public view');
select is((select count(*) from public.benchmark_results), 1::bigint, 'anon reads only the published public result');
select throws_ok('select * from public.model_submissions', '42501', null, 'anon cannot read model submissions');
select throws_ok('select * from public.evaluation_jobs', '42501', null, 'anon cannot read evaluation jobs');
reset role;

-- Demo rows are excluded from every public surface.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$update public.benchmarks set is_demo = true where id = 'b2000000-0000-0000-0000-000000000006'$$,
  'Super Admin can mark the fixture as demo'
);
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.v_public_benchmarks), 0::bigint, 'demo benchmarks are excluded from the public view');
select is((select count(*) from public.v_public_results), 0::bigint, 'demo results are excluded from the public view');
select is((select count(*) from public.benchmark_results), 0::bigint, 'demo results are excluded by RLS');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b1000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
select lives_ok(
  $$update public.benchmarks set is_demo = false where id = 'b2000000-0000-0000-0000-000000000006'$$,
  'Super Admin can restore the non-demo fixture'
);
reset role;

-- Storage policy never grants private-document reads ------------------------------
select is(
  (select count(*) from pg_policies
   where schemaname = 'storage' and tablename = 'objects' and policyname = 'private_documents_read'
     and qual like '%private-documents%'),
  0::bigint,
  'authenticated storage reads exclude the private-documents bucket'
);

select * from finish();
rollback;
