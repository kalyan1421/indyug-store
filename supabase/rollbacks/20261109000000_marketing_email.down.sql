drop function if exists public.marketing_recipients();
drop function if exists public.unsubscribe_marketing(uuid);
drop function if exists public.set_marketing_opt_in(boolean);
drop table if exists public.email_broadcasts;
alter table public.orders drop column if exists status_emails;
drop index if exists public.profiles_unsub_token_key;
alter table public.profiles drop column if exists unsub_token, drop column if exists marketing_opt_in_at, drop column if exists marketing_opt_in;
