-- Reverses 20261104000000_launch_fixes.sql. Not run by `supabase db push`; apply by hand if needed.
-- Re-apply the previous function bodies from 20261029000000_orders.sql (commit_order, record_payment) and
-- 20261031000000_admin.sql (admin_set_status) after running this.
drop trigger if exists orders_first_order_coupon on public.orders;
drop function if exists public.check_first_order_coupon();
alter table public.coupons drop column if exists first_order_only;
alter table public.orders drop column if exists stock_taken;

grant insert on public.leads, public.reviews to anon, authenticated;
create policy "submit pending review" on public.reviews for insert to anon, authenticated
  with check (status = 'pending');
create policy "submit lead" on public.leads for insert to anon, authenticated
  with check (handled = false);
