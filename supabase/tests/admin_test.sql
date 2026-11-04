-- Admin functions: status workflow, restocking, assignment, roles. Runs in a transaction and rolls back.
begin;

-- Start from the seed prices whatever the admin has changed locally (rolled back at the end).
update public.variants set price_paise = 38000, mrp_paise = 42500, stock = null, active = true
where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');
update public.coupons set used = 0, max_uses = null, active = true, first_order_only = false where code in ('FIRST10', 'KARTHIKA');

create function pg_temp.as_user(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
end $$;
create function pg_temp.reset_user() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;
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
create function pg_temp.stock() returns int language sql as $$
  select v.stock from public.variants v join public.products p on p.id = v.product_id where p.slug = 'groundnut-oil' and v.size = '1l'
$$;

insert into auth.users (id, phone, email) values
  ('00000000-0000-0000-0000-0000000000f1', '919000000001', 'owner@example.com'),
  ('00000000-0000-0000-0000-0000000000f2', '919000000002', null),
  ('00000000-0000-0000-0000-0000000000f3', '919000000003', null),
  ('00000000-0000-0000-0000-0000000000f4', '919000000004', 'cust@example.com');
select pg_temp.expect('new user phone stored with +', (select phone = '+919000000002' from public.profiles where id = '00000000-0000-0000-0000-0000000000f2'));
update public.profiles set role = 'owner' where id = '00000000-0000-0000-0000-0000000000f1';
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-0000000000f2';
update public.variants set stock = 10 where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');

create temp table o as select * from public.create_order(jsonb_build_object(
  'name', 'Guest', 'phone', '+919000000009', 'address', 'Flat 2, Road 4', 'pincode', '500074',
  'subtotal_paise', 114000, 'bundle_discount_paise', 0, 'coupon_code', 'KARTHIKA', 'coupon_discount_paise', 7500, 'delivery_fee_paise', 0,
  'total_paise', 106500, 'payment_method', 'cod',
  'items', jsonb_build_array(jsonb_build_object('slug', 'groundnut-oil', 'size', '1l', 'qty', 3, 'unit_paise', 38000))));
grant select on o to authenticated;
select pg_temp.expect('placing took 3 from stock', pg_temp.stock() = 7);

-- customer cannot run admin functions
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f4');
select pg_temp.expect_error('customer cannot change status', $$select public.admin_set_status((select id from o), 'confirmed')$$, 'not allowed');
select pg_temp.expect_error('customer cannot set roles', $$select public.admin_set_role('919000000003', 'staff')$$, 'only an owner');
select pg_temp.expect('customer sees no team', (select count(*) = 0 from public.admin_team()));

-- staff walks the order through
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.expect_error('cannot skip to delivered', $$select public.admin_set_status((select id from o), 'delivered')$$, 'cannot move order');
select public.admin_set_status((select id from o), 'confirmed', 'Called the customer');
select pg_temp.expect('note recorded with who did it',
  (select count(*) = 1 from public.order_events where note = 'Called the customer' and by = '00000000-0000-0000-0000-0000000000f2'));
update public.orders set total_paise = 1 where id = (select id from o); -- no update policy: changes nothing
select pg_temp.reset_user();
select pg_temp.expect('total untouched', (select total_paise = 106500 from public.orders where id = (select id from o)));

-- owner makes f3 a delivery person; staff assigns them
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.expect('owner finds user by mobile and sets role',
  (select role = 'delivery' from public.admin_set_role('+91 90000 00003', 'delivery')));
select pg_temp.expect('owner finds user by email', (select id = '00000000-0000-0000-0000-0000000000f4' from public.admin_set_role('CUST@example.com', 'customer')));
select pg_temp.expect_error('unknown user explained', $$select public.admin_set_role('9999999999', 'staff')$$, 'sign in once');
select pg_temp.expect_error('owner cannot demote self', $$select public.admin_set_role('owner@example.com', 'staff')$$, 'own owner role');
select pg_temp.expect('team list has the three test people', (select count(*) = 3 from public.admin_team() where id::text like '00000000-0000-0000-0000-0000000000f%'));

select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.expect_error('cannot assign a customer', $$select public.admin_assign_order((select id from o), '00000000-0000-0000-0000-0000000000f4')$$, 'not on the delivery team');
select public.admin_assign_order((select id from o), '00000000-0000-0000-0000-0000000000f3');
select public.admin_set_status((select id from o), 'packed');

-- delivery person sees and completes it
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f3');
select pg_temp.expect('delivery sees the assigned order', (select count(*) = 1 from public.orders));
select public.delivery_set_status((select id from o), 'out_for_delivery');
select public.delivery_set_status((select id from o), 'delivered');
select pg_temp.expect_error('delivery cannot use admin status changes', $$select public.admin_set_status((select id from o), 'returned')$$, 'not allowed');

-- return puts stock back; cancel puts stock and coupon back
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.admin_set_status((select id from o), 'returned', 'Bottle leaked');
select pg_temp.expect('return restocks', pg_temp.stock() = 10);

select pg_temp.reset_user();
create temp table o2 as select * from public.create_order(jsonb_build_object(
  'name', 'Guest', 'phone', '+919000000009', 'address', 'Flat 2, Road 4', 'pincode', '500074',
  'subtotal_paise', 38000, 'bundle_discount_paise', 0, 'coupon_code', 'KARTHIKA', 'coupon_discount_paise', 7500, 'delivery_fee_paise', 0,
  'total_paise', 30500, 'payment_method', 'cod',
  'items', jsonb_build_array(jsonb_build_object('slug', 'groundnut-oil', 'size', '1l', 'qty', 1, 'unit_paise', 38000))));
grant select on o2 to authenticated;
select pg_temp.expect('coupon used twice so far', (select used = 2 from public.coupons where code = 'KARTHIKA'));
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select public.admin_set_status((select id from o2), 'cancelled', 'Customer changed mind');
select pg_temp.expect('cancel restocks', pg_temp.stock() = 10);
select pg_temp.expect('staff cannot read coupons', (select count(*) = 0 from public.coupons));
select pg_temp.reset_user();
select pg_temp.expect('cancel frees the coupon use', (select used = 1 from public.coupons where code = 'KARTHIKA'));
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.expect_error('cancelled is final', $$select public.admin_set_status((select id from o2), 'placed')$$, 'cannot move order');

rollback;
