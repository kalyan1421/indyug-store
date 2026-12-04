-- Packs and product kinds (Kalyan, 4 Dec 2026).
--
-- 1. INDYUG has no 200 ml pack. Oils come in 50 ml, 500 ml, 1 L, 5 L and 15 L.
--    Hide any 200 ml rows instead of deleting them, so past orders that point at them keep working.
--    The enum value stays for the same reason; the admin no longer offers it for new packs.
update public.variants set active = false where size = '200ml';

-- 2. The admin can add products that are not oils (ghee, podis, jaggery, soaps…) in their own categories.
--    They are sold by weight or by the piece, and are marked 'other' so the shop skips oil-only facts
--    ("Can I fry with it?", the pressing story). New enum values are not used in this migration.
alter type public.pack_size add value if not exists '100g';
alter type public.pack_size add value if not exists '250g';
alter type public.pack_size add value if not exists '500g';
alter type public.pack_size add value if not exists '1kg';
alter type public.pack_size add value if not exists '2kg';
alter type public.pack_size add value if not exists '5kg';
alter type public.pack_size add value if not exists '1pc';
alter type public.pack_size add value if not exists '3pc';
alter type public.pack_size add value if not exists '6pc';
alter type public.oil_use add value if not exists 'other';
