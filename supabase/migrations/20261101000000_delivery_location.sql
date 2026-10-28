-- Delivery pin: shoppers can tap "Use my current location" at checkout. The exact point is kept with the
-- order so the delivery person can open directions to the door, not just the street.

alter table public.orders
  add column delivery_lat numeric(9, 6) check (delivery_lat between 6 and 37),   -- India
  add column delivery_lng numeric(9, 6) check (delivery_lng between 68 and 98),
  add constraint orders_pin_pair check ((delivery_lat is null) = (delivery_lng is null));

alter table public.addresses
  add column lat numeric(9, 6) check (lat between 6 and 37),
  add column lng numeric(9, 6) check (lng between 68 and 98);

-- p: { customer_id?, name, phone, email?, address, landmark?, pincode, slot?, notes?,
--      subtotal_paise, bundle_discount_paise, coupon_code?, coupon_discount_paise, delivery_fee_paise,
--      total_paise, payment_method: 'cod'|'razorpay',
--      delivery_lat?, delivery_lng?,   (pin from "Use my current location")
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
    payment_method, status, delivery_lat, delivery_lng
  ) values (
    nullif(p ->> 'customer_id', '')::uuid, p ->> 'name', p ->> 'phone', nullif(p ->> 'email', ''), p ->> 'address',
    nullif(p ->> 'landmark', ''), p ->> 'pincode', nullif(p ->> 'slot', ''), nullif(p ->> 'notes', ''),
    (p ->> 'subtotal_paise')::int, (p ->> 'bundle_discount_paise')::int, nullif(p ->> 'coupon_code', ''),
    (p ->> 'coupon_discount_paise')::int, (p ->> 'delivery_fee_paise')::int, (p ->> 'total_paise')::int,
    (p ->> 'payment_method')::public.payment_method, v_status,
    nullif(p ->> 'delivery_lat', '')::numeric, nullif(p ->> 'delivery_lng', '')::numeric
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
