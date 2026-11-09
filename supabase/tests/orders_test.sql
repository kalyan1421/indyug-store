-- Order and payment functions. Runs in a transaction and rolls back.
-- psql -v ON_ERROR_STOP=1 -f supabase/tests/orders_test.sql   (after migrations + seed)
begin;

-- Start from the seed prices whatever the admin has changed locally (rolled back at the end).
update public.variants set price_paise = 38000, mrp_paise = 42500, stock = null, active = true
where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');
update public.coupons set used = 0, max_uses = null, active = true, first_order_only = false where code in ('FIRST10', 'KARTHIKA');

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

-- builds an order payload; prices come from the seed (groundnut 1 L = 38000, 5 L = 180500)
create function pg_temp.payload(method text, qty int, unit int, coupon text default null, coupon_off int default 0) returns jsonb
language sql as $$
  select jsonb_build_object(
    'name', 'Lakshmi', 'phone', '+919000000010', 'address', 'Flat 2, Road 4', 'pincode', '500074', 'slot', 'Morning 9–12',
    'subtotal_paise', unit * qty, 'bundle_discount_paise', 0, 'coupon_code', coupon, 'coupon_discount_paise', coupon_off,
    'delivery_fee_paise', 0, 'total_paise', unit * qty - coupon_off, 'payment_method', method,
    'items', jsonb_build_array(jsonb_build_object('slug', 'groundnut-oil', 'size', '1l', 'qty', qty, 'unit_paise', unit)))
$$;

update public.variants set stock = 5
where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');

-- COD: placed at once, stock and coupon taken, batch stamped, event logged
create temp table cod as select * from public.create_order(pg_temp.payload('cod', 2, 38000, 'FIRST10', 7600));
select pg_temp.expect('COD order is placed', (select status = 'placed' from public.orders where id = (select id from cod)));
select pg_temp.expect('order number from sequence', (select number ~ '^IY-\d+$' from cod));
select pg_temp.expect('stock taken', (select stock = 3 from public.variants v join public.products p on p.id = v.product_id where p.slug = 'groundnut-oil' and v.size = '1l'));
select pg_temp.expect('coupon use counted', (select used = 1 from public.coupons where code = 'FIRST10'));
select pg_temp.expect('batch code stamped on item', (select batch_code = (select b.code from public.batches b join public.products p on p.id = b.product_id where p.slug = 'groundnut-oil' order by b.pressed_on desc limit 1) from public.order_items where order_id = (select id from cod)));
select pg_temp.expect('status event logged', (select count(*) = 1 from public.order_events where order_id = (select id from cod)));

-- guards
select pg_temp.expect_error('stale price refused', $$select public.create_order(pg_temp.payload('cod', 1, 35000))$$, 'price_changed');
select pg_temp.expect_error('not enough stock refused', $$select public.create_order(pg_temp.payload('cod', 4, 38000))$$, 'out_of_stock');
select pg_temp.expect('refused orders leave no rows', (select count(*) = 1 from public.orders where phone = '+919000000010'));
select pg_temp.expect_error('empty order refused', $$select public.create_order('{"items": []}'::jsonb)$$, 'empty_order');
update public.coupons set max_uses = 1 where code = 'FIRST10';
select pg_temp.expect_error('used-up coupon refused', $$select public.create_order(pg_temp.payload('cod', 1, 38000, 'FIRST10', 3800))$$, 'coupon_used_up');
select pg_temp.expect('stock unchanged after refusals', (select stock = 3 from public.variants v join public.products p on p.id = v.product_id where p.slug = 'groundnut-oil' and v.size = '1l'));

-- Online: pending until paid, nothing taken yet
create temp table online as select * from public.create_order(pg_temp.payload('razorpay', 1, 38000));
select public.attach_razorpay_order((select id from online), 'order_TEST1');
select pg_temp.expect('online order waits for payment', (select status = 'pending_payment' from public.orders where id = (select id from online)));
select pg_temp.expect('online order has not taken stock', (select stock = 3 from public.variants v join public.products p on p.id = v.product_id where p.slug = 'groundnut-oil' and v.size = '1l'));

-- payments
select pg_temp.expect('unknown Razorpay order ignored',
  (select outcome = 'unknown_order' from public.record_payment('order_NOPE', 'pay_X', 38000, 'captured', 'upi', '{}')));
select pg_temp.expect('failed payment noted',
  (select outcome = 'failed' from public.record_payment('order_TEST1', 'pay_F1', 38000, 'failed', 'upi', '{}')));
select pg_temp.expect('wrong amount does not place the order',
  (select outcome = 'amount_mismatch' from public.record_payment('order_TEST1', 'pay_M1', 100, 'captured', 'upi', '{}')));
select pg_temp.expect('still pending after mismatch', (select status = 'pending_payment' from public.orders where id = (select id from online)));
select pg_temp.expect('captured payment places the order',
  (select outcome = 'placed' from public.record_payment('order_TEST1', 'pay_OK1', 38000, 'captured', 'upi', '{"a":1}')));
select pg_temp.expect('order placed', (select status = 'placed' from public.orders where id = (select id from online)));
select pg_temp.expect('stock taken on payment', (select stock = 2 from public.variants v join public.products p on p.id = v.product_id where p.slug = 'groundnut-oil' and v.size = '1l'));
select pg_temp.expect('webhook repeat is a no-op',
  (select outcome = 'already_placed' from public.record_payment('order_TEST1', 'pay_OK1', 38000, 'captured', 'upi', '{"a":2}')));
select pg_temp.expect('one payment row per payment id', (select count(*) = 1 from public.payments where razorpay_payment_id = 'pay_OK1'));
select pg_temp.expect('stock taken only once', (select stock = 2 from public.variants v join public.products p on p.id = v.product_id where p.slug = 'groundnut-oil' and v.size = '1l'));
select public.record_payment('order_TEST1', 'pay_OK1', 38000, 'failed', 'upi', '{}');
select pg_temp.expect('captured payment never downgraded', (select status = 'captured' from public.payments where razorpay_payment_id = 'pay_OK1'));

-- paid while stock ran out: kept, flagged for a call
create temp table late as select * from public.create_order(pg_temp.payload('razorpay', 3, 38000));
select public.attach_razorpay_order((select id from late), 'order_TEST2');
select pg_temp.expect('paid without stock is flagged',
  (select outcome = 'paid_needs_attention' from public.record_payment('order_TEST2', 'pay_OK2', 114000, 'captured', 'upi', '{}')));
select pg_temp.expect('flag note written', (select count(*) = 1 from public.order_events where order_id = (select id from late) and note like 'paid but out_of_stock%'));

-- delivery pin from "Use my current location"
create temp table pinned as select * from public.create_order(pg_temp.payload('cod', 1, 38000) || '{"delivery_lat": "17.350100", "delivery_lng": "78.551200"}');
select pg_temp.expect('pin stored with the order',
  (select delivery_lat = 17.3501 and delivery_lng = 78.5512 from public.orders where id = (select id from pinned)));
select pg_temp.expect_error('half a pin refused', $$select public.create_order(pg_temp.payload('cod', 1, 38000) || '{"delivery_lat": "17.35"}')$$, 'orders_pin_pair');
select pg_temp.expect_error('pin outside India refused', $$select public.create_order(pg_temp.payload('cod', 1, 38000) || '{"delivery_lat": "51.5", "delivery_lng": "-0.1"}')$$, 'check constraint');

-- only the server may call these
select pg_temp.expect('anon cannot create orders', not has_function_privilege('anon', 'public.create_order(jsonb)', 'execute'));
select pg_temp.expect('anon cannot record payments',
  not has_function_privilege('anon', 'public.record_payment(text, text, int, public.payment_status, text, jsonb)', 'execute'));
select pg_temp.expect('authenticated cannot create orders', not has_function_privilege('authenticated', 'public.create_order(jsonb)', 'execute'));

rollback;
