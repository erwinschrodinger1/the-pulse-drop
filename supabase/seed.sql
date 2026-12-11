-- Local development data only (applied by `supabase db reset`, never pushed to hosted).
-- Dev donor: donor@pulsedrop.test / pulsedrop-dev (the app signs in as this user in dev builds).

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values (
  '00000000-0000-0000-0000-000000000000', 'd0000000-0000-4000-8000-000000000001',
  'authenticated', 'authenticated', 'donor@pulsedrop.test',
  extensions.crypt('pulsedrop-dev', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}', '{"full_name": "Nirjal Bhurtel"}', now(), now(),
  '', '', '', ''
);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), 'd0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000001',
  '{"sub": "d0000000-0000-4000-8000-000000000001", "email": "donor@pulsedrop.test", "email_verified": true}',
  'email', now(), now(), now()
);

-- The sign-up trigger created the profile; fill in a realistic donor (Kalanki, Kathmandu).
update public.profiles set
  phone = '+9779841000000',
  blood_group = 'O+',
  date_of_birth = '1998-03-12',
  weight_kg = 68,
  home_location = extensions.st_setsrid(extensions.st_makepoint(85.2814, 27.6933), 4326)::extensions.geography
where id = 'd0000000-0000-4000-8000-000000000001';

-- Donation history; the trigger sets last_donated_at from the latest one.
insert into public.donations (donor_id, donated_on, place_type, place_name) values
  ('d0000000-0000-4000-8000-000000000001', '2026-06-20', 'blood_drive', 'Thamel Youth Club Blood Camp'),
  ('d0000000-0000-4000-8000-000000000001', '2026-10-04', 'hospital', 'Bir Hospital');

-- Dev family: a verified requester (family@pulsedrop.test / pulsedrop-dev) with requests near the dev donor.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, email_change, email_change_token_new, recovery_token
) values (
  '00000000-0000-0000-0000-000000000000', 'd0000000-0000-4000-8000-000000000002',
  'authenticated', 'authenticated', 'family@pulsedrop.test',
  extensions.crypt('pulsedrop-dev', extensions.gen_salt('bf')), now(),
  '{"provider": "email", "providers": ["email"]}', '{"full_name": "Sunita Sharma"}', now(), now(),
  '', '', '', ''
);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), 'd0000000-0000-4000-8000-000000000002', 'd0000000-0000-4000-8000-000000000002',
  '{"sub": "d0000000-0000-4000-8000-000000000002", "email": "family@pulsedrop.test", "email_verified": true}',
  'email', now(), now(), now()
);

update public.profiles set phone = '+9779851000000', kyc_status = 'verified'
where id = 'd0000000-0000-4000-8000-000000000002';

insert into public.blood_requests (requester_id, patient_name, blood_group, units, needed_by, hospital_name,
  hospital_address, hospital_location, urgency, requisition_path, status)
select 'd0000000-0000-4000-8000-000000000002', patient, grp::public.blood_group, units, now() + due,
  hospital, address, extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography,
  urgency::public.request_urgency, 'd0000000-0000-4000-8000-000000000002/sample.jpg',
  status::public.request_status
from (values
  (1, 'Hari Prasad Sharma', 'A+', 2, interval '6 hours', 'Bir Hospital', 'Kanti Path, Kathmandu', 85.3134, 27.7046, 'critical', 'approved'),
  (2, 'Maya Gurung', 'O+', 1, interval '1 day', 'Civil Service Hospital', 'Minbhawan, Kathmandu', 85.3383, 27.6866, 'urgent', 'approved'),
  (3, 'Ram Bahadur Thapa', 'B-', 3, interval '4 days', 'Patan Hospital', 'Lagankhel, Lalitpur', 85.3188, 27.6683, 'planned', 'approved'),
  (4, 'Gita Shrestha', 'AB+', 1, interval '2 days', 'Teaching Hospital', 'Maharajgunj, Kathmandu', 85.3330, 27.7360, 'urgent', 'approved')
) as r (n, patient, grp, units, due, hospital, address, lng, lat, urgency, status);

-- Blood drives hosted by the dev family; the dev donor is going to the first.
insert into public.events (host_id, title, about, starts_at, ends_at, venue, venue_address, venue_location, goal)
select 'd0000000-0000-4000-8000-000000000002', title, about,
  -- Day starts in Nepal time so "10 AM" means 10 AM there.
  (date_trunc('day', now() at time zone 'Asia/Kathmandu') + start_in) at time zone 'Asia/Kathmandu',
  (date_trunc('day', now() at time zone 'Asia/Kathmandu') + start_in + duration) at time zone 'Asia/Kathmandu',
  venue, address, extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography, goal
from (values
  ('Thamel Youth Club Blood Camp', 'Organised by Thamel Youth Club. Eat well and bring an ID.',
    interval '3 days 10 hours', interval '6 hours', 'Basantapur Durbar Square', 'Basantapur, Kathmandu', 85.3070, 27.7042, 100),
  ('KU Student Blood Camp', 'Kathmandu University students host their yearly camp.',
    interval '11 days 9 hours', interval '5 hours', 'Main Hall, Kathmandu University', 'Dhulikhel, Kavre', 85.5385, 27.6195, 60),
  ('Patan Winter Blood Drive', 'Give before the winter shortages.',
    interval '17 days 10 hours', interval '5 hours', 'Patan Community Hall', 'Lalitpur', 85.3240, 27.6710, 80)
) as e (title, about, start_in, duration, venue, address, lng, lat, goal);

insert into public.event_attendees (event_id, user_id)
select id, 'd0000000-0000-4000-8000-000000000001' from public.events where title = 'Thamel Youth Club Blood Camp';

-- Placeholder partner offers to exchange credits for (real partners replace these).
insert into public.offers (partner, title, description, terms, category, cost, stock) values
  ('Partner pharmacy', '15% off medicines', 'A discount on your next pharmacy bill.',
    'One use. Not valid with other offers. Show the code at the counter.', 'pharmacy', 150, null),
  ('Partner lab', '20% off a blood test package', 'Complete blood count, sugar and cholesterol.',
    'Book ahead and show the code at the lab.', 'lab', 300, null),
  ('Partner clinic', 'Free basic health check-up', 'Blood pressure, BMI, sugar and a doctor''s consultation.',
    'Limited spots each month.', 'health_check', 600, 50),
  ('Partner insurer', '10% off a health insurance premium', 'For a new policy or a renewal.',
    'Applies to the first year''s premium. Subject to the insurer''s terms.', 'insurance', 1000, null);
