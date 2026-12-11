begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'donor@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'other@example.com');

create function pg_temp.issues() returns text[] language sql as $$
  select public.eligibility_issues(p) from public.profiles p
  where id = 'aaaaaaaa-0000-0000-0000-000000000001';
$$;

-- Eligibility rules
select is(pg_temp.issues(), '{incomplete}'::text[], 'a blank profile is incomplete');

update public.profiles set blood_group = 'O+', date_of_birth = current_date - interval '30 years',
  weight_kg = 60, last_donated_at = current_date - 120
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is(pg_temp.issues(), '{}'::text[], 'a complete, rested adult donor is eligible');
select is(
  (select public.next_eligible_on(p) from public.profiles p where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  current_date - 30, 'next eligible date is 90 days after the last donation');

update public.profiles set date_of_birth = current_date - interval '17 years'
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is(pg_temp.issues(), '{age}'::text[], 'under 18 is not eligible');
update public.profiles set date_of_birth = current_date - interval '62 years'
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is(pg_temp.issues(), '{age}'::text[], 'over 60 is not eligible');
update public.profiles set date_of_birth = current_date - interval '30 years', weight_kg = 44
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is(pg_temp.issues(), '{weight}'::text[], 'under 45 kg is not eligible');
update public.profiles set weight_kg = 60, last_donated_at = current_date - 10
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is(pg_temp.issues(), '{recent_donation}'::text[], 'a donation in the last 90 days blocks eligibility');
update public.profiles set last_donated_at = current_date - 120, available = false
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select is(pg_temp.issues(), '{unavailable}'::text[], 'a donor who turned off availability is not eligible');
update public.profiles set available = true where id = 'aaaaaaaa-0000-0000-0000-000000000001';

-- KYC submission, acting as the donor
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok('select public.submit_kyc()', 'P0001', null, 'submitting without documents fails');
reset role;

insert into storage.objects (bucket_id, name) values
  ('kyc', 'aaaaaaaa-0000-0000-0000-000000000001/id-front'),
  ('kyc', 'aaaaaaaa-0000-0000-0000-000000000001/id-back'),
  ('kyc', 'aaaaaaaa-0000-0000-0000-000000000001/selfie'),
  ('kyc', 'aaaaaaaa-0000-0000-0000-000000000002/id-front');

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select is(public.submit_kyc(), 'pending'::public.kyc_status, 'submitting all three documents moves to pending');
select is(
  (select count(*)::int from storage.objects where bucket_id = 'kyc'), 3,
  'a user sees only their own KYC documents');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('kyc', 'aaaaaaaa-0000-0000-0000-000000000002/selfie')$$,
  '42501', null, 'a user cannot upload into someone else''s folder');
reset role;

-- Identity lock once an admin has verified the donor
update public.profiles set kyc_status = 'verified' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok(
  $$update public.profiles set blood_group = 'AB-' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'a verified donor cannot change their blood group');
select lives_ok(
  $$update public.profiles set weight_kg = 70, available = false where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'a verified donor can still update weight and availability');
select is(public.submit_kyc(), 'verified'::public.kyc_status, 'resubmitting after verification is a no-op');
reset role;

select * from finish();
rollback;
