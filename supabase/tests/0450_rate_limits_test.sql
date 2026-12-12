begin;
select no_plan();

select ok(
  public.consume_rate_limit('pgtap-bucket', 2, 3600),
  'first request inside the window is allowed'
);
select ok(
  public.consume_rate_limit('pgtap-bucket', 2, 3600),
  'second request inside the window is allowed'
);
select is(
  public.consume_rate_limit('pgtap-bucket', 2, 3600),
  false,
  'third request over the limit is denied'
);

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok(
  $$select public.consume_rate_limit('anon-bucket', 1, 3600)$$,
  '42501',
  null,
  'anon cannot execute the service-role rate limiter'
);
select throws_ok(
  $$select public.increment_platform_view('lifesynthara')$$,
  '42501',
  null,
  'anon cannot increment platform views directly'
);
reset role;

select * from finish();
rollback;
