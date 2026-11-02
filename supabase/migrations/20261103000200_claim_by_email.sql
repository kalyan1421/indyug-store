-- Sign-in is Google or an email link from 2026-11 (phone OTP removed), so guest orders are also claimed by a
-- confirmed email that matches the one given at checkout. A confirmed mobile (older accounts) still works.
-- auth.users.phone is stored without "+" (e.g. 919876543210); orders store +919876543210.
create or replace function public.claim_guest_orders() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text;
  v_email text;
  n int;
begin
  select
    case when u.phone is not null and u.phone <> '' and u.phone_confirmed_at is not null then '+' || u.phone end,
    case when u.email is not null and u.email_confirmed_at is not null then lower(u.email) end
  into v_phone, v_email
  from auth.users u
  where u.id = (select auth.uid());
  if v_phone is null and v_email is null then
    return 0;
  end if;
  update public.orders o set customer_id = (select auth.uid())
  where o.customer_id is null and ((v_phone is not null and o.phone = v_phone) or (v_email is not null and lower(o.email) = v_email));
  get diagnostics n = row_count;
  if v_phone is not null then
    update public.profiles set phone = v_phone where id = (select auth.uid()) and phone is distinct from v_phone;
  end if;
  return n;
end $$;

revoke execute on function public.claim_guest_orders() from public, anon;
grant execute on function public.claim_guest_orders() to authenticated;
