begin;
select no_plan();

-- Types and helpers -----------------------------------------------------------
select has_type('public', 'app_role', 'app_role enum exists');
select has_type('public', 'content_status', 'content_status enum exists');
select has_function('public', 'is_super_admin', 'is_super_admin() exists');
select has_function('public', 'is_admin', 'is_admin() exists');
select has_function('public', 'has_role', 'has_role(text) exists');
select has_function('public', 'current_app_role', 'current_app_role() exists');
select has_function('public', 'custom_access_token_hook', 'Auth access-token hook exists');

-- RLS is enabled on every public table --------------------------------------
select is(
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity),
  0::bigint,
  'every public table has RLS enabled'
);
select is(
  (select count(*) from pg_tables t
   where t.schemaname = 'public'
     and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = t.tablename)),
  0::bigint,
  'every public table has at least one policy'
);

-- Test principals ------------------------------------------------------------
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'super@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'system@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'content@example.test');

update public.profiles set role = 'super_admin' where id = '11111111-1111-1111-1111-111111111111';
update public.profiles set role = 'system_admin' where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set role = 'content_admin' where id = '33333333-3333-3333-3333-333333333333';

-- Anonymous ------------------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select ok(public.current_app_role() is null, 'anon has no app role');
select throws_ok('select * from public.profiles', '42501', null, 'anon cannot read profiles');
select throws_ok('select * from public.audit_log', '42501', null, 'anon cannot read the audit log');
select throws_ok('select * from public.form_submissions', '42501', null, 'anon cannot read submissions');
select is((select count(*) from public.pages where slug = 'platforms'), 1::bigint, 'anon reads the published page shell');
reset role;

-- Content admin cannot promote itself ---------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}',
  true
);
select is(public.current_app_role(), 'content_admin'::public.app_role, 'profile role resolves without a JWT claim');
select throws_ok(
  $$update public.profiles set role = 'super_admin'
    where id = '33333333-3333-3333-3333-333333333333'$$,
  '42501',
  null,
  'content admin cannot change its own role'
);
select lives_ok(
  $$update public.profiles set full_name = 'Content Editor'
    where id = '33333333-3333-3333-3333-333333333333'$$,
  'content admin can edit its own display name'
);
select is((select count(*) from public.audit_log), 0::bigint, 'content admin cannot read the audit log');
reset role;

-- System admin can read, not edit content -----------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);
select is(public.is_admin(), true, 'system admin counts as admin for reads');
select lives_ok('select * from public.audit_log limit 1', 'system admin reads the audit log');
reset role;

-- Super admin can assign roles ----------------------------------------------
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
select is(public.is_super_admin(), true, 'super admin resolves from profiles');
select lives_ok(
  $$update public.profiles set full_name = 'Super Admin'
    where id = '33333333-3333-3333-3333-333333333333'$$,
  'super admin can edit any profile'
);
select ok(
  (select count(*) from public.audit_log where table_name = 'profiles') > 0,
  'audit trigger is installed on profiles'
);
reset role;

-- The audit log is append-only ----------------------------------------------
select throws_ok(
  $$update public.audit_log set action = 'tampered'$$,
  'P0001',
  'audit_log is append-only',
  'audit rows cannot be updated'
);
select throws_ok(
  $$delete from public.audit_log$$,
  'P0001',
  'audit_log is append-only',
  'audit rows cannot be deleted'
);

select * from finish();
rollback;
