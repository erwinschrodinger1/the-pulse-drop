-- Demo data for the hosted project (store screenshots and demos). Every demo account uses a
-- demo.*@thepulsedrop.nirjalbhurtel.com.np email, so demo-cleanup.sql removes all of it.
-- __DEMO_PASSWORD__ is replaced at run time; never commit a real password here.
-- Phone numbers use the unallocated +977 970 range so no real person gets called.
--
-- Requests and drives are inserted with triggers paused and every alert ring pre-recorded,
-- so neither the insert nor the 5-minute ring expansion pushes to real people's phones.

begin;

-- Accounts ----------------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
)
select '00000000-0000-0000-0000-000000000000', id::uuid, 'authenticated', 'authenticated', email,
  extensions.crypt('__DEMO_PASSWORD__', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}',
  jsonb_build_object('full_name', name, 'accepted_terms', true), now() - interval '120 days', now(),
  '', '', '', ''
from (values
  ('de000000-0000-4000-8000-000000000001', 'demo.donor@thepulsedrop.nirjalbhurtel.com.np', 'Aarav Karki'),
  ('de000000-0000-4000-8000-000000000002', 'demo.family1@thepulsedrop.nirjalbhurtel.com.np', 'Sunita Sharma'),
  ('de000000-0000-4000-8000-000000000003', 'demo.family2@thepulsedrop.nirjalbhurtel.com.np', 'Bikash Tamang'),
  ('de000000-0000-4000-8000-000000000004', 'demo.organiser@thepulsedrop.nirjalbhurtel.com.np', 'Thamel Youth Club'),
  ('de000000-0000-4000-8000-000000000005', 'demo.donor2@thepulsedrop.nirjalbhurtel.com.np', 'Priya Maharjan'),
  ('de000000-0000-4000-8000-000000000006', 'demo.donor3@thepulsedrop.nirjalbhurtel.com.np', 'Suman Adhikari'),
  ('de000000-0000-4000-8000-000000000007', 'demo.donor4@thepulsedrop.nirjalbhurtel.com.np', 'Anjali Rai'),
  ('de000000-0000-4000-8000-000000000008', 'demo.donor5@thepulsedrop.nirjalbhurtel.com.np', 'Rohan Shrestha')
) as u (id, email, name);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email like 'demo.%@thepulsedrop.nirjalbhurtel.com.np';

-- Profiles (created by the sign-up trigger): identity first, then verification, which locks it.
update public.profiles p set
  phone = d.phone, blood_group = d.grp::public.blood_group, date_of_birth = d.dob::date,
  weight_kg = d.kg,
  home_location = extensions.st_setsrid(extensions.st_makepoint(d.lng, d.lat), 4326)::extensions.geography
from (values
  ('de000000-0000-4000-8000-000000000001', '+9779700000001', 'O+', '1996-04-18', 70, 85.2814, 27.6933),
  ('de000000-0000-4000-8000-000000000002', '+9779700000002', 'A+', '1984-09-02', 58, 85.3240, 27.7090),
  ('de000000-0000-4000-8000-000000000003', '+9779700000003', 'B+', '1990-01-25', 66, 85.3420, 27.6870),
  ('de000000-0000-4000-8000-000000000004', '+9779700000004', 'O+', '1993-07-11', 72, 85.3100, 27.7150),
  ('de000000-0000-4000-8000-000000000005', '+9779700000005', 'A+', '1999-11-30', 54, 85.3000, 27.6800),
  ('de000000-0000-4000-8000-000000000006', '+9779700000006', 'B+', '1988-05-14', 75, 85.3300, 27.7300),
  ('de000000-0000-4000-8000-000000000007', '+9779700000007', 'O-', '1997-02-08', 52, 85.3150, 27.6650),
  ('de000000-0000-4000-8000-000000000008', '+9779700000008', 'AB+', '1994-12-21', 80, 85.3500, 27.7000)
) as d (id, phone, grp, dob, kg, lng, lat)
where p.id = d.id::uuid;

update public.profiles set kyc_status = 'verified'
where id in (
  'de000000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000002',
  'de000000-0000-4000-8000-000000000003', 'de000000-0000-4000-8000-000000000004',
  'de000000-0000-4000-8000-000000000005', 'de000000-0000-4000-8000-000000000006'
);

-- Donation history (credits and last_donated_at follow from the triggers), spaced >= 3 months.
insert into public.donations (donor_id, donated_on, place_type, place_name)
select d.id::uuid, d.on_::date, d.place::public.donation_place, d.name
from (values
  ('de000000-0000-4000-8000-000000000001', '2025-12-02', 'hospital', 'Bir Hospital'),
  ('de000000-0000-4000-8000-000000000001', '2026-04-10', 'blood_drive', 'Thamel Youth Club Blood Camp'),
  ('de000000-0000-4000-8000-000000000001', '2026-09-08', 'hospital', 'Civil Service Hospital'),
  ('de000000-0000-4000-8000-000000000005', '2026-01-15', 'blood_bank', 'Central Blood Bank'),
  ('de000000-0000-4000-8000-000000000005', '2026-06-20', 'hospital', 'Patan Hospital'),
  ('de000000-0000-4000-8000-000000000005', '2026-10-28', 'blood_drive', 'Patan Winter Blood Drive'),
  ('de000000-0000-4000-8000-000000000006', '2026-03-03', 'hospital', 'Teaching Hospital'),
  ('de000000-0000-4000-8000-000000000006', '2026-08-19', 'blood_bank', 'Central Blood Bank'),
  ('de000000-0000-4000-8000-000000000007', '2026-07-01', 'hospital', 'Bir Hospital'),
  ('de000000-0000-4000-8000-000000000008', '2026-05-05', 'blood_drive', 'KU Student Blood Camp')
) as d (id, on_, place, name);

-- Requests and drives: no alerts to anyone ---------------------------------------------------
set local session_replication_role = replica;

insert into public.blood_requests (id, requester_id, patient_name, blood_group, units, needed_by,
  hospital_name, hospital_address, hospital_location, urgency, requisition_path, status, created_at)
select r.id::uuid, r.requester::uuid, r.patient, r.grp::public.blood_group, r.units, now() + r.due,
  r.hospital, r.address, extensions.st_setsrid(extensions.st_makepoint(r.lng, r.lat), 4326)::extensions.geography,
  r.urgency::public.request_urgency, r.requester || '/sample.jpg', 'approved', now() - r.age
from (values
  ('de100000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000002', 'Hari Prasad Sharma', 'A+', 2, interval '6 hours', 'Bir Hospital', 'Kanti Path, Kathmandu', 85.3134, 27.7046, 'critical', interval '40 minutes'),
  ('de100000-0000-4000-8000-000000000002', 'de000000-0000-4000-8000-000000000002', 'Maya Gurung', 'O+', 1, interval '1 day', 'Civil Service Hospital', 'Minbhawan, Kathmandu', 85.3383, 27.6866, 'urgent', interval '3 hours'),
  ('de100000-0000-4000-8000-000000000003', 'de000000-0000-4000-8000-000000000003', 'Ram Bahadur Thapa', 'B-', 3, interval '4 days', 'Patan Hospital', 'Lagankhel, Lalitpur', 85.3188, 27.6683, 'planned', interval '1 day'),
  ('de100000-0000-4000-8000-000000000004', 'de000000-0000-4000-8000-000000000003', 'Gita Shrestha', 'AB+', 1, interval '2 days', 'Teaching Hospital', 'Maharajgunj, Kathmandu', 85.3330, 27.7360, 'urgent', interval '5 hours'),
  ('de100000-0000-4000-8000-000000000005', 'de000000-0000-4000-8000-000000000002', 'Kamala Devi Poudel', 'O-', 2, interval '12 hours', 'Kathmandu Model Hospital', 'Pradarshani Marg, Kathmandu', 85.3205, 27.7020, 'critical', interval '1 hour'),
  ('de100000-0000-4000-8000-000000000006', 'de000000-0000-4000-8000-000000000003', 'Nabin Lama', 'O+', 1, interval '3 days', 'Kist Medical College', 'Imadol, Lalitpur', 85.3420, 27.6600, 'planned', interval '2 days')
) as r (id, requester, patient, grp, units, due, hospital, address, lng, lat, urgency, age);

-- Every ring counts as already alerted, so the ring expansion job skips these requests.
insert into public.request_alerts (request_id, ring_km)
select r.id, ring from public.blood_requests r, unnest(array[5, 10, 15, 20, 30]) ring
where r.id::text like 'de100000-%';

insert into public.events (id, host_id, title, about, starts_at, ends_at, venue, venue_address, venue_location, goal, status)
select e.id::uuid, 'de000000-0000-4000-8000-000000000004', e.title, e.about,
  (date_trunc('day', now() at time zone 'Asia/Kathmandu') + e.start_in) at time zone 'Asia/Kathmandu',
  (date_trunc('day', now() at time zone 'Asia/Kathmandu') + e.start_in + e.duration) at time zone 'Asia/Kathmandu',
  e.venue, e.address, extensions.st_setsrid(extensions.st_makepoint(e.lng, e.lat), 4326)::extensions.geography,
  e.goal, 'approved'
from (values
  ('de200000-0000-4000-8000-000000000001', 'Thamel Youth Club Blood Camp', 'Our yearly camp in the heart of the city. Eat well, sleep well and bring an ID.',
    interval '3 days 10 hours', interval '6 hours', 'Basantapur Durbar Square', 'Basantapur, Kathmandu', 85.3070, 27.7042, 100),
  ('de200000-0000-4000-8000-000000000002', 'Students Give Blood Day', 'College students and teachers giving together before the winter shortage.',
    interval '9 days 9 hours', interval '5 hours', 'Exhibition Road Hall', 'Exhibition Road, Kathmandu', 85.3180, 27.7000, 60),
  ('de200000-0000-4000-8000-000000000003', 'Patan Winter Blood Drive', 'Give before the winter shortages. Snacks and tea for every donor.',
    interval '17 days 10 hours', interval '5 hours', 'Patan Community Hall', 'Lalitpur', 85.3240, 27.6710, 80)
) as e (id, title, about, start_in, duration, venue, address, lng, lat, goal);

set local session_replication_role = origin;

-- People going to drives (demo accounts only, so day-before reminders reach no one real).
insert into public.event_attendees (event_id, user_id)
select e::uuid, u::uuid from (values
  ('de200000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000001'),
  ('de200000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000005'),
  ('de200000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000006'),
  ('de200000-0000-4000-8000-000000000001', 'de000000-0000-4000-8000-000000000007'),
  ('de200000-0000-4000-8000-000000000002', 'de000000-0000-4000-8000-000000000008'),
  ('de200000-0000-4000-8000-000000000003', 'de000000-0000-4000-8000-000000000005')
) as a (e, u);

-- The demo donor accepted Maya Gurung's O+ request, so contacts and "upcoming" show.
insert into public.request_donors (request_id, donor_id)
values ('de100000-0000-4000-8000-000000000002', 'de000000-0000-4000-8000-000000000001');

-- Label everything as demo, so real people on the hosted project don't mistake it for real
-- requests and drives. Triggers paused so the renames alert no one.
set local session_replication_role = replica;

update public.profiles set full_name = '[Demo] ' || full_name
  where id::text like 'de000000-%' and full_name not like '[Demo]%';
update auth.users set raw_user_meta_data = raw_user_meta_data || jsonb_build_object('full_name', '[Demo] ' || (raw_user_meta_data->>'full_name'))
  where id::text like 'de000000-%' and raw_user_meta_data->>'full_name' not like '[Demo]%';
update public.blood_requests set patient_name = '[Demo] ' || patient_name
  where id::text like 'de100000-%' and patient_name not like '[Demo]%';
update public.events set title = '[Demo] ' || title
  where id::text like 'de200000-%' and title not like '[Demo]%';
update public.donations set place_name = '[Demo] ' || place_name
  where donor_id::text like 'de000000-%' and place_name not like '[Demo]%';

set local session_replication_role = origin;

commit;
