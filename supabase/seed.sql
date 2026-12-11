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
  home_location = extensions.st_setsrid(extensions.st_makepoint(85.2814, 27.6933), 4326)::extensions.geography,
  last_donated_at = '2026-10-04'
where id = 'd0000000-0000-4000-8000-000000000001';
