-- Hardening round 1.
-- 1. A small fixed-window rate limiter the server calls (checkout, leads, reviews, geocode).
-- 2. Strip table privileges the public roles never use. RLS still decides rows, but TRUNCATE, REFERENCES and
--    TRIGGER are not covered by RLS, and anon should hold no write access beyond the two public forms.
-- Rollback: supabase/rollbacks/20261102000000_hardening.down.sql

create table public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limits enable row level security; -- no policies: only the service role touches it
revoke all on public.rate_limits from anon, authenticated;

-- Counts one hit for p_key in the current window; true while the key is still within p_max.
create function public.rate_limit_hit(p_key text, p_max int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_window timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_hits int;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (left(p_key, 200), v_window, 1)
  on conflict (key, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;

  -- housekeeping: old windows are useless
  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_max;
end $$;
revoke all on function public.rate_limit_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, int, int) to service_role;

-- Privileges. Shoppers only read the catalogue and submit the lead and review forms.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;
grant insert on public.leads, public.reviews to anon;

-- Tables created later start without the extra privileges too.
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;
alter default privileges in schema public revoke insert, update, delete on tables from anon;
