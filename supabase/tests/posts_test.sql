-- Blog posts: drafts and scheduled posts stay private; the team writes. Runs in a transaction and rolls back.
begin;

create function pg_temp.as_user(p_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', p_uid::text, true);
end $$;
create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'FAIL: %', label; end if;
  raise notice 'ok  %', label;
end $$;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a7', 'staff-blog@example.com', now()),
  ('00000000-0000-0000-0000-0000000000b7', 'shopper-blog@example.com', now());
update public.profiles set role = 'staff' where id = '00000000-0000-0000-0000-0000000000a7';

insert into public.posts (slug, title, body, status, published_at) values
  ('draft-test', 'Draft test', 'x', 'draft', null),
  ('later-test', 'Scheduled test', 'x', 'published', now() + interval '1 day'),
  ('live-test', 'Live test', 'x', 'published', now() - interval '1 minute');

set local role anon;
select pg_temp.expect('anon sees live posts', exists (select 1 from public.posts where slug = 'live-test'));
select pg_temp.expect('anon never sees drafts', not exists (select 1 from public.posts where slug = 'draft-test'));
select pg_temp.expect('anon does not see scheduled posts early', not exists (select 1 from public.posts where slug = 'later-test'));
reset role;

select pg_temp.as_user('00000000-0000-0000-0000-0000000000b7');
select pg_temp.expect('a shopper sees no drafts either', not exists (select 1 from public.posts where slug = 'draft-test'));
update public.posts set title = 'Hacked' where slug = 'live-test';
select pg_temp.expect('a shopper cannot edit', (select title = 'Live test' from public.posts where slug = 'live-test'));

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a7');
select pg_temp.expect('staff sees drafts and scheduled posts', (select count(*) = 2 from public.posts where slug in ('draft-test', 'later-test')));
insert into public.posts (slug, title) values ('staff-test', 'Staff draft');
update public.posts set status = 'published', published_at = now() where slug = 'staff-test';
select pg_temp.expect('staff writes and publishes', (select status = 'published' from public.posts where slug = 'staff-test'));

rollback;
