-- Offer and update emails (opt-in only) + status emails to the customer.
-- Consent lives on the profile: off by default, set by the customer (checkout box or account page), with the time it was given.
-- Every marketing email carries a one-click unsubscribe link keyed by unsub_token (no sign-in needed).

alter table public.profiles
  add column marketing_opt_in boolean not null default false,
  add column marketing_opt_in_at timestamptz,
  add column unsub_token uuid not null default gen_random_uuid();
create unique index profiles_unsub_token_key on public.profiles (unsub_token);

-- Status emails (out for delivery, delivered) are claimed once per order and status.
alter table public.orders add column status_emails text[] not null default '{}';

-- Log of offer/update emails sent from the admin.
create table public.email_broadcasts (
  id bigint generated always as identity primary key,
  subject text not null check (length(subject) between 1 and 150),
  body text not null check (length(body) between 1 and 20000),
  cta_label text,
  cta_url text,
  recipients int not null default 0,
  sent int not null default 0,
  failed int not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
alter table public.email_broadcasts enable row level security;
create policy "owner reads broadcasts" on public.email_broadcasts for select to authenticated
  using (public.has_role('owner'));
-- writes go through the service role from the admin action (after its owner check)
revoke insert, update, delete on public.email_broadcasts from anon, authenticated;

-- Customers can change their own opt-in (the column-level grant keeps every other profile column as it was).
create or replace function public.set_marketing_opt_in(p_on boolean) returns void
language sql security definer set search_path = '' as $$
  update public.profiles
     set marketing_opt_in = p_on,
         marketing_opt_in_at = case when p_on then now() else null end
   where id = (select auth.uid());
$$;
revoke all on function public.set_marketing_opt_in(boolean) from public, anon;
grant execute on function public.set_marketing_opt_in(boolean) to authenticated;

-- One-click unsubscribe from an email link (anyone holding the token). Returns whether a profile matched.
create or replace function public.unsubscribe_marketing(p_token uuid) returns boolean
language sql security definer set search_path = '' as $$
  with u as (
    update public.profiles set marketing_opt_in = false, marketing_opt_in_at = null
     where unsub_token = p_token
    returning 1
  ) select exists (select 1 from u);
$$;
revoke all on function public.unsubscribe_marketing(uuid) from public;
grant execute on function public.unsubscribe_marketing(uuid) to anon, authenticated;

-- Who gets an offer email: opted-in customers with an email. Service role only (called after the owner check).
create or replace function public.marketing_recipients()
returns table (email text, full_name text, unsub_token uuid)
language sql stable security definer set search_path = '' as $$
  select u.email::text, p.full_name, p.unsub_token
    from public.profiles p
    join auth.users u on u.id = p.id
   where p.marketing_opt_in and u.email is not null and u.email <> ''
   order by p.created_at;
$$;
revoke all on function public.marketing_recipients() from public, anon, authenticated;
grant execute on function public.marketing_recipients() to service_role;
