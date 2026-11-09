-- Launch fixes (review of 4 Nov 2026).
-- 1. Orders remember whether they took stock and a coupon use. Cancelling or returning gives back only what was
--    taken: a paid order that ran out of stock while paying ("paid but out_of_stock") took nothing.
-- 2. A captured payment on a cancelled order, or a second payment on a paid order, gets its own outcome and an
--    order event, so the app can alert the team to refund instead of telling the customer it went through.
-- 3. "First order" coupons: one use per mobile number, checked when the order is created.
-- 4. Reviews and leads are inserted only by the server (after its rate limit and health-claim check).
-- Rollback: supabase/rollbacks/20261104000000_launch_fixes.down.sql

-- 1. stock_taken -----------------------------------------------------------------------------------------------
alter table public.orders add column stock_taken boolean not null default false;

-- Existing orders: everything past pending_payment took stock, except paid orders flagged as out of stock.
update public.orders o set stock_taken = true
where o.status not in ('pending_payment', 'cancelled', 'returned')
  and not exists (select 1 from public.order_events e where e.order_id = o.id and e.note like 'paid but %');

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

  update public.orders set stock_taken = true where id = p_order;
end $$;

create or replace function public.admin_set_status(p_order uuid, p_status public.order_status, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  o record;
  it record;
begin
  if not public.is_team() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select id, status, coupon_code, stock_taken into o from public.orders where id = p_order for update;
  if not found then
    raise exception 'order not found' using errcode = 'P0001';
  end if;
  if not (p_status = any (public.allowed_next_status(o.status))) then
    raise exception 'cannot move order from % to %', o.status, p_status using errcode = 'P0001';
  end if;

  -- Give back only what this order took (COD when placed, online when paid and in stock).
  if p_status in ('cancelled', 'returned') and o.stock_taken then
    for it in select variant_id, sum(qty)::int as qty from public.order_items where order_id = o.id and variant_id is not null group by variant_id loop
      update public.variants set stock = stock + it.qty where id = it.variant_id and stock is not null;
    end loop;
    if o.coupon_code is not null and p_status = 'cancelled' then
      update public.coupons set used = greatest(used - 1, 0) where code = o.coupon_code;
    end if;
    update public.orders set stock_taken = false where id = o.id;
  end if;

  update public.orders set status = p_status where id = o.id; -- log_order_status writes the event
  if p_note is not null and btrim(p_note) <> '' then
    update public.order_events set note = left(btrim(p_note), 500)
    where id = (select max(e.id) from public.order_events e where e.order_id = o.id);
  end if;
end $$;

-- 2. record_payment outcomes ------------------------------------------------------------------------------------
-- New outcomes: 'paid_after_cancel' (money taken for a cancelled or returned order) and 'duplicate_payment'
-- (a second captured payment on an order already paid). Both log one order event naming the payment to refund.
create or replace function public.record_payment(
  p_rzp_order text, p_payment_id text, p_amount int, p_status public.payment_status, p_method text, p_raw jsonb
) returns table (order_id uuid, outcome text)
language plpgsql security definer set search_path = '' as $$
declare
  o record;
  v_note text;
  v_repeat boolean; -- this payment was already recorded as captured (webhook and callback both report it)
begin
  select ord.id, ord.total_paise, ord.status into o
  from public.orders ord where ord.razorpay_order_id = p_rzp_order
  for update;
  if not found then
    return query select null::uuid, 'unknown_order';
    return;
  end if;

  v_repeat := exists (select 1 from public.payments pm where pm.razorpay_payment_id = p_payment_id and pm.status = 'captured');
  insert into public.payments (order_id, razorpay_payment_id, amount_paise, status, method, raw)
  values (o.id, p_payment_id, p_amount, p_status, p_method, coalesce(p_raw, '{}'::jsonb))
  on conflict (razorpay_payment_id) do update
    set status = excluded.status, raw = excluded.raw
    where public.payments.status is distinct from 'captured'; -- never downgrade a captured payment

  if p_status <> 'captured' then
    return query select o.id, case when p_status = 'failed' then 'failed' else 'noted' end;
    return;
  end if;

  if o.status in ('cancelled', 'returned') then
    v_note := format('REFUND: payment %s of %s paise captured after the order was %s', p_payment_id, p_amount, o.status);
    if not exists (select 1 from public.order_events e where e.order_id = o.id and e.note = v_note) then
      insert into public.order_events (order_id, to_status, note) values (o.id, o.status, v_note);
    end if;
    return query select o.id, 'paid_after_cancel';
    return;
  end if;
  if o.status <> 'pending_payment' then
    if not v_repeat then
      v_note := format('REFUND: second payment %s of %s paise on an order already paid', p_payment_id, p_amount);
      if not exists (select 1 from public.order_events e where e.order_id = o.id and e.note = v_note) then
        insert into public.order_events (order_id, to_status, note) values (o.id, o.status, v_note);
      end if;
      return query select o.id, 'duplicate_payment';
      return;
    end if;
    return query select o.id, 'already_placed';
    return;
  end if;
  if p_amount <> o.total_paise then
    v_note := format('REFUND: amount mismatch, payment %s paid %s, expected %s', p_payment_id, p_amount, o.total_paise);
    if not exists (select 1 from public.order_events e where e.order_id = o.id and e.note = v_note) then
      insert into public.order_events (order_id, to_status, note) values (o.id, o.status, v_note);
    end if;
    return query select o.id, 'amount_mismatch';
    return;
  end if;

  update public.orders set status = 'placed' where id = o.id;
  begin
    perform public.commit_order(o.id);
  exception when sqlstate 'P0001' then
    -- Paid but stock ran out while paying: keep it placed (stock_taken stays false) and flag it for the team.
    insert into public.order_events (order_id, to_status, note) values (o.id, 'placed', 'paid but ' || sqlerrm);
    return query select o.id, 'paid_needs_attention';
    return;
  end;
  return query select o.id, 'placed';
end $$;

revoke execute on function public.commit_order(uuid) from public, anon, authenticated;
revoke execute on function public.record_payment(text, text, int, public.payment_status, text, jsonb) from public, anon, authenticated;
grant execute on function public.commit_order(uuid) to service_role;
grant execute on function public.record_payment(text, text, int, public.payment_status, text, jsonb) to service_role;

-- 3. first-order coupons ----------------------------------------------------------------------------------------
alter table public.coupons add column first_order_only boolean not null default false;
update public.coupons set first_order_only = true where code = 'FIRST10';

-- Runs inside create_order's insert. Abandoned online orders (pending_payment) and cancelled ones don't count.
create or replace function public.check_first_order_coupon() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.coupon_code is not null
     and exists (select 1 from public.coupons c where c.code = new.coupon_code and c.first_order_only)
     and exists (
       select 1 from public.orders o
       where o.phone = new.phone and o.id <> new.id and o.status not in ('pending_payment', 'cancelled')
     ) then
    raise exception 'coupon_first_order_only: %', new.coupon_code using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.check_first_order_coupon() from public, anon, authenticated;

create trigger orders_first_order_coupon before insert on public.orders
  for each row execute function public.check_first_order_coupon();

-- 4. reviews and leads only through the server -----------------------------------------------------------------
drop policy if exists "submit pending review" on public.reviews;
drop policy if exists "submit lead" on public.leads;
revoke insert on public.reviews, public.leads from anon, authenticated;
