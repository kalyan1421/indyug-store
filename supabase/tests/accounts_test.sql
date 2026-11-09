-- Accounts: addresses RLS and guest-order claiming. Runs in a transaction and rolls back.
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

-- A: verified phone. B: Google only (no phone). C: phone not yet confirmed.
insert into auth.users (id, phone, phone_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', '919800000071', now()),
  ('00000000-0000-0000-0000-0000000000b1', null, null),
  ('00000000-0000-0000-0000-0000000000c1', '919111111111', null);

-- guest orders: two on A's number, one on C's
select public.create_order(jsonb_build_object(
  'name', 'Guest', 'phone', ph, 'address', 'Flat 2, Road 4', 'pincode', '500074',
  'subtotal_paise', 38000, 'bundle_discount_paise', 0, 'coupon_discount_paise', 0, 'delivery_fee_paise', 0, 'total_paise', 38000,
  'payment_method', 'cod', 'items', jsonb_build_array(jsonb_build_object('slug', 'groundnut-oil', 'size', '1l', 'qty', 1, 'unit_paise', 38000))))
from (values ('+919800000071'), ('+919800000071'), ('+919111111111')) v(ph);

-- addresses
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.addresses (user_id, name, phone, address, pincode, is_default)
values ('00000000-0000-0000-0000-0000000000a1', 'Lakshmi', '+919800000071', 'Flat 2, Road 4, Kothapet', '500035', true);
insert into public.addresses (user_id, label, name, phone, address, pincode)
values ('00000000-0000-0000-0000-0000000000a1', 'Mother', 'Sarada', '+919876543211', 'H.No 4-5, Saroornagar', '500035');
select pg_temp.expect('A sees own addresses', (select count(*) = 2 from public.addresses));
select public.set_default_address((select id from public.addresses where label = 'Mother'));
select pg_temp.expect('one default after switching', (select count(*) = 1 and bool_and(label = 'Mother') from public.addresses where is_default));
select pg_temp.expect_error('cannot save an address for someone else',
  $$insert into public.addresses (user_id, name, phone, address, pincode) values ('00000000-0000-0000-0000-0000000000b1', 'X', '+919800000071', 'Somewhere long', '500074')$$,
  'row-level security');
select pg_temp.expect_error('bad phone refused',
  $$insert into public.addresses (user_id, name, phone, address, pincode) values ('00000000-0000-0000-0000-0000000000a1', 'X', '12345', 'Somewhere long', '500074')$$,
  'check constraint');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect('B cannot see A''s addresses', (select count(*) = 0 from public.addresses));
select pg_temp.expect('Google-only user claims nothing', (select public.claim_guest_orders() = 0));
select pg_temp.expect('B sees no orders', (select count(*) = 0 from public.orders));

select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.expect('unconfirmed phone claims nothing', (select public.claim_guest_orders() = 0));

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect('A sees no orders before claiming', (select count(*) = 0 from public.orders));
select pg_temp.expect('A claims both guest orders', (select public.claim_guest_orders() = 2));
select pg_temp.expect('A now sees them with items', (select count(*) = 2 from public.orders) and (select count(*) = 2 from public.order_items));
select pg_temp.expect('claiming again finds nothing new', (select public.claim_guest_orders() = 0));
select pg_temp.expect('profile phone filled', (select phone = '+919800000071' from public.profiles where id = '00000000-0000-0000-0000-0000000000a1'));

select pg_temp.reset_user();
select pg_temp.expect('C''s guest order untouched', (select customer_id is null from public.orders where phone = '+919111111111'));

-- address limit
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.addresses (user_id, name, phone, address, pincode)
select '00000000-0000-0000-0000-0000000000a1', 'N' || g, '+919800000071', 'Flat ' || g || ', Road 4', '500074' from generate_series(1, 3) g;
select pg_temp.expect_error('sixth address refused',
  $$insert into public.addresses (user_id, name, phone, address, pincode) values ('00000000-0000-0000-0000-0000000000a1', 'Six', '+919800000071', 'Flat 6, Road 4', '500074')$$,
  'address_limit');

select pg_temp.reset_user();
select pg_temp.expect('anon cannot claim orders', not has_function_privilege('anon', 'public.claim_guest_orders()', 'execute'));

rollback;
