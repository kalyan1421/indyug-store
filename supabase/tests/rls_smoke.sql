-- Row-level security smoke test. Runs in a transaction and rolls back.
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/rls_smoke.sql   (after migration + seed)
begin;

-- Start from the seed prices whatever the admin has changed locally (rolled back at the end).
update public.variants set price_paise = 38000, mrp_paise = 42500, stock = null, active = true
where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');
update public.coupons set used = 0, max_uses = null, active = true, first_order_only = false where code in ('FIRST10', 'KARTHIKA');

create function pg_temp.as_user(p_role text, p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', p_role, true);
  perform set_config('request.jwt.claim.sub', coalesce(p_uid::text, ''), true);
end $$;

create function pg_temp.reset_user() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;

create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FAIL: %', label; end if;
  raise notice 'ok  %', label;
end $$;

create function pg_temp.expect_error(label text, stmt text) returns void language plpgsql as $$
begin
  begin
    execute stmt;
  exception when others then
    raise notice 'ok  % (%)', label, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % (statement succeeded)', label;
end $$;

-- users: the signup trigger creates customer profiles; promote three of them
insert into auth.users (id, phone) values
  ('00000000-0000-0000-0000-00000000000a', '+919000000001'),
  ('00000000-0000-0000-0000-00000000000b', '+919000000002'),
  ('00000000-0000-0000-0000-00000000000c', '+919000000003'),
  ('00000000-0000-0000-0000-00000000000d', '+919000000004'),
  ('00000000-0000-0000-0000-00000000000e', '+919000000005');
update public.profiles set role = 'owner' where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-00000000000b';
update public.profiles set role = 'delivery' where id = '00000000-0000-0000-0000-00000000000c';

-- an order for customer d, assigned to delivery c, ready to go out
insert into public.orders (customer_id, name, phone, address, pincode, subtotal_paise, total_paise, payment_method, status, assigned_to)
values ('00000000-0000-0000-0000-00000000000d', 'Test', '+919000000004', 'Flat 1', '500074', 38000, 38000, 'cod', 'packed',
        '00000000-0000-0000-0000-00000000000c');
insert into public.order_items (order_id, product_name, size, qty, unit_paise)
select id, 'Groundnut Oil', '1l', 1, 38000 from public.orders;

select pg_temp.expect('order number from sequence', (select number like 'IY-1%' from public.orders where phone = '+919000000004' limit 1));
select pg_temp.expect('status change logged on insert', (select count(*) = 1 from public.order_events where order_id in (select id from public.orders where phone = '+919000000004')));
select pg_temp.expect_error('total must add up',
  $$insert into public.orders (name, phone, address, pincode, subtotal_paise, total_paise, payment_method, status)
    values ('x', '+919000000009', 'a', '500074', 1000, 900, 'cod', 'placed')$$);

-- anon
select pg_temp.as_user('anon', null);
select pg_temp.expect('anon reads 10 products', (select count(*) = 10 from public.products));
select pg_temp.expect('anon reads variants', (select count(*) = 35 from public.variants));
select pg_temp.expect('anon cannot list coupons', (select count(*) = 0 from public.coupons));
select pg_temp.expect('anon cannot read orders', (select count(*) = 0 from public.orders));
select pg_temp.expect('anon reads settings', (select count(*) = 1 from public.settings));
-- reviews come in through the server only (20261104_launch_fixes); the server inserts as the service role
select pg_temp.expect_error('anon cannot post a review directly',
  $$insert into public.reviews (product_id, name, rating, body) select id, 'x', 5, 'y' from public.products limit 1$$);
select pg_temp.reset_user();
insert into public.reviews (product_id, name, rating, body) select id, 'RLS Tester', 5, 'Smells like groundnuts.' from public.products where slug = 'groundnut-oil';
select pg_temp.as_user('anon', null);
select pg_temp.expect('anon cannot see a pending review', (select count(*) = 0 from public.reviews where name = 'RLS Tester'));
select pg_temp.expect_error('anon cannot update prices', $$update public.variants set price_paise = 100 where true$$); -- no update grant since 20261102_hardening
select pg_temp.reset_user();
select pg_temp.expect('anon price update touched nothing', (select min(price_paise) > 100 from public.variants));

-- customer d sees only own order; customer e sees none
select pg_temp.as_user('authenticated', '00000000-0000-0000-0000-00000000000d');
select pg_temp.expect('customer sees own order', (select count(*) = 1 from public.orders));
select pg_temp.expect('customer sees own items', (select count(*) = 1 from public.order_items));
select pg_temp.expect_error('customer cannot promote self', $$update public.profiles set role = 'owner' where id = auth.uid()$$);
select pg_temp.as_user('authenticated', '00000000-0000-0000-0000-00000000000e');
select pg_temp.expect('other customer sees no orders', (select count(*) = 0 from public.orders));
select pg_temp.expect_error('customer cannot set delivery status',
  $$select public.delivery_set_status((select id from public.orders where phone = '+919000000004' limit 1), 'delivered')$$);

-- staff: stock yes, price no, reviews moderate
select pg_temp.as_user('authenticated', '00000000-0000-0000-0000-00000000000b');
update public.variants set stock = 12 where size = '1l';
select pg_temp.expect('staff sets stock', (select bool_and(stock = 12) from public.variants where size = '1l'));
select pg_temp.expect_error('staff cannot change price', $$update public.variants set price_paise = 100 where size = '1l'$$);
select pg_temp.expect('staff sees all orders', (select count(*) >= 1 from public.orders where phone = '+919000000004'));
select pg_temp.expect('staff sees pending review', (select count(*) = 1 from public.reviews where status = 'pending' and name = 'RLS Tester'));
update public.reviews set status = 'approved' where name = 'RLS Tester';
select pg_temp.expect_error('staff cannot create coupons', $$insert into public.coupons (code, kind, value) values ('X', 'flat', 100)$$);

-- delivery: sees assigned order, can mark out and delivered only
select pg_temp.as_user('authenticated', '00000000-0000-0000-0000-00000000000c');
select pg_temp.expect('delivery sees assigned order', (select count(*) = 1 from public.orders));
select pg_temp.expect('delivery cannot read payments', (select count(*) = 0 from public.payments));
select pg_temp.expect_error('delivery cannot cancel', $$select public.delivery_set_status((select id from public.orders where phone = '+919000000004' limit 1), 'cancelled')$$);
select public.delivery_set_status((select id from public.orders where phone = '+919000000004' limit 1), 'out_for_delivery');
select public.delivery_set_status((select id from public.orders where phone = '+919000000004' limit 1), 'delivered');
select pg_temp.expect('delivery marked delivered', (select status = 'delivered' from public.orders where phone = '+919000000004' limit 1));
select pg_temp.expect('events logged for each change', (select count(*) = 3 from public.order_events where order_id in (select id from public.orders where phone = '+919000000004')));

-- owner: prices and coupons
select pg_temp.as_user('authenticated', '00000000-0000-0000-0000-00000000000a');
update public.variants set price_paise = 39000, mrp_paise = 43000 where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');
select pg_temp.expect('owner changes price', (select price_paise = 39000 from public.variants v join public.products p on p.id = v.product_id where p.slug = 'groundnut-oil' and v.size = '1l'));
select pg_temp.expect('owner reads coupons', (select count(*) >= 3 from public.coupons));
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-00000000000e';
select pg_temp.expect('owner promotes user', (select role = 'staff' from public.profiles where id = '00000000-0000-0000-0000-00000000000e'));

-- anon now sees the approved review
select pg_temp.as_user('anon', null);
select pg_temp.expect('approved review is public', (select count(*) = 1 from public.reviews where name = 'RLS Tester'));

rollback;
