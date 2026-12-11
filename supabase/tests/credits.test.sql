begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'host@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'donor@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'friend@example.com');
update public.profiles set kyc_status = 'verified', phone = '+9779800000001'
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
-- The host's verification credit is tested separately at the end.
delete from public.credits where reason = 'verification';
update public.profiles set full_name = 'Donor', blood_group = 'O+', date_of_birth = '1995-01-01', weight_kg = 70,
  home_location = 'SRID=4326;POINT(85.30 27.70)'
where id = 'aaaaaaaa-0000-0000-0000-000000000002';

-- Runs with the test owner's rights so it can read anyone's balance, not just the caller's.
create function pg_temp.balance(uid text) returns int language sql security definer as $$
  select coalesce(sum(amount), 0)::int from public.credits where user_id = uid::uuid
$$;

-- Donations: +30 once per 90 days.
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
insert into public.donations (donated_on, place_type, place_name) values (current_date - 200, 'hospital', 'A');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000002'), 30, 'a logged donation earns 30');
insert into public.donations (donated_on, place_type, place_name) values (current_date - 150, 'hospital', 'B');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000002'), 30, 'a second donation within 90 days earns nothing');
delete from public.donations where place_name = 'A';
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000002'), 0, 'deleting the credited donation removes its credits');
select throws_ok($$insert into public.credits (user_id, amount, reason) values (auth.uid(), 1000, 'donation')$$,
  '42501', null, 'nobody can write credits directly');
reset role;
delete from public.donations;

-- Requests: accepting through a shared link pays the sharer; donating for it pays a bonus.
insert into public.blood_requests (id, requester_id, patient_name, blood_group, units, needed_by, hospital_name,
  hospital_location, urgency, requisition_path)
values ('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'P', 'A+', 2,
  now() + interval '1 day', 'Bir', 'SRID=4326;POINT(85.31 27.70)', 'urgent', 'aaaaaaaa-0000-0000-0000-000000000001/r.jpg');
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select public.accept_request('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000003');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000003'), 20, 'the sharer earns 20 when someone accepts');
insert into public.donations (donated_on, place_type, place_name, request_id)
values (current_date, 'hospital', 'Bir', 'bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000002'), 30, 'logging a request donation alone earns the usual 30');
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select public.confirm_donation('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000002'), 80, 'the family confirming the donation adds the 50 bonus');
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select throws_ok($$select public.confirm_donation('bbbbbbbb-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000002')$$,
  '42501', null, 'a donor cannot confirm their own donation');
select public.release_request('bbbbbbbb-0000-0000-0000-000000000001');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000003'), 0, 'releasing the request takes the referral back');
reset role;

-- Drives: +5 to join, +10 to the organiser, +5 to the sharer; leaving or cancelling undoes it.
insert into public.events (id, host_id, title, starts_at, ends_at, venue, venue_location)
values ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 'Camp',
  now() + interval '1 day', now() + interval '1 day 4 hours', 'Hall', 'SRID=4326;POINT(85.31 27.70)');
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000003", "role": "authenticated"}';
insert into public.event_attendees (event_id) values ('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000003'), 5, 'joining a drive earns 5');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000001'), 10, 'the organiser earns 10 per person who joins');
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
insert into public.event_attendees (event_id, referred_by)
values ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000003');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000003'), 10, 'a drive share link that brings someone earns 5');
delete from public.event_attendees where user_id = 'aaaaaaaa-0000-0000-0000-000000000002';
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000001'), 10, 'leaving a drive takes the organiser credit back');
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
insert into public.event_attendees (event_id) values ('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000001'), 10, 'the organiser joining their own drive earns nothing');
select public.cancel_event('cccccccc-0000-0000-0000-000000000001');
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000001'), 0, 'a cancelled drive earns nothing');
reset role;

-- Verification: +50 once, taken back if revoked.
update public.profiles set kyc_status = 'verified' where id = 'aaaaaaaa-0000-0000-0000-000000000003';
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000003'), 50, 'identity verification earns 50');
update public.profiles set kyc_status = 'rejected' where id = 'aaaaaaaa-0000-0000-0000-000000000003';
select is(pg_temp.balance('aaaaaaaa-0000-0000-0000-000000000003'), 0, 'revoking verification takes it back');

select * from finish();
rollback;
