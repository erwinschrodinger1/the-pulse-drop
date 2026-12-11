begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

-- Pushes are queued in net.http_request_queue and only sent after commit; this test rolls back,
-- so nothing leaves the machine. Start from an empty queue.
delete from net.http_request_queue;
create function pg_temp.sent() returns text language sql as $$
  select coalesce(string_agg(convert_from(body, 'utf8'), ' '), '') from net.http_request_queue
$$;

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'family@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'near@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'far@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000004', 'nepali@example.com');
update public.profiles set kyc_status = 'verified', phone = '+9779800000001'
where id = 'aaaaaaaa-0000-0000-0000-000000000001';
-- Eligible O+ donors: one ~1 km from the hospital, one ~15 km away (alert distance 10 km),
-- and one nearby who uses the app in Nepali.
update public.profiles set full_name = 'Donor', blood_group = 'O+', date_of_birth = '1995-01-01',
  weight_kg = 70, home_location = 'SRID=4326;POINT(85.30 27.70)'
where id in ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000003',
  'aaaaaaaa-0000-0000-0000-000000000004');
update public.profiles set home_location = 'SRID=4326;POINT(85.46 27.70)'
where id = 'aaaaaaaa-0000-0000-0000-000000000003';
update public.profiles set language = 'ne' where id = 'aaaaaaaa-0000-0000-0000-000000000004';

insert into public.push_tokens (token, user_id, platform) values
  ('ExponentPushToken[family]', 'aaaaaaaa-0000-0000-0000-000000000001', 'android'),
  ('ExponentPushToken[near]', 'aaaaaaaa-0000-0000-0000-000000000002', 'android'),
  ('ExponentPushToken[far]', 'aaaaaaaa-0000-0000-0000-000000000003', 'android'),
  ('ExponentPushToken[nepali]', 'aaaaaaaa-0000-0000-0000-000000000004', 'android');

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
insert into public.blood_requests (patient_name, blood_group, units, needed_by, hospital_name,
  hospital_location, urgency, requisition_path)
values ('P', 'A+', 2, now() + interval '1 day', 'Test Hospital', 'SRID=4326;POINT(85.31 27.70)',
  'critical', 'aaaaaaaa-0000-0000-0000-000000000001/r.jpg');
reset role;

select ok(pg_temp.sent() like '%ExponentPushToken[near]%A+ blood needed near you%',
  'a new request alerts a compatible donor within 5 km');
select ok(pg_temp.sent() like '%नजिकै A+ रगत चाहियो%', 'Nepali users get the alert in Nepali');
select ok(pg_temp.sent() not like '%ExponentPushToken[family]%', 'the family is not alerted about their own request');
select ok(pg_temp.sent() not like '%ExponentPushToken[far]%', 'a donor 15 km away is not in the first ring');

-- Rings widen while the request is short of donors, but never past a donor's own distance.
delete from net.http_request_queue;
update public.request_alerts set sent_at = now() - interval '20 minutes';
select public.expand_request_alerts();
update public.request_alerts set sent_at = now() - interval '20 minutes';
select public.expand_request_alerts();
select is((select array_agg(ring_km order by ring_km) from public.request_alerts),
  array[5, 10, 15]::smallint[], 'rings widen every 15 minutes');
select ok(pg_temp.sent() not like '%ExponentPushToken[far]%', 'rings stop at the donor''s own alert distance');

-- Updates to the people involved.
delete from net.http_request_queue;
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select public.accept_request((select id from public.blood_requests where hospital_name = 'Test Hospital'));
reset role;
select ok(pg_temp.sent() like '%ExponentPushToken[family]%A donor is coming%', 'the family hears when a donor accepts');

delete from net.http_request_queue;
update public.profiles set kyc_status = 'verified' where id = 'aaaaaaaa-0000-0000-0000-000000000002';
select ok(pg_temp.sent() like '%ExponentPushToken[near]%verified%', 'verification results are sent');

delete from net.http_request_queue;
update public.profiles set notify_updates = false where id = 'aaaaaaaa-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select public.release_request((select id from public.blood_requests where hospital_name = 'Test Hospital'));
reset role;
select is(pg_temp.sent(), '', 'turning off updates stops them');

select * from finish();
rollback;
