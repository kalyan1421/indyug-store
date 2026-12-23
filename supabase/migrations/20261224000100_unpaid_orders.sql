-- Unpaid online orders (24 Dec 2026).
-- An order whose Razorpay window was closed stayed in pending_payment for ever: nobody could move it to cash on
-- delivery, and trying again made a second order. Now:
-- 1. switch_order_to_cod: an unpaid online order becomes a placed COD order, taking stock like any COD order.
--    The shop calls it for the customer (service role); admin_switch_to_cod is the same for the signed-in team.
-- 2. replace_pending_order: a new order from the same basket cancels the unpaid one it replaces.
-- 3. record_payment: if the online payment still arrives after the switch (a slow UPI), the order becomes paid
--    online, so the delivery person doesn't collect the money again.
-- Rollback: supabase/rollbacks/20261224000100_unpaid_orders.down.sql

-- 1. ------------------------------------------------------------------------------------------------------------
create or replace function public.switch_order_to_cod(p_order uuid, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  o record;
begin
  select id, status into o from public.orders where id = p_order for update;
  if not found then
    raise exception 'order not found' using errcode = 'P0001';
  end if;
  if o.status <> 'pending_payment' then
    raise exception 'order_not_waiting: %', o.status using errcode = 'P0001';
  end if;
  if exists (select 1 from public.payments p where p.order_id = o.id and p.status in ('authorized', 'captured')) then
    raise exception 'payment_in_progress' using errcode = 'P0001';
  end if;

  update public.orders set payment_method = 'cod', status = 'placed' where id = o.id; -- log_order_status writes the event
  update public.order_events set note = left(coalesce(nullif(btrim(p_note), ''), 'switched to cash on delivery'), 500)
  where id = (select max(e.id) from public.order_events e where e.order_id = o.id);
  perform public.commit_order(o.id); -- raises out_of_stock or coupon_used_up, which undoes the switch
end $$;

create or replace function public.admin_switch_to_cod(p_order uuid, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_team() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform public.switch_order_to_cod(p_order, p_note);
end $$;

-- 2. ------------------------------------------------------------------------------------------------------------
-- True when the old order was unpaid and is now cancelled. An order with a payment on it is never touched.
create or replace function public.replace_pending_order(p_old uuid, p_new uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_new text;
begin
  select number into v_new from public.orders where id = p_new;
  if v_new is null or p_old = p_new then
    return false;
  end if;
  update public.orders o set status = 'cancelled'
  where o.id = p_old and o.status = 'pending_payment'
    and not exists (select 1 from public.payments p where p.order_id = o.id and p.status in ('authorized', 'captured'));
  if not found then
    return false;
  end if;
  update public.order_events set note = 'not paid; replaced by ' || v_new
  where id = (select max(e.id) from public.order_events e where e.order_id = p_old);
  return true;
end $$;

-- 3. ------------------------------------------------------------------------------------------------------------
-- Same as 20261104000000_launch_fixes.sql plus the "switched to COD, then paid online" case.
create or replace function public.record_payment(
  p_rzp_order text, p_payment_id text, p_amount int, p_status public.payment_status, p_method text, p_raw jsonb
) returns table (order_id uuid, outcome text)
language plpgsql security definer set search_path = '' as $$
declare
  o record;
  v_note text;
  v_repeat boolean; -- this payment was already recorded as captured (webhook and callback both report it)
begin
  select ord.id, ord.total_paise, ord.status, ord.payment_method into o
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
  -- Switched to cash on delivery, then the online payment came through: it is paid, so no cash at the door.
  if o.payment_method = 'cod' and not v_repeat and p_amount = o.total_paise
     and o.status in ('placed', 'confirmed', 'packed', 'out_for_delivery') then
    update public.orders set payment_method = 'razorpay' where id = o.id;
    insert into public.order_events (order_id, to_status, note)
    values (o.id, o.status, format('PAID ONLINE after switching to cash on delivery (%s): do not collect cash', p_payment_id));
    return query select o.id, 'already_placed';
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

revoke execute on function public.switch_order_to_cod(uuid, text) from public, anon, authenticated;
revoke execute on function public.admin_switch_to_cod(uuid, text) from public, anon;
revoke execute on function public.replace_pending_order(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.record_payment(text, text, int, public.payment_status, text, jsonb) from public, anon, authenticated;
grant execute on function public.switch_order_to_cod(uuid, text) to service_role;
grant execute on function public.admin_switch_to_cod(uuid, text) to authenticated; -- checks is_team() itself
grant execute on function public.replace_pending_order(uuid, uuid) to service_role;
grant execute on function public.record_payment(text, text, int, public.payment_status, text, jsonb) to service_role;
