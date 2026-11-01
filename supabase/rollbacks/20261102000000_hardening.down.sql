-- Reverses 20261102000000_hardening.sql. Not run by `supabase db push`; apply by hand if needed.
alter default privileges in schema public grant truncate, references, trigger on tables to anon, authenticated;
alter default privileges in schema public grant insert, update, delete on tables to anon;

grant truncate, references, trigger on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to anon;

drop function if exists public.rate_limit_hit(text, int, int);
drop table if exists public.rate_limits;
