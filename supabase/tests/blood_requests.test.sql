begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

-- Compatibility: the standard red-cell chart has 27 compatible donor/patient pairs.
select is(
  (select count(*)::int from unnest(enum_range(null::public.blood_group)) d,
     unnest(enum_range(null::public.blood_group)) p where public.can_donate(d, p)),
  27, 'the compatibility chart has 27 pairs');
select ok(public.can_donate('O-', 'AB+'), 'O- gives to everyone');
select ok(not public.can_donate('AB+', 'A+'), 'AB+ only gives to AB+');
select ok(not public.can_donate('A+', 'A-'), 'positive cannot give to negative');
select ok(public.can_donate('B-', 'AB+'), 'B- gives to AB+');

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'family@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'donor@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000003', 'far@example.com');

-- Family (unverified for now) and an eligible O+ donor 2 km away; another donor 50 km away.
update public.profiles set phone = '+9779800000001' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
update public.profiles set
  full_name = 'Donor', phone = '+97798000000' || right(id::text, 2), blood_group = 'O+', date_of_birth = '1995-01-01',
  weight_kg = 70, home_location = 'SRID=4326;POINT(85.30 27.70)'
where id in ('aaaaaaaa-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-000000000003');
update public.profiles set home_location = 'SRID=4326;POINT(85.80 27.70)'
where id = 'aaaaaaaa-0000-0000-0000-000000000003';

create function pg_temp.post() returns void language sql as $$
  insert into public.blood_requests (patient_name, blood_group, units, needed_by, hospital_name,
    hospital_location, urgency, requisition_path)
  values ('Patient', 'A+', 1, now() + interval '1 day', 'Bir Hospital',
    'SRID=4326;POINT(85.31 27.70)', 'critical', 'aaaaaaaa-0000-0000-0000-000000000001/req.jpg');
$$;
create function pg_temp.rid() returns uuid language sql as $$
  select id from public.blood_requests
  where requester_id = 'aaaaaaaa-0000-0000-0000-000000000001' and hospital_name = 'Bir Hospital'
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok('select pg_temp.post()', '42501', null, 'an unverified user cannot post a request');
reset role;

update public.profiles set kyc_status = 'verified' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select lives_ok('select pg_temp.post()', 'a verified user can post a request');
select is((select status from public.blood_requests where requester_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'approved'::public.request_status, 'new requests are live right away');

set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select is((select count(*)::int from public.nearby_requests(10) where requester_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1, 'a nearby donor sees the request');
select ok((select r.compatible and r.distance_km < 2 from public.blood_requests r where r.requester_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 'O+ is compatible with A+, about 1 km away');
select is((select count(*)::int from public.request_contacts(pg_temp.rid())), 0,
  'no contact details before accepting');
select lives_ok(
  $$select public.accept_request(pg_temp.rid(), 'aaaaaaaa-0000-0000-0000-000000000003')$$,
  'an eligible donor can accept through a shared link');
select is((select referred_by from public.request_donors where donor_id = 'aaaaaaaa-0000-0000-0000-000000000002'),
  'aaaaaaaa-0000-0000-0000-000000000003'::uuid, 'the accept records who shared the link');
select is((select phone from public.request_contacts(pg_temp.rid())), '+9779800000001',
  'after accepting, the donor sees the family''s phone');

set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000003", "role": "authenticated"}';
select is((select count(*)::int from public.nearby_requests(10) where requester_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0, 'a donor 50 km away does not see it within 10 km');
select throws_ok('select public.accept_request(pg_temp.rid())', 'P0001', null,
  'a full request cannot be accepted');

set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select is((select phone from public.request_contacts(pg_temp.rid())), '+9779800000002',
  'the family sees the donor who accepted');

set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select public.release_request(pg_temp.rid());
select public.accept_request(pg_temp.rid(), 'aaaaaaaa-0000-0000-0000-000000000002');
select is((select referred_by from public.request_donors where donor_id = 'aaaaaaaa-0000-0000-0000-000000000002'),
  null, 'a self-referral is not recorded');
select public.release_request(pg_temp.rid());
select is((select public.donor_count(r) from public.blood_requests r where r.requester_id = 'aaaaaaaa-0000-0000-0000-000000000001'), 0,
  'releasing frees the spot');
reset role;

-- Nearest-first list across all distances, from a given point or the caller's home (donor 3 lives far east).
insert into public.blood_requests (requester_id, patient_name, blood_group, units, needed_by, hospital_name,
  hospital_location, urgency, requisition_path)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'Far patient', 'O+', 1, now() + interval '1 day', 'Far Hospital',
  'SRID=4326;POINT(85.79 27.70)', 'planned', 'aaaaaaaa-0000-0000-0000-000000000001/far.jpg');
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000003", "role": "authenticated"}';
select is(
  (select hospital_name from public.requests_by_distance()
   where requester_id = 'aaaaaaaa-0000-0000-0000-000000000001' limit 1),
  'Far Hospital', 'without a point, the nearest to home comes first');
select is(
  (select hospital_name from public.requests_by_distance(85.31, 27.70)
   where requester_id = 'aaaaaaaa-0000-0000-0000-000000000001' limit 1),
  'Bir Hospital', 'with a point, the nearest to that point comes first');
reset role;

-- Follow-up by the family: edit, units floor, close as fulfilled.
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select public.accept_request(pg_temp.rid());
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select lives_ok($$update public.blood_requests set patient_name = 'Edited', urgency = 'planned' where id = pg_temp.rid()$$,
  'the family can edit a live request');
select throws_ok($$update public.blood_requests set units = 0 where id = pg_temp.rid()$$, null, null,
  'units cannot drop below the donors who accepted');
select throws_ok($$update public.blood_requests set blood_group = 'B+' where id = pg_temp.rid()$$, '42501', null,
  'the blood group cannot be changed');
select public.close_request(pg_temp.rid());
select is((select status from public.blood_requests where id = pg_temp.rid()), 'fulfilled'::public.request_status,
  'the family can close the request as fulfilled');
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000003", "role": "authenticated"}';
select is((select count(*)::int from public.requests_by_distance() where hospital_name = 'Bir Hospital' and requester_id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  0, 'a fulfilled request leaves the lists');
reset role;

select * from finish();
rollback;
