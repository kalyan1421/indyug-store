-- Free delivery from 5 litres of oil, alongside the existing amount threshold (₹999): whichever comes first.
-- The rule itself lives in src/lib/pricing.ts (deliveryIsFree), shared by cart, checkout and order creation.
alter table public.settings
  add column free_delivery_min_ml int not null default 5000 check (free_delivery_min_ml > 0);
