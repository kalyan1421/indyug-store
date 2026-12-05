-- Guest checkout: shoppers may order without an account (name, mobile, address only). Owners can switch it off
-- in Admin -> Team & settings, which then sends shoppers to sign in (Google or email + password) before checkout.
alter table public.settings add column if not exists guest_checkout boolean not null default true;
