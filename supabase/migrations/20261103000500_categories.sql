-- Shop categories, managed in the admin (Admin → Categories). A product can sit in several (an oil for cooking
-- and for hair). products.use stays: it says how an oil is used (it drives "Can I fry with it?"), while categories
-- are what the shop filters show. Seeded from the three filters the shop had, so nothing moves.

create table public.categories (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) between 1 and 40),
  name_te text,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.product_categories (
  product_id bigint not null references public.products (id) on delete cascade,
  category_id bigint not null references public.categories (id) on delete cascade,
  primary key (product_id, category_id)
);
create index product_categories_category_idx on public.product_categories (category_id);

alter table public.categories enable row level security;
alter table public.product_categories enable row level security;

create policy "read active categories" on public.categories for select to anon, authenticated
  using (active or public.is_team());
create policy "owner writes categories" on public.categories for all to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));

create policy "read product categories" on public.product_categories for select to anon, authenticated using (true);
create policy "owner writes product categories" on public.product_categories for all to authenticated
  using (public.has_role('owner')) with check (public.has_role('owner'));

insert into public.categories (slug, name, name_te, sort) values
  ('cooking', 'Cooking', 'వంటకు', 1),
  ('hair-skin', 'Hair & skin', 'జుట్టు & చర్మం', 2),
  ('specialty', 'Specialty', 'ప్రత్యేకం', 3);

insert into public.product_categories (product_id, category_id)
select p.id, c.id
from public.products p
join public.categories c
  on (c.slug = 'cooking' and p.use in ('cooking', 'both'))
  or (c.slug = 'hair-skin' and p.use in ('care', 'both'))
  or (c.slug = 'specialty' and p.use = 'specialty');
