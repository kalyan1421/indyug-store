-- Back to claiming by confirmed mobile only (as in 20261030000000_accounts.sql).
create or replace function public.claim_guest_orders() returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text;
  n int;
begin
  select '+' || u.phone into v_phone
  from auth.users u
  where u.id = (select auth.uid()) and u.phone is not null and u.phone <> '' and u.phone_confirmed_at is not null;
  if v_phone is null then
    return 0;
  end if;
  update public.orders set customer_id = (select auth.uid())
  where customer_id is null and phone = v_phone;
  get diagnostics n = row_count;
  update public.profiles set phone = v_phone where id = (select auth.uid()) and phone is distinct from v_phone;
  return n;
end $$;
