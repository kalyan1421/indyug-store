-- Claiming guest orders by a confirmed email (email-link and Google accounts). Runs in a transaction and rolls back.
begin;

update public.variants set price_paise = 38000, mrp_paise = 42500, stock = null, active = true
where size = '1l' and product_id = (select id from public.products where slug = 'groundnut-oil');

create function pg_temp.as_user(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
end $$;
create function pg_temp.reset_user() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;
create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', label; end if;
  raise notice 'ok  %', label;
end $$;

-- D: confirmed email. E: same address typed at checkout by someone else, but E's email is not confirmed.
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000d1', 'lakshmi@example.com', now()),
  ('00000000-0000-0000-0000-0000000000e1', 'ravi@example.com', null);

select public.create_order(jsonb_build_object(
  'name', 'Guest', 'phone', '+919800000072', 'email', em, 'address', 'Flat 2, Road 4', 'pincode', '500074',
  'subtotal_paise', 38000, 'bundle_discount_paise', 0, 'coupon_discount_paise', 0, 'delivery_fee_paise', 0, 'total_paise', 38000,
  'payment_method', 'cod', 'items', jsonb_build_array(jsonb_build_object('slug', 'groundnut-oil', 'size', '1l', 'qty', 1, 'unit_paise', 38000))))
from (values ('Lakshmi@Example.com'), ('ravi@example.com'), (null)) v(em);

select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1');
select pg_temp.expect('unconfirmed email claims nothing', (select public.claim_guest_orders() = 0));

select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.expect('confirmed email claims its order, ignoring case', (select public.claim_guest_orders() = 1));
select pg_temp.expect('D sees exactly that order', (select count(*) = 1 from public.orders));
select pg_temp.expect('claiming again finds nothing new', (select public.claim_guest_orders() = 0));

select pg_temp.reset_user();
select pg_temp.expect('orders without that email untouched',
  (select count(*) = 2 from public.orders where phone = '+919800000072' and customer_id is null));

rollback;
