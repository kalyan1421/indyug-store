-- Live packs and prices for databases that already exist (seed.sql only runs on `db reset`).
-- Satish, 4 Dec 2026: packs on the site are 500 ml / 1 L / 5 L (no 200 ml), price = MRP less 12 percent.
-- Idempotent: upserts the priced packs, then hides every other pack of these oils.
-- Products added in the admin (other slugs) are left alone. Regenerate from catalog.seed.json if data.py changes.
with live (slug, size, price_paise, mrp_paise, image_path) as (values
  ('groundnut-oil', '500ml', 21900, 24900, '/products/groundnut-oil.webp'),
  ('groundnut-oil', '1l', 43000, 48900, '/products/groundnut-oil.webp'),
  ('groundnut-oil', '5l', 215500, 244900, '/products/groundnut-oil-5l.webp'),
  ('sesame-oil', '500ml', 35100, 39900, '/products/sesame-oil.webp'),
  ('sesame-oil', '1l', 70300, 79900, '/products/sesame-oil.webp'),
  ('sesame-oil', '5l', 351900, 399900, '/products/sesame-oil-5l.webp'),
  ('safflower-oil', '500ml', 26300, 29900, '/products/safflower-oil.webp'),
  ('safflower-oil', '1l', 51800, 58900, '/products/safflower-oil.webp'),
  ('safflower-oil', '5l', 259500, 294900, '/products/safflower-oil-5l.webp'),
  ('mustard-oil', '500ml', 28900, 32900, '/products/mustard-oil.webp'),
  ('mustard-oil', '1l', 57100, 64900, '/products/mustard-oil.webp'),
  ('mustard-oil', '5l', 285900, 324900, '/products/mustard-oil-5l.webp'),
  ('coconut-oil', '500ml', 43900, 49900, '/products/coconut-oil.webp'),
  ('coconut-oil', '1l', 87900, 99900, '/products/coconut-oil.webp'),
  ('coconut-oil', '5l', 439900, 499900, '/products/coconut-oil-5l.webp'),
  ('castor-oil', '500ml', 46500, 52900, '/products/castor-oil.webp'),
  ('castor-oil', '1l', 87900, 99900, '/products/castor-oil.webp')
)
insert into public.variants (product_id, size, price_paise, mrp_paise, image_path, active)
select p.id, l.size::public.pack_size, l.price_paise, l.mrp_paise, l.image_path, true
from live l join public.products p on p.slug = l.slug
on conflict (product_id, size) do update
  set price_paise = excluded.price_paise, mrp_paise = excluded.mrp_paise,
      image_path = coalesce(public.variants.image_path, excluded.image_path), active = true;

update public.variants v set active = false
from public.products p
where v.product_id = p.id
  and p.slug in ('groundnut-oil', 'sesame-oil', 'safflower-oil', 'mustard-oil', 'coconut-oil', 'niger-oil', 'flaxseed-oil', 'kalonji-oil', 'badam-oil', 'castor-oil')
  and (p.slug, v.size::text) not in (
    ('groundnut-oil', '500ml'),
    ('groundnut-oil', '1l'),
    ('groundnut-oil', '5l'),
    ('sesame-oil', '500ml'),
    ('sesame-oil', '1l'),
    ('sesame-oil', '5l'),
    ('safflower-oil', '500ml'),
    ('safflower-oil', '1l'),
    ('safflower-oil', '5l'),
    ('mustard-oil', '500ml'),
    ('mustard-oil', '1l'),
    ('mustard-oil', '5l'),
    ('coconut-oil', '500ml'),
    ('coconut-oil', '1l'),
    ('coconut-oil', '5l'),
    ('castor-oil', '500ml'),
    ('castor-oil', '1l')
  );
