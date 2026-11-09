-- Offer-email consent: off by default, customers change only their own, one-click unsubscribe by token,
-- and the recipient list is service-role only.
begin;
set local role postgres;
insert into auth.users (id, email, aud, role) values
  ('11111111-1111-1111-1111-111111111111', 'opt@example.com', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'no@example.com', 'authenticated', 'authenticated');
insert into public.profiles (id) values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222') on conflict do nothing;

do $$ begin
  if (select marketing_opt_in from public.profiles where id = '11111111-1111-1111-1111-111111111111') then raise exception 'opt-in must default to off'; end if;
end $$;

-- customer 1 opts in
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
select public.set_marketing_opt_in(true);
do $$ begin
  begin
    perform public.marketing_recipients();
    raise exception 'customers must not read the recipient list';
  exception when insufficient_privilege then null;
  end;
end $$;

set local role service_role;
do $$ begin
  if (select count(*) from public.marketing_recipients()) <> 1 then raise exception 'expected 1 recipient'; end if;
  if (select email from public.marketing_recipients()) <> 'opt@example.com' then raise exception 'wrong recipient'; end if;
end $$;

-- anyone with the token can unsubscribe
select set_config('test.token', (select unsub_token::text from public.profiles where id = '11111111-1111-1111-1111-111111111111'), true);
set local role anon;
do $$ begin
  if not public.unsubscribe_marketing(current_setting('test.token')::uuid) then raise exception 'token did not match'; end if;
end $$;
set local role service_role;
do $$ begin
  if (select count(*) from public.marketing_recipients()) <> 0 then raise exception 'unsubscribe did not work'; end if;
end $$;
set local role anon;
do $$ begin
  if public.unsubscribe_marketing(gen_random_uuid()) then raise exception 'unknown token must not match'; end if;
end $$;

-- broadcasts log: customers can't read or write it
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
do $$ begin
  if (select count(*) from public.email_broadcasts) <> 0 then raise exception 'customers must not see broadcasts'; end if;
  begin
    insert into public.email_broadcasts (subject, body) values ('x', 'y');
    raise exception 'customers must not write broadcasts';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
\echo 'marketing_email_test: ok'
