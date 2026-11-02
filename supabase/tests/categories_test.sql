-- Categories: who can read and write. Runs in a transaction and rolls back.
begin;

create function pg_temp.as_user(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
end $$;
create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', label; end if;
  raise notice 'ok  %', label;
end $$;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000f1', 'owner-test@example.com', now()),
  ('00000000-0000-0000-0000-0000000000f2', 'staff-test@example.com', now()),
  ('00000000-0000-0000-0000-0000000000f3', 'shopper-test@example.com', now());
update public.profiles set role = 'owner' where id = '00000000-0000-0000-0000-0000000000f1';
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-0000000000f2';
insert into public.categories (slug, name, active) values ('hidden-test', 'Hidden test', false);

set local role anon;
select pg_temp.expect('anon sees active categories only', (select count(*) = 3 from public.categories) and not exists (select 1 from public.categories where slug = 'hidden-test'));
select pg_temp.expect('anon sees product memberships', (select count(*) > 0 from public.product_categories));
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
do $$ begin
  insert into public.categories (slug, name) values ('shopper-test', 'Nope');
  raise exception 'FAIL: shopper inserted a category';
exception when insufficient_privilege or check_violation then raise notice 'ok  shopper cannot add a category';
  when others then if sqlerrm ~ 'row-level security' then raise notice 'ok  shopper cannot add a category'; else raise; end if;
end $$;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
update public.categories set name = 'Staff rename' where slug = 'cooking';
select pg_temp.expect('staff cannot rename (update hits no rows)', (select name = 'Cooking' from public.categories where slug = 'cooking'));

select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.expect('owner sees hidden categories', exists (select 1 from public.categories where slug = 'hidden-test'));
update public.categories set name = 'Cooking oils' where slug = 'cooking';
select pg_temp.expect('owner renames', (select name = 'Cooking oils' from public.categories where slug = 'cooking'));
insert into public.product_categories (product_id, category_id)
select p.id, c.id from public.products p, public.categories c where p.slug = 'castor-oil' and c.slug = 'hidden-test';
select pg_temp.expect('owner files a product under a category', exists (select 1 from public.product_categories pc join public.categories c on c.id = pc.category_id where c.slug = 'hidden-test'));

rollback;
