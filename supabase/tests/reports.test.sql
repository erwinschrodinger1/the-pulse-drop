begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'family@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'donor@example.com');
update public.profiles set kyc_status = 'verified', phone = '+9779800000001'
where id = 'aaaaaaaa-0000-0000-0000-000000000001';

insert into public.blood_requests (requester_id, patient_name, blood_group, units, needed_by, hospital_name,
  hospital_location, urgency, requisition_path)
values ('aaaaaaaa-0000-0000-0000-000000000001', 'Patient', 'A+', 1, now() + interval '1 day', 'Test Hospital',
  'SRID=4326;POINT(85.31 27.70)', 'urgent', 'aaaaaaaa-0000-0000-0000-000000000001/r.jpg');

create function pg_temp.rid() returns uuid language sql as $$
  select id from public.blood_requests where hospital_name = 'Test Hospital'
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select lives_ok($$insert into public.reports (request_id, reason) values (pg_temp.rid(), 'spam')$$,
  'a user can report someone else''s request');
select throws_ok($$insert into public.reports (request_id, reason) values (pg_temp.rid(), 'fake')$$,
  '23505', null, 'the same user cannot report it twice');
select throws_ok($$insert into public.reports (reason) values ('spam')$$,
  '42501', null, 'a report needs a request or a drive');

set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok($$insert into public.reports (request_id, reason) values (pg_temp.rid(), 'spam')$$,
  '42501', null, 'nobody can report their own request');
select is((select count(*)::int from public.reports), 0, 'reporters are not visible to the person reported');
reset role;

select * from finish();
rollback;
