-- Final prices (Kalyan + Satish, 5 Dec 2026) and hero order for databases that already exist.
-- 1 L = Special Price; other packs = MRP less 10 percent, rounded down, until Satish gives their special prices.
-- Order: Groundnut, Coconut, Mustard, Safflower, Sesame, Castor, then the "Coming soon" oils.
-- Only touches packs that are already on sale; nothing is switched on or off here.
with live (slug, size, price_paise, mrp_paise) as (values
  ('groundnut-oil', '500ml', 22400, 24900),
  ('groundnut-oil', '1l', 38000, 48900),
  ('groundnut-oil', '5l', 220400, 244900),
  ('coconut-oil', '500ml', 44900, 49900),
  ('coconut-oil', '1l', 80000, 99900),
  ('coconut-oil', '5l', 449900, 499900),
  ('mustard-oil', '500ml', 29600, 32900),
  ('mustard-oil', '1l', 45000, 64900),
  ('mustard-oil', '5l', 292400, 324900),
  ('safflower-oil', '500ml', 26900, 29900),
  ('safflower-oil', '1l', 46000, 58900),
  ('safflower-oil', '5l', 265400, 294900),
  ('sesame-oil', '500ml', 35900, 39900),
  ('sesame-oil', '1l', 58000, 79900),
  ('sesame-oil', '5l', 359900, 399900),
  ('castor-oil', '500ml', 47600, 52900),
  ('castor-oil', '1l', 89900, 99900)
)
update public.variants v
set price_paise = l.price_paise, mrp_paise = l.mrp_paise
from live l join public.products p on p.slug = l.slug
where v.product_id = p.id and v.size = l.size::public.pack_size;

update public.products p set sort = o.sort
from (values
  ('groundnut-oil', 0),
  ('coconut-oil', 1),
  ('mustard-oil', 2),
  ('safflower-oil', 3),
  ('sesame-oil', 4),
  ('castor-oil', 5),
  ('niger-oil', 6),
  ('flaxseed-oil', 7),
  ('kalonji-oil', 8),
  ('badam-oil', 9)
) as o (slug, sort)
where p.slug = o.slug;
