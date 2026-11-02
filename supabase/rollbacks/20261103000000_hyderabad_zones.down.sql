-- Undo 20261103000000_hyderabad_zones: remove the ring 3 and 4 areas (rings 1–2 were never touched).
delete from public.zones where ring in (3, 4);
