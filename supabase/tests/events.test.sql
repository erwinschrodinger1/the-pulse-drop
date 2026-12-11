begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'host@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'donor@example.com');
update public.profiles set home_location = 'SRID=4326;POINT(85.30 27.70)'
where id = 'aaaaaaaa-0000-0000-0000-000000000002';

create function pg_temp.host() returns void language sql as $$
  insert into public.events (title, starts_at, ends_at, venue, venue_location, goal)
  values ('Camp', now() + interval '1 day', now() + interval '1 day 6 hours', 'Basantapur',
    'SRID=4326;POINT(85.307 27.704)', 2);
$$;
create function pg_temp.eid() returns uuid language sql as $$ select id from public.events where title = 'Camp' $$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select throws_ok('select pg_temp.host()', '42501', null, 'an unverified user cannot host');
reset role;

update public.profiles set kyc_status = 'verified' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';
select lives_ok('select pg_temp.host()', 'a verified user can host');
select throws_ok(
  $$insert into public.events (title, starts_at, ends_at, venue, venue_location)
    values ('Bad', now() + interval '2 days', now() + interval '1 day', 'X', 'SRID=4326;POINT(85.3 27.7)')$$,
  '23514', null, 'an event must end after it starts');

update public.events set title = 'Camp', goal = 50 where title = 'Camp';
select is((select goal from public.events where title = 'Camp'), 50::smallint, 'the host can edit their drive');
select throws_ok($$update public.events set status = 'approved' where title = 'Camp'$$, '42501', null,
  'the host cannot change the status');

set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
update public.events set title = 'Hijacked' where title = 'Camp';
select is((select title from public.events where id = pg_temp.eid()), 'Camp', 'others cannot edit the drive');
select is((select count(*)::int from public.nearby_events(30) where title = 'Camp'), 1, 'a nearby donor sees the event');
select ok((select e.km_away < 2 from public.events e where title = 'Camp'), 'about 1 km from home');
select is(
  (select title from public.events_by_distance(85.307, 27.704) limit 1), 'Camp',
  'all drives come nearest first from a point');
select lives_ok('insert into public.event_attendees (event_id) values (pg_temp.eid())', 'a donor can join');
select ok((select e.going and public.going_count(e) = 1 from public.events e where title = 'Camp'),
  'joining shows as going and counts');
select lives_ok('delete from public.event_attendees where event_id = pg_temp.eid()', 'a donor can leave');
reset role;

update public.events set ends_at = now() - interval '1 minute', starts_at = now() - interval '1 hour';
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select throws_ok('insert into public.event_attendees (event_id) values (pg_temp.eid())', '42501', null,
  'nobody can join an event that has ended');
reset role;

select * from finish();
rollback;
