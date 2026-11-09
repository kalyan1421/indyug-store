-- Launch fixes (20261104000000): stock given back only when taken, refund outcomes, first-order coupons.
-- Runs in a transaction and rolls back.
begin;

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
create function pg_temp.payload(method text, qty int, phone text default '+919000000020', coupon text default null, coupon_off int default 0) returns jsonb
language sql as $$
  select jsonb_build_object(
    'name', 'Padma', 'phone', phone, 'address', 'Flat 9, Road 1', 'pincode', '500074', 'slot', 'Morning 9–12',
    'subtotal_paise', 38000 * qty, 'bundle_discount_paise', 0, 'coupon_code', coupon, 'coupon_discount_paise', coupon_off,
    'delivery_fee_paise', 0, 'total_paise', 38000 * qty - coupon_off, 'payment_method', method,
    'items', jsonb_build_array(jsonb_build_object('slug', 'groundnut-oil', 'size', '1l', 'qty', qty, 'unit_paise', 38000)))
$$;

insert into auth.users (id, phone, email) values ('00000000-0000-0000-0000-0000000000e1', '919000000021', 'owner-lf@example.com');
update public.profiles set role = 'owner' where id = '00000000-0000-0000-0000-0000000000e1';

-- 1. Paid but out of stock, then cancelled: nothing is given back -----------------------------------------------
update public.variants set stock = 1 where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');
update public.coupons set used = 5 where code = 'KARTHIKA';
create temp table a as select * from public.create_order(pg_temp.payload('razorpay', 1, '+919000000022'));
create temp table b as select * from public.create_order(pg_temp.payload('razorpay', 1, '+919000000023', 'KARTHIKA', 7500));
select public.attach_razorpay_order((select id from a), 'order_LF_A');
select public.attach_razorpay_order((select id from b), 'order_LF_B');
select pg_temp.expect('first payment takes the last unit',
  (select outcome = 'placed' from public.record_payment('order_LF_A', 'pay_LF_A', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('paid order marked as having taken stock', (select stock_taken from public.orders where id = (select id from a)));
select pg_temp.expect('second payment finds no stock',
  (select outcome = 'paid_needs_attention' from public.record_payment('order_LF_B', 'pay_LF_B', 30500, 'captured', 'upi', '{}')));
select pg_temp.expect('out-of-stock paid order took nothing', (select not stock_taken from public.orders where id = (select id from b)));
select pg_temp.expect('stock is 0', pg_temp.stock() = 0);
select pg_temp.expect('coupon use not counted for it', (select used = 5 from public.coupons where code = 'KARTHIKA'));

select set_config('lf.b', (select id::text from b), true);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select public.admin_set_status(current_setting('lf.b')::uuid, 'cancelled', 'refunded');
select pg_temp.reset_user();
select pg_temp.expect('cancelling it adds no phantom stock', pg_temp.stock() = 0);
select pg_temp.expect('cancelling it frees no coupon use', (select used = 5 from public.coupons where code = 'KARTHIKA'));

-- the order that did take stock still gives it back, once
select set_config('lf.a', (select id::text from a), true);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select public.admin_set_status(current_setting('lf.a')::uuid, 'cancelled');
select pg_temp.reset_user();
select pg_temp.expect('cancelling a paid order gives its unit back', pg_temp.stock() = 1);
select pg_temp.expect('flag cleared after giving back', (select not stock_taken from public.orders where id = (select id from a)));

-- COD still takes and returns stock as before
create temp table c as select * from public.create_order(pg_temp.payload('cod', 1, '+919000000024'));
select pg_temp.expect('COD takes stock and sets the flag', pg_temp.stock() = 0 and (select stock_taken from public.orders where id = (select id from c)));
select set_config('lf.c', (select id::text from c), true);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select public.admin_set_status(current_setting('lf.c')::uuid, 'cancelled');
select pg_temp.reset_user();
select pg_temp.expect('COD cancel gives stock back', pg_temp.stock() = 1);

-- 2. Money taken after cancelling, twice, or the wrong amount ----------------------------------------------------
update public.variants set stock = null where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');
create temp table d as select * from public.create_order(pg_temp.payload('razorpay', 1, '+919000000025'));
select public.attach_razorpay_order((select id from d), 'order_LF_D');
select set_config('lf.d', (select id::text from d), true);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select public.admin_set_status(current_setting('lf.d')::uuid, 'cancelled');
select pg_temp.reset_user();
select pg_temp.expect('payment on a cancelled order is reported as such',
  (select outcome = 'paid_after_cancel' from public.record_payment('order_LF_D', 'pay_LF_D', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('repeat report says the same',
  (select outcome = 'paid_after_cancel' from public.record_payment('order_LF_D', 'pay_LF_D', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('one refund note, not two', (select count(*) = 1 from public.order_events where order_id = (select id from d) and note like 'REFUND:%pay_LF_D%'));
select pg_temp.expect('order stays cancelled', (select status = 'cancelled' from public.orders where id = (select id from d)));

create temp table e as select * from public.create_order(pg_temp.payload('razorpay', 1, '+919000000026'));
select public.attach_razorpay_order((select id from e), 'order_LF_E');
select public.record_payment('order_LF_E', 'pay_LF_E1', 38000, 'captured', 'upi', '{}');
select pg_temp.expect('same payment reported again is not a duplicate',
  (select outcome = 'already_placed' from public.record_payment('order_LF_E', 'pay_LF_E1', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('second payment on a paid order is flagged',
  (select outcome = 'duplicate_payment' from public.record_payment('order_LF_E', 'pay_LF_E2', 38000, 'captured', 'card', '{}')));
select pg_temp.expect('refund note for the second payment', (select count(*) = 1 from public.order_events where order_id = (select id from e) and note like 'REFUND:%pay_LF_E2%'));

create temp table f as select * from public.create_order(pg_temp.payload('razorpay', 1, '+919000000027'));
select public.attach_razorpay_order((select id from f), 'order_LF_F');
select pg_temp.expect('wrong amount still refused',
  (select outcome = 'amount_mismatch' from public.record_payment('order_LF_F', 'pay_LF_F', 100, 'captured', 'upi', '{}')));
select pg_temp.expect('wrong amount leaves a refund note', (select count(*) = 1 from public.order_events where order_id = (select id from f) and note like 'REFUND:%pay_LF_F%'));

-- 3. First-order coupons ----------------------------------------------------------------------------------------
update public.coupons set first_order_only = true where code = 'FIRST10';
create temp table g as select * from public.create_order(pg_temp.payload('cod', 2, '+919000000028', 'FIRST10', 7600));
select pg_temp.expect('first order with FIRST10 is placed', (select status = 'placed' from public.orders where id = (select id from g)));
select pg_temp.expect_error('second order from the same mobile refused',
  $$select public.create_order(pg_temp.payload('cod', 2, '+919000000028', 'FIRST10', 7600))$$, 'coupon_first_order_only');
create temp table h as select * from public.create_order(pg_temp.payload('cod', 2, '+919000000029', 'FIRST10', 7600));
select pg_temp.expect('another mobile can use it', (select count(*) = 1 from h));
create temp table i as select * from public.create_order(pg_temp.payload('cod', 1, '+919000000028'));
select pg_temp.expect('same mobile can still order without the coupon', (select count(*) = 1 from i));
-- abandoned online orders don't count as a first order
create temp table j as select * from public.create_order(pg_temp.payload('razorpay', 2, '+919000000030', 'FIRST10', 7600));
create temp table k as select * from public.create_order(pg_temp.payload('cod', 2, '+919000000030', 'FIRST10', 7600));
select pg_temp.expect('an unpaid online order does not use up the first order', (select count(*) = 1 from k));

-- 4. Reviews and leads only through the server ------------------------------------------------------------------
select pg_temp.expect('anon cannot insert reviews', not has_table_privilege('anon', 'public.reviews', 'insert'));
select pg_temp.expect('anon cannot insert leads', not has_table_privilege('anon', 'public.leads', 'insert'));
select pg_temp.expect('service role inserts reviews', has_table_privilege('service_role', 'public.reviews', 'insert'));
select pg_temp.expect('shoppers cannot call the coupon check', not has_function_privilege('anon', 'public.check_first_order_coupon()', 'execute'));

rollback;
