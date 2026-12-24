-- Unpaid online orders (20261223000250): switch to cash on delivery, replace, and a payment that arrives late.
-- Runs in a transaction and rolls back.
begin;

update public.variants set price_paise = 38000, mrp_paise = 42500, stock = 2, active = true
where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');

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
create function pg_temp.new_order(rzp text, qty int default 1, method text default 'razorpay') returns uuid language plpgsql as $$
declare v uuid;
begin
  select id into v from public.create_order(jsonb_build_object(
    'name', 'Padma', 'phone', '+919000000030', 'address', 'Flat 9, Road 1', 'pincode', '500074', 'slot', 'Morning 9–12',
    'subtotal_paise', 38000 * qty, 'bundle_discount_paise', 0, 'coupon_code', null, 'coupon_discount_paise', 0,
    'delivery_fee_paise', 0, 'total_paise', 38000 * qty, 'payment_method', method,
    'items', jsonb_build_array(jsonb_build_object('slug', 'groundnut-oil', 'size', '1l', 'qty', qty, 'unit_paise', 38000))));
  if rzp is not null then perform public.attach_razorpay_order(v, rzp); end if;
  return v;
end $$;

insert into auth.users (id, phone, email) values
  ('00000000-0000-0000-0000-0000000000f1', '919000000031', 'owner-uo@example.com'),
  ('00000000-0000-0000-0000-0000000000f2', '919000000032', 'shopper-uo@example.com');
update public.profiles set role = 'owner' where id = '00000000-0000-0000-0000-0000000000f1';

-- 1. Switch to cash on delivery ----------------------------------------------------------------------------------
create temp table t (k text primary key, id uuid);
insert into t values ('a', pg_temp.new_order('order_UO_A'));
select pg_temp.expect('an unpaid order takes no stock', pg_temp.stock() = 2);
select public.switch_order_to_cod((select id from t where k = 'a'));
select pg_temp.expect('it becomes a placed COD order that took stock',
  (select status = 'placed' and payment_method = 'cod' and stock_taken from public.orders where id = (select id from t where k = 'a')) and pg_temp.stock() = 1);
select pg_temp.expect('the history says so', exists (
  select 1 from public.order_events where order_id = (select id from t where k = 'a') and to_status = 'placed' and note = 'switched to cash on delivery'));
select pg_temp.expect_error('it can''t be switched twice', format('select public.switch_order_to_cod(%L)', (select id from t where k = 'a')), 'order_not_waiting');

insert into t values ('big', pg_temp.new_order('order_UO_BIG', 2));
select pg_temp.expect_error('not enough stock refuses the switch', format('select public.switch_order_to_cod(%L)', (select id from t where k = 'big')), 'out_of_stock');
select pg_temp.expect('and leaves the order as it was',
  (select status = 'pending_payment' and payment_method = 'razorpay' from public.orders where id = (select id from t where k = 'big')) and pg_temp.stock() = 1);

insert into t values ('auth', pg_temp.new_order('order_UO_AUTH'));
select public.record_payment('order_UO_AUTH', 'pay_UO_AUTH', 38000, 'authorized', 'upi', '{}');
select pg_temp.expect_error('a payment on its way refuses the switch', format('select public.switch_order_to_cod(%L)', (select id from t where k = 'auth')), 'payment_in_progress');
select public.record_payment('order_UO_AUTH', 'pay_UO_AUTH', 38000, 'refunded', 'upi', '{}');
select public.switch_order_to_cod((select id from t where k = 'auth'));
select pg_temp.expect('once that payment has gone back, it can be switched', pg_temp.stock() = 0);

-- who may call it
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.expect_error('a customer can''t call the shop''s function', 'select public.switch_order_to_cod(gen_random_uuid())', 'permission denied');
select pg_temp.expect_error('or the team''s', 'select public.admin_switch_to_cod(gen_random_uuid())', 'not allowed');
select pg_temp.expect_error('or replace orders', 'select public.replace_pending_order(gen_random_uuid(), gen_random_uuid())', 'permission denied');
select pg_temp.reset_user();

update public.variants set stock = 5 where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');
insert into t values ('team', pg_temp.new_order('order_UO_TEAM'));
select set_config('uo.team', (select id::text from t where k = 'team'), true);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select public.admin_switch_to_cod(current_setting('uo.team')::uuid, 'asked on WhatsApp');
select pg_temp.reset_user();
select pg_temp.expect('the team can switch it, under their own name', exists (
  select 1 from public.order_events where order_id = (select id from t where k = 'team') and note = 'asked on WhatsApp' and by = '00000000-0000-0000-0000-0000000000f1'));

-- 2. A new order replaces the unpaid one -------------------------------------------------------------------------
insert into t values ('old', pg_temp.new_order('order_UO_OLD')), ('new', pg_temp.new_order(null, 1, 'cod'));
select pg_temp.expect('the unpaid order is cancelled', public.replace_pending_order((select id from t where k = 'old'), (select id from t where k = 'new')));
select pg_temp.expect('with a note naming the new one', exists (
  select 1 from public.order_events e where e.order_id = (select id from t where k = 'old') and e.to_status = 'cancelled'
    and e.note = 'not paid; replaced by ' || (select number from public.orders where id = (select id from t where k = 'new'))));
select pg_temp.expect('a placed order is never replaced', not public.replace_pending_order((select id from t where k = 'new'), (select id from t where k = 'a')));
select pg_temp.expect('an unknown new order replaces nothing', not public.replace_pending_order((select id from t where k = 'big'), gen_random_uuid()));

-- 3. The online payment arrives after the switch -----------------------------------------------------------------
select pg_temp.expect('a late payment is accepted', (select outcome = 'already_placed' from public.record_payment('order_UO_A', 'pay_UO_LATE', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('and the order is paid online, so no cash is collected', (select payment_method = 'razorpay' and status = 'placed' from public.orders where id = (select id from t where k = 'a')));
select pg_temp.expect('the history warns the team', exists (
  select 1 from public.order_events where order_id = (select id from t where k = 'a') and note like 'PAID ONLINE after switching%'));
select pg_temp.expect('the webhook repeating it changes nothing', (select outcome = 'already_placed' from public.record_payment('order_UO_A', 'pay_UO_LATE', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('a second payment is still flagged for a refund', (select outcome = 'duplicate_payment' from public.record_payment('order_UO_A', 'pay_UO_TWICE', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('a payment on the replaced order is flagged too', (select outcome = 'paid_after_cancel' from public.record_payment('order_UO_OLD', 'pay_UO_OLD', 38000, 'captured', 'upi', '{}')));

rollback;
