-- Customer accounts: saved addresses, and claiming guest orders placed with the same verified mobile.
-- Login stays optional; nothing here is needed to buy.

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Home' check (char_length(label) <= 30),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (phone ~ '^\+91[6-9]\d{9}$'),
  address text not null check (char_length(address) between 8 and 300),
  landmark text check (char_length(landmark) <= 120),
  pincode text not null check (pincode ~ '^\d{6}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index addresses_user_idx on public.addresses (user_id);
create unique index addresses_one_default on public.addresses (user_id) where is_default;
create trigger addresses_updated before update on public.addresses
  for each row execute function public.set_updated_at();

alter table public.addresses enable row level security;
create policy "own addresses" on public.addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Keep at most 5 addresses per customer.
create or replace function public.limit_addresses() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.addresses where user_id = new.user_id) >= 5 then
    raise exception 'address_limit' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger addresses_limit before insert on public.addresses
  for each row execute function public.limit_addresses();

-- Make one address the default, clearing the old one.
create or replace function public.set_default_address(p_id uuid) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  update public.addresses set is_default = false where user_id = (select auth.uid()) and is_default and id <> p_id;
  update public.addresses set is_default = true where user_id = (select auth.uid()) and id = p_id;
end $$;

-- Guest orders become visible in the account once the shopper has verified the same mobile number.
-- auth.users.phone is stored without "+" (e.g. 919876543210); orders store +919876543210.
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

revoke execute on function public.claim_guest_orders() from public, anon;
grant execute on function public.claim_guest_orders() to authenticated;
revoke execute on function public.set_default_address(uuid) from public, anon;
grant execute on function public.set_default_address(uuid) to authenticated;

-- Customers may edit their own name, but not their role (guard_role_change already blocks that).
