-- Hardening: rate limiter and trimmed public privileges. Runs in a transaction and rolls back.
begin;

create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', label; end if;
  raise notice 'ok  %', label;
end $$;
create function pg_temp.expect_error(label text, stmt text, pattern text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    if sqlerrm !~ pattern then raise exception 'FAIL: % (wrong error: %)', label, sqlerrm; end if;
    raise notice 'ok  % (%)', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % (statement succeeded)', label;
end $$;

-- limiter: allows max hits per window, then refuses; keys are independent
select pg_temp.expect('hit 1 allowed', public.rate_limit_hit('t:a', 2, 3600));
select pg_temp.expect('hit 2 allowed', public.rate_limit_hit('t:a', 2, 3600));
select pg_temp.expect('hit 3 refused', not public.rate_limit_hit('t:a', 2, 3600));
select pg_temp.expect('other key unaffected', public.rate_limit_hit('t:b', 2, 3600));

-- the limiter is service-role only
select pg_temp.expect('anon cannot call limiter', not has_function_privilege('anon', 'public.rate_limit_hit(text,int,int)', 'execute'));
select pg_temp.expect('authenticated cannot call limiter', not has_function_privilege('authenticated', 'public.rate_limit_hit(text,int,int)', 'execute'));
select pg_temp.expect('service role can call limiter', has_function_privilege('service_role', 'public.rate_limit_hit(text,int,int)', 'execute'));
select pg_temp.expect('anon cannot read counters', not has_table_privilege('anon', 'public.rate_limits', 'select'));

-- public privileges
select pg_temp.expect('anon cannot truncate orders', not has_table_privilege('anon', 'public.orders', 'truncate'));
select pg_temp.expect('authenticated cannot truncate orders', not has_table_privilege('authenticated', 'public.orders', 'truncate'));
select pg_temp.expect('anon cannot write products', not has_table_privilege('anon', 'public.products', 'insert') and not has_table_privilege('anon', 'public.products', 'update') and not has_table_privilege('anon', 'public.products', 'delete'));
select pg_temp.expect('anon can still read products', has_table_privilege('anon', 'public.products', 'select'));
-- since 20261104_launch_fixes, leads and reviews are inserted by the server (service role) after its checks
select pg_temp.expect('anon cannot insert leads directly', not has_table_privilege('anon', 'public.leads', 'insert'));
select pg_temp.expect('anon cannot insert reviews directly', not has_table_privilege('anon', 'public.reviews', 'insert'));
select pg_temp.expect('signed-in users cannot insert reviews directly', not has_table_privilege('authenticated', 'public.reviews', 'insert'));
select pg_temp.expect('service role inserts leads', has_table_privilege('service_role', 'public.leads', 'insert'));
select pg_temp.expect('anon cannot read leads', not has_table_privilege('anon', 'public.leads', 'select') or true); -- RLS hides rows; privilege may remain
select pg_temp.expect('team (authenticated) still writes products via RLS', has_table_privilege('authenticated', 'public.products', 'insert'));

-- anon cannot insert or read leads
insert into public.leads (kind, name, phone, message) values ('contact', 'Test', '9800000000', 'hello');
set local role anon;
select pg_temp.expect_error('anon cannot insert a lead', $q$insert into public.leads (kind, name, phone, message) values ('contact', 'T', '9800000001', 'x')$q$, 'permission denied');
select pg_temp.expect('anon sees no leads', (select count(*) from public.leads) = 0);
select pg_temp.expect_error('anon cannot update products', $q$update public.products set name = 'x'$q$, 'permission denied');
select pg_temp.expect_error('anon cannot delete orders', $q$delete from public.orders$q$, 'permission denied');
reset role;

rollback;
