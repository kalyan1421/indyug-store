-- INDYUG has no 200 ml pack (Kalyan, 4 Dec 2026). Packs are 50 ml, 500 ml, 1 L, 5 L and 15 L.
-- Hide any 200 ml rows instead of deleting them, so past orders that point at them keep working.
-- The enum value stays for the same reason; the admin no longer offers it for new packs.
update public.variants set active = false where size = '200ml';
