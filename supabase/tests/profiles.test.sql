begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

-- Two users signing up; the trigger should create their profiles.
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'asha@example.com', '{"full_name": "Asha Gurung"}'),
  ('22222222-2222-2222-2222-222222222222', 'bikash@example.com', '{}');

select is(
  (select full_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Asha Gurung', 'sign-up creates a profile with the name from metadata');
select is(
  (select full_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  '', 'sign-up without a name still creates a profile');

-- Act as Asha.
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';

select is((select count(*)::int from public.profiles), 1, 'a user sees only their own profile');
select lives_ok(
  $$update public.profiles set full_name = 'Asha G', blood_group = 'O+', phone = '+9779800000001'
    where id = '11111111-1111-1111-1111-111111111111'$$,
  'a user can edit their own details');
select throws_ok(
  $$update public.profiles set kyc_status = 'verified' where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'a user cannot verify themselves');
select throws_ok(
  $$update public.profiles set is_admin = true where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'a user cannot make themselves admin');
select throws_ok(
  $$update public.profiles set last_donated_at = current_date where id = '11111111-1111-1111-1111-111111111111'$$,
  '42501', null, 'a user cannot rewrite their donation date');
select throws_ok(
  $$update public.profiles set phone = '9841000000' where id = '11111111-1111-1111-1111-111111111111'$$,
  '23514', null, 'phone numbers must be E.164');
select throws_ok(
  $$insert into public.profiles (id) values ('33333333-3333-3333-3333-333333333333')$$,
  '42501', null, 'a user cannot create profiles directly');

update public.profiles set full_name = 'hacked' where id = '22222222-2222-2222-2222-222222222222';
reset role;
select is(
  (select full_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  '', 'a user cannot edit someone else''s profile');

set local role anon;
select throws_ok('select * from public.profiles', '42501', null, 'signed-out visitors cannot read profiles');
reset role;

select * from finish();
rollback;
