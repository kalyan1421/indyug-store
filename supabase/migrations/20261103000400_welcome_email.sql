-- Welcome email on an account's first sign-in (auth/callback claims welcomed_at once, then sends).
-- Accounts that already exist count as welcomed, so nobody gets a welcome for an old account.
alter table public.profiles add column welcomed_at timestamptz;
update public.profiles set welcomed_at = created_at;
