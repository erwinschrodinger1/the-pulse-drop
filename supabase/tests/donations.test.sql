begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'donor@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'other@example.com');

create function pg_temp.last() returns date language sql as $$
  select last_donated_at from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001';
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';

insert into public.donations (donated_on, place_type, place_name)
values (current_date - 200, 'blood_drive', 'Camp'), (current_date - 10, 'hospital', 'Bir Hospital');
select is(pg_temp.last(), current_date - 10, 'last_donated_at follows the latest donation');
select ok(
  (select 'recent_donation' = any (public.eligibility_issues(p)) from public.profiles p
   where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  'a recent donation makes the donor wait');

delete from public.donations where place_name = 'Bir Hospital';
select is(pg_temp.last(), current_date - 200, 'deleting a donation falls back to the previous one');

select throws_ok(
  $$insert into public.donations (donated_on, place_type, place_name) values (current_date + 1, 'hospital', 'Future')$$,
  '23514', null, 'a donation cannot be in the future');

select throws_ok(
  $$insert into public.donations (donated_on, place_type, place_name, request_id)
    values (current_date, 'hospital', 'X', gen_random_uuid())$$,
  '42501', null, 'a donation can only link a request the donor accepted');

set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select is((select count(*)::int from public.donations), 0, 'donors only see their own donations');

reset role;
select * from finish();
rollback;
