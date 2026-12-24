-- Reverses 20261223000250_unpaid_orders.sql. Not run by `supabase db push`; apply by hand if needed.
-- Then re-apply record_payment from 20261104000000_launch_fixes.sql (section 2). Until that is done the newer
-- record_payment stays in place, which is harmless: without the switch, no new COD order has a Razorpay order.
-- Orders already switched stay as they are: they are ordinary COD orders.
drop function if exists public.admin_switch_to_cod(uuid, text);
drop function if exists public.switch_order_to_cod(uuid, text);
drop function if exists public.replace_pending_order(uuid, uuid);
