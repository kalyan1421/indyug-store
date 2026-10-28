-- INDYUG store: initial schema
-- Money is integer paise. Dates are timestamptz; the app renders them in Asia/Kolkata.
-- Writes to orders, order_items, payments and order_events happen only on the server
-- with the service role (which bypasses RLS). Browsers never write money.

create extension if not exists citext;

-- ---------------------------------------------------------------- enums
create type public.app_role as enum ('customer', 'owner', 'staff', 'delivery');
create type public.oil_use as enum ('cooking', 'both', 'specialty', 'care');
create type public.pack_size as enum ('50ml', '200ml', '500ml', '1l', '5l', '15l');
create type public.coupon_kind as enum ('pct', 'flat');
create type public.payment_method as enum ('cod', 'razorpay');
create type public.order_status as enum (
  'pending_payment', 'placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled', 'returned'
);
create type public.payment_status as enum ('created', 'authorized', 'captured', 'failed', 'refunded');
create type public.review_status as enum ('pending', 'approved', 'rejected');

-- ---------------------------------------------------------------- helpers
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- profiles and roles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'customer',
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- Role check used by every policy. security definer so it can read profiles under RLS.
create or replace function public.has_role(variadic roles public.app_role[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = any (roles)
  );
$$;

create or replace function public.is_team() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role('owner', 'staff');
$$;

-- New sign-up gets a customer profile.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, phone, full_name)
  values (new.id, new.phone, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Only an owner may change anyone's role (blocks self-promotion).
create or replace function public.guard_role_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.role is distinct from old.role
     and (select auth.uid()) is not null
     and not public.has_role('owner') then
    raise exception 'only an owner can change roles';
  end if;
  return new;
end $$;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_role_change();

-- ---------------------------------------------------------------- catalog
create table public.products (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  name_te text,
  name_roman text,
  method text not null,
  use public.oil_use not null,
  blurb text not null default '',
  uses text[] not null default '{}',
  note text,
  tint text not null check (tint ~ '^#[0-9a-f]{6}$'),
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

create table public.variants (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  size public.pack_size not null,
  price_paise int not null check (price_paise > 0),
  mrp_paise int not null,
  stock int, -- null = not tracked
  image_path text,
  image_is_concept boolean not null default false, -- AI design concept, must be labelled on site
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (product_id, size),
  check (mrp_paise >= price_paise),
  check (stock is null or stock >= 0)
);
create index variants_product_idx on public.variants (product_id);
create trigger variants_updated before update on public.variants
  for each row execute function public.set_updated_at();

-- Staff may only change stock; prices stay with the owner.
create or replace function public.guard_variant_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null and not public.has_role('owner')
     and (new.price_paise, new.mrp_paise, new.size, new.product_id, new.active, new.image_path, new.image_is_concept)
         is distinct from (old.price_paise, old.mrp_paise, old.size, old.product_id, old.active, old.image_path, old.image_is_concept) then
    raise exception 'staff can only change stock';
  end if;
  return new;
end $$;
create trigger variants_guard before update on public.variants
  for each row execute function public.guard_variant_update();

create table public.batches (
  id bigint generated always as identity primary key,
  code text not null unique,
  product_id bigint not null references public.products (id),
  pressed_on date not null,
  litres numeric(8, 2),
  note text,
  created_at timestamptz not null default now()
);
create index batches_product_pressed_idx on public.batches (product_id, pressed_on desc);

create table public.zones (
  pincode text primary key check (pincode ~ '^\d{6}$'),
  area text not null,
  ring smallint not null default 1,
  fee_paise int not null default 0 check (fee_paise >= 0),
  days text not null,
  cod_ok boolean not null default true,
  active boolean not null default true
);

create table public.bundles (
  id bigint generated always as identity primary key,
  min_qty int not null check (min_qty >= 2),
  pct int not null check (pct between 1 and 50),
  active boolean not null default true
);

create table public.coupons (
  code citext primary key,
  kind public.coupon_kind not null,
  value int not null check (value > 0), -- pct: whole percent; flat: paise
  min_order_paise int not null default 0,
  max_discount_paise int, -- cap for pct coupons
  sizes public.pack_size[], -- null = whole order; else only these pack sizes
  description text not null default '',
  starts_at timestamptz,
  ends_at timestamptz,
  max_uses int,
  used int not null default 0,
  active boolean not null default true,
  check (kind <> 'pct' or value <= 100)
);

-- Single-row store settings.
create table public.settings (
  id boolean primary key default true check (id),
  free_delivery_over_paise int not null,
  cod_limit_paise int not null,
  upi_enabled boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.banners (
  id bigint generated always as identity primary key,
  message text not null,
  link text,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true
);

-- ---------------------------------------------------------------- orders
create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique default ('IY-' || nextval('public.order_number_seq')::text),
  customer_id uuid references auth.users (id) on delete set null, -- null = guest
  name text not null,
  phone text not null check (phone ~ '^\+91\d{10}$'),
  email text,
  address text not null,
  landmark text,
  pincode text not null references public.zones (pincode),
  slot text,
  notes text,
  subtotal_paise int not null,
  bundle_discount_paise int not null default 0,
  coupon_code citext references public.coupons (code),
  coupon_discount_paise int not null default 0,
  delivery_fee_paise int not null default 0,
  total_paise int not null check (total_paise >= 0),
  payment_method public.payment_method not null,
  status public.order_status not null,
  razorpay_order_id text unique,
  assigned_to uuid references auth.users (id),
  placed_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total_paise = subtotal_paise - bundle_discount_paise - coupon_discount_paise + delivery_fee_paise)
);
create index orders_customer_idx on public.orders (customer_id);
create index orders_phone_idx on public.orders (phone);
create index orders_status_placed_idx on public.orders (status, placed_at desc);
create index orders_assigned_idx on public.orders (assigned_to) where assigned_to is not null;
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

-- Items snapshot name, size and price so old orders never re-price.
create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id bigint references public.variants (id) on delete set null,
  product_name text not null,
  size public.pack_size not null,
  qty int not null check (qty between 1 and 99),
  unit_paise int not null,
  bundle_discount_paise int not null default 0,
  batch_code text
);
create index order_items_order_idx on public.order_items (order_id);

create table public.payments (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id),
  razorpay_payment_id text not null unique, -- webhook idempotency key
  amount_paise int not null,
  status public.payment_status not null,
  method text,
  raw jsonb not null,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  at timestamptz not null default now(),
  by uuid references auth.users (id),
  from_status public.order_status,
  to_status public.order_status not null,
  note text
);
create index order_events_order_idx on public.order_events (order_id, at);

-- Log every status change.
create or replace function public.log_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, by, from_status, to_status)
    values (new.id, (select auth.uid()), case when tg_op = 'UPDATE' then old.status end, new.status);
  end if;
  return new;
end $$;
create trigger orders_log_status after insert or update of status on public.orders
  for each row execute function public.log_order_status();

-- Delivery staff mark their own assigned orders as out / delivered; nothing else.
create or replace function public.delivery_set_status(p_order uuid, p_status public.order_status) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role('delivery', 'owner', 'staff') then
    raise exception 'not allowed';
  end if;
  if p_status not in ('out_for_delivery', 'delivered') then
    raise exception 'delivery can only set out_for_delivery or delivered';
  end if;
  update public.orders set status = p_status
  where id = p_order
    and (assigned_to = (select auth.uid()) or public.is_team())
    and status in ('packed', 'out_for_delivery');
  if not found then
    raise exception 'order not found or not ready';
  end if;
end $$;

-- ---------------------------------------------------------------- reviews and leads
create table public.reviews (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  area text check (char_length(area) <= 60),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 1 and 1000),
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now()
);
create index reviews_product_status_idx on public.reviews (product_id, status);

create table public.leads (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('bulk', 'franchise', 'contact', 'sampling')),
  name text not null check (char_length(name) <= 80),
  phone text not null check (char_length(phone) <= 20),
  message text check (char_length(message) <= 2000),
  created_at timestamptz not null default now(),
  handled boolean not null default false
);

-- ---------------------------------------------------------------- row-level security
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.variants enable row level security;
alter table public.batches enable row level security;
alter table public.zones enable row level security;
alter table public.bundles enable row level security;
alter table public.coupons enable row level security;
alter table public.settings enable row level security;
alter table public.banners enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.order_events enable row level security;
alter table public.reviews enable row level security;
alter table public.leads enable row level security;

-- profiles
create policy "self or team read profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_team());
create policy "self update profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.has_role('owner'))
  with check (id = (select auth.uid()) or public.has_role('owner'));

-- public catalog: anyone reads active rows; team reads all
create policy "read active products" on public.products for select to anon, authenticated
  using (active or public.is_team());
create policy "owner writes products" on public.products for all to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));

create policy "read active variants" on public.variants for select to anon, authenticated
  using (active or public.is_team());
create policy "owner writes variants" on public.variants for all to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));
create policy "staff updates stock" on public.variants for update to authenticated
  using (public.has_role('staff')) with check (public.has_role('staff'));

create policy "read batches" on public.batches for select to anon, authenticated using (true);
create policy "team writes batches" on public.batches for all to authenticated
  using (public.is_team()) with check (public.is_team());

create policy "read active zones" on public.zones for select to anon, authenticated
  using (active or public.is_team());
create policy "owner writes zones" on public.zones for all to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));

create policy "read active bundles" on public.bundles for select to anon, authenticated
  using (active or public.is_team());
create policy "owner writes bundles" on public.bundles for all to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));

-- coupons are never listed publicly; the server checks codes
create policy "owner manages coupons" on public.coupons for all to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));

create policy "read settings" on public.settings for select to anon, authenticated using (true);
create policy "owner writes settings" on public.settings for update to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));

create policy "read live banners" on public.banners for select to anon, authenticated
  using (
    (active and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()))
    or public.is_team()
  );
create policy "team writes banners" on public.banners for all to authenticated
  using (public.is_team()) with check (public.is_team());

-- orders: customer sees own, delivery sees assigned, team sees all; only team updates
create policy "read own or assigned orders" on public.orders for select to authenticated
  using (customer_id = (select auth.uid()) or assigned_to = (select auth.uid()) or public.is_team());
create policy "team updates orders" on public.orders for update to authenticated
  using (public.is_team()) with check (public.is_team());

create policy "read items of visible orders" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

create policy "team reads payments" on public.payments for select to authenticated
  using (public.is_team());

create policy "read events of visible orders" on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));

-- reviews: public reads approved; anyone submits pending; team moderates
create policy "read approved reviews" on public.reviews for select to anon, authenticated
  using (status = 'approved' or public.is_team());
create policy "submit pending review" on public.reviews for insert to anon, authenticated
  with check (status = 'pending');
create policy "team moderates reviews" on public.reviews for update to authenticated
  using (public.is_team()) with check (public.is_team());
create policy "owner deletes reviews" on public.reviews for delete to authenticated
  using (public.has_role('owner'));

-- leads: anyone submits; team reads and marks handled
create policy "submit lead" on public.leads for insert to anon, authenticated
  with check (handled = false);
create policy "team reads leads" on public.leads for select to authenticated using (public.is_team());
create policy "team updates leads" on public.leads for update to authenticated
  using (public.is_team()) with check (public.is_team());

-- functions callable by signed-in users only
revoke execute on function public.delivery_set_status(uuid, public.order_status) from public, anon;
grant execute on function public.delivery_set_status(uuid, public.order_status) to authenticated;

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "public reads product images" on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images');
create policy "team uploads product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_team());
create policy "team updates product images" on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_team());
create policy "owner deletes product images" on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.has_role('owner'));
