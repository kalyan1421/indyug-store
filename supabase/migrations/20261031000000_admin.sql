-- Admin: order status workflow with restocking, delivery assignment, staff roles.
-- The admin UI calls these as the signed-in team member; each function checks the role itself.

-- New users: store the phone as +91… like orders do (auth.users keeps it without "+").
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, phone, full_name)
  values (new.id, case when coalesce(new.phone, '') <> '' then '+' || ltrim(new.phone, '+') end, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;

-- Which status can follow which. Delivery staff use delivery_set_status (M1) instead.
create or replace function public.allowed_next_status(p_from public.order_status) returns public.order_status[]
language sql immutable as $$
  select case p_from
    when 'pending_payment' then array['cancelled']::public.order_status[]
    when 'placed' then array['confirmed', 'cancelled']::public.order_status[]
    when 'confirmed' then array['packed', 'cancelled']::public.order_status[]
    when 'packed' then array['out_for_delivery', 'cancelled']::public.order_status[]
    when 'out_for_delivery' then array['delivered', 'returned']::public.order_status[]
    when 'delivered' then array['returned']::public.order_status[]
    else array[]::public.order_status[]
  end;
$$;

-- Owner/staff move an order along. Cancelling or returning an order that had taken stock puts it back
-- and frees the coupon use. Every change lands in order_events with who did it.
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
  select id, status, coupon_code into o from public.orders where id = p_order for update;
  if not found then
    raise exception 'order not found' using errcode = 'P0001';
  end if;
  if not (p_status = any (public.allowed_next_status(o.status))) then
    raise exception 'cannot move order from % to %', o.status, p_status using errcode = 'P0001';
  end if;

  -- stock was taken when the order was placed (COD) or paid (online)
  if p_status in ('cancelled', 'returned') and o.status <> 'pending_payment' then
    for it in select variant_id, sum(qty)::int as qty from public.order_items where order_id = o.id and variant_id is not null group by variant_id loop
      update public.variants set stock = stock + it.qty where id = it.variant_id and stock is not null;
    end loop;
    if o.coupon_code is not null and p_status = 'cancelled' then
      update public.coupons set used = greatest(used - 1, 0) where code = o.coupon_code;
    end if;
  end if;

  update public.orders set status = p_status where id = o.id; -- log_order_status writes the event
  if p_note is not null and btrim(p_note) <> '' then
    update public.order_events set note = left(btrim(p_note), 500)
    where id = (select max(e.id) from public.order_events e where e.order_id = o.id);
  end if;
end $$;

-- Assign (or clear) the delivery person for an order.
create or replace function public.admin_assign_order(p_order uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_team() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_user is not null and not exists (select 1 from public.profiles where id = p_user and role in ('delivery', 'staff', 'owner')) then
    raise exception 'that person is not on the delivery team' using errcode = 'P0001';
  end if;
  update public.orders set assigned_to = p_user where id = p_order;
end $$;

-- Owner gives a role to someone who has signed in at least once, found by mobile or email.
create or replace function public.admin_set_role(p_who text, p_role public.app_role)
returns table (id uuid, name text, phone text, email text, role public.app_role)
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_digits text := regexp_replace(p_who, '\D', '', 'g');
begin
  if not public.has_role('owner') then
    raise exception 'only an owner can change roles' using errcode = '42501';
  end if;
  select u.id into v_id from auth.users u
  where (position('@' in p_who) > 0 and lower(u.email) = lower(btrim(p_who)))
     or (length(v_digits) >= 10 and u.phone = '91' || right(v_digits, 10))
  limit 1;
  if v_id is null then
    raise exception 'no account with that mobile or email; ask them to sign in once first' using errcode = 'P0001';
  end if;
  if v_id = (select auth.uid()) and p_role <> 'owner' then
    raise exception 'you cannot remove your own owner role' using errcode = 'P0001';
  end if;
  update public.profiles p set role = p_role where p.id = v_id;
  return query
    select p.id, p.full_name, p.phone, u.email::text, p.role
    from public.profiles p join auth.users u on u.id = p.id where p.id = v_id;
end $$;

-- The team list for the settings page (owner and staff can see who is on the team).
create or replace function public.admin_team() returns table (id uuid, name text, phone text, email text, role public.app_role)
language sql stable security definer set search_path = '' as $$
  select p.id, p.full_name, p.phone, u.email::text, p.role
  from public.profiles p join auth.users u on u.id = p.id
  where p.role in ('owner', 'staff', 'delivery') and public.is_team()
  order by p.role, p.full_name;
$$;

revoke execute on function public.admin_set_status(uuid, public.order_status, text) from public, anon;
revoke execute on function public.admin_assign_order(uuid, uuid) from public, anon;
revoke execute on function public.admin_set_role(text, public.app_role) from public, anon;
revoke execute on function public.admin_team() from public, anon;
grant execute on function public.admin_set_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.admin_assign_order(uuid, uuid) to authenticated;
grant execute on function public.admin_set_role(text, public.app_role) to authenticated;
grant execute on function public.admin_team() to authenticated;

-- Staff and delivery need to read each other's names on the orders board.
create policy "team reads team profiles" on public.profiles for select to authenticated
  using (public.is_team() and role in ('owner', 'staff', 'delivery'));

-- Orders change only through the checked functions above (and the server's service role), so staff
-- can't edit totals or items directly through the API.
drop policy if exists "team updates orders" on public.orders;
