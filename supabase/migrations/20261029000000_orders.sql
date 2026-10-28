-- Checkout: atomic order creation and idempotent payment recording.
-- Called only by the Next.js server with the service role. The server prices the order with
-- src/lib/pricing.ts from live catalogue rows; these functions re-check prices, then lock stock and
-- coupon rows so two shoppers can't buy the last tin or the last coupon use at the same time.

-- Stock and coupon use are taken when an order is placed (COD at once, online when paid).
create or replace function public.commit_order(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  it record;
  v_coupon text; -- codes are stored and sent upper-case
begin
  for it in
    select oi.variant_id, sum(oi.qty)::int as qty, max(oi.product_name) as name, max(oi.size::text) as size
    from public.order_items oi
    where oi.order_id = p_order and oi.variant_id is not null
    group by oi.variant_id
  loop
    update public.variants v set stock = v.stock - it.qty
    where v.id = it.variant_id and v.stock is not null and v.stock >= it.qty;
    if not found and exists (select 1 from public.variants v where v.id = it.variant_id and v.stock is not null) then
      raise exception 'out_of_stock: % %', it.name, it.size using errcode = 'P0001';
    end if;
  end loop;

  select coupon_code into v_coupon from public.orders where id = p_order;
  if v_coupon is not null then
    update public.coupons c set used = c.used + 1
    where c.code = v_coupon and (c.max_uses is null or c.used < c.max_uses);
    if not found then
      raise exception 'coupon_used_up: %', v_coupon using errcode = 'P0001';
    end if;
  end if;
end $$;

-- p: { customer_id?, name, phone, email?, address, landmark?, pincode, slot?, notes?,
--      subtotal_paise, bundle_discount_paise, coupon_code?, coupon_discount_paise, delivery_fee_paise,
--      total_paise, payment_method: 'cod'|'razorpay',
--      items: [{ slug, size, qty, unit_paise, bundle_discount_paise }] }
create or replace function public.create_order(p jsonb) returns table (id uuid, number text)
language plpgsql security definer set search_path = '' as $$
declare
  v_order uuid;
  v_number text;
  it jsonb;
  v record;
  v_status public.order_status;
begin
  if jsonb_typeof(p -> 'items') <> 'array' or jsonb_array_length(p -> 'items') = 0 then
    raise exception 'empty_order' using errcode = 'P0001';
  end if;

  v_status := case when p ->> 'payment_method' = 'cod' then 'placed' else 'pending_payment' end;

  insert into public.orders (
    customer_id, name, phone, email, address, landmark, pincode, slot, notes,
    subtotal_paise, bundle_discount_paise, coupon_code, coupon_discount_paise, delivery_fee_paise, total_paise,
    payment_method, status
  ) values (
    nullif(p ->> 'customer_id', '')::uuid, p ->> 'name', p ->> 'phone', nullif(p ->> 'email', ''), p ->> 'address',
    nullif(p ->> 'landmark', ''), p ->> 'pincode', nullif(p ->> 'slot', ''), nullif(p ->> 'notes', ''),
    (p ->> 'subtotal_paise')::int, (p ->> 'bundle_discount_paise')::int, nullif(p ->> 'coupon_code', ''),
    (p ->> 'coupon_discount_paise')::int, (p ->> 'delivery_fee_paise')::int, (p ->> 'total_paise')::int,
    (p ->> 'payment_method')::public.payment_method, v_status
  ) returning orders.id, orders.number into v_order, v_number;

  for it in select * from jsonb_array_elements(p -> 'items') loop
    select va.id, va.price_paise, pr.name, pr.id as product_id
      into v
      from public.variants va join public.products pr on pr.id = va.product_id
     where pr.slug = it ->> 'slug' and va.size = (it ->> 'size')::public.pack_size and va.active and pr.active
     for update of va;
    if not found then
      raise exception 'unknown_item: % %', it ->> 'slug', it ->> 'size' using errcode = 'P0001';
    end if;
    -- The server priced from the same rows; a mismatch means the price changed mid-checkout.
    if v.price_paise <> (it ->> 'unit_paise')::int then
      raise exception 'price_changed: % %', v.name, it ->> 'size' using errcode = 'P0001';
    end if;
    insert into public.order_items (order_id, variant_id, product_name, size, qty, unit_paise, bundle_discount_paise, batch_code)
    values (
      v_order, v.id, v.name, (it ->> 'size')::public.pack_size, (it ->> 'qty')::int, v.price_paise,
      coalesce((it ->> 'bundle_discount_paise')::int, 0),
      (select b.code from public.batches b where b.product_id = v.product_id order by b.pressed_on desc limit 1)
    );
  end loop;

  if v_status = 'placed' then
    perform public.commit_order(v_order);
  end if;

  return query select v_order, v_number;
end $$;

-- Attach the Razorpay order id once it has been created for an online order.
create or replace function public.attach_razorpay_order(p_order uuid, p_rzp_order text) returns void
language sql security definer set search_path = '' as $$
  update public.orders set razorpay_order_id = p_rzp_order
  where id = p_order and status = 'pending_payment' and razorpay_order_id is null;
$$;

-- Record a Razorpay payment from the webhook or the checkout callback. Safe to call many times:
-- the payment id is unique, so a repeat is a no-op. A captured payment for the full amount moves the
-- order from pending_payment to placed and takes stock. Returns the order id and what happened.
create or replace function public.record_payment(
  p_rzp_order text, p_payment_id text, p_amount int, p_status public.payment_status, p_method text, p_raw jsonb
) returns table (order_id uuid, outcome text)
language plpgsql security definer set search_path = '' as $$
declare
  o record;
begin
  select ord.id, ord.total_paise, ord.status into o
  from public.orders ord where ord.razorpay_order_id = p_rzp_order
  for update;
  if not found then
    return query select null::uuid, 'unknown_order';
    return;
  end if;

  insert into public.payments (order_id, razorpay_payment_id, amount_paise, status, method, raw)
  values (o.id, p_payment_id, p_amount, p_status, p_method, coalesce(p_raw, '{}'::jsonb))
  on conflict (razorpay_payment_id) do update
    set status = excluded.status, raw = excluded.raw
    where public.payments.status is distinct from 'captured'; -- never downgrade a captured payment

  if p_status <> 'captured' then
    return query select o.id, case when p_status = 'failed' then 'failed' else 'noted' end;
    return;
  end if;
  if o.status <> 'pending_payment' then
    return query select o.id, 'already_placed';
    return;
  end if;
  if p_amount <> o.total_paise then
    insert into public.order_events (order_id, to_status, note)
    values (o.id, o.status, format('amount mismatch: paid %s, expected %s', p_amount, o.total_paise));
    return query select o.id, 'amount_mismatch';
    return;
  end if;

  update public.orders set status = 'placed' where id = o.id;
  begin
    perform public.commit_order(o.id);
  exception when sqlstate 'P0001' then
    -- Paid but stock ran out while paying: keep it placed and flag it for the team to call.
    insert into public.order_events (order_id, to_status, note) values (o.id, 'placed', 'paid but ' || sqlerrm);
    return query select o.id, 'paid_needs_attention';
    return;
  end;
  return query select o.id, 'placed';
end $$;

revoke execute on function public.commit_order(uuid) from public, anon, authenticated;
revoke execute on function public.create_order(jsonb) from public, anon, authenticated;
revoke execute on function public.attach_razorpay_order(uuid, text) from public, anon, authenticated;
revoke execute on function public.record_payment(text, text, int, public.payment_status, text, jsonb) from public, anon, authenticated;
grant execute on function public.commit_order(uuid) to service_role;
grant execute on function public.create_order(jsonb) to service_role;
grant execute on function public.attach_razorpay_order(uuid, text) to service_role;
grant execute on function public.record_payment(text, text, int, public.payment_status, text, jsonb) to service_role;
