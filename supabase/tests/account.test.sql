begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@example.com', '{"full_name": "A", "accepted_terms": true}'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'b@example.com', '{"full_name": "B"}');

select isnt((select terms_accepted_at from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000001'), null,
  'email sign-up records accepting the terms');
select is((select terms_accepted_at from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000002'), null,
  'no acceptance without the flag');

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select public.accept_terms();
reset role;
select isnt((select terms_accepted_at from public.profiles where id = 'aaaaaaaa-0000-0000-0000-000000000002'), null,
  'accept_terms records it for Google sign-ins');

insert into public.donations (donor_id, donated_on, place_type, place_name)
values ('aaaaaaaa-0000-0000-0000-000000000002', current_date - 5, 'hospital', 'X');
set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select public.delete_account();
reset role;
select is((select count(*)::int from auth.users where id = 'aaaaaaaa-0000-0000-0000-000000000002'), 0,
  'delete_account removes the account');
select is((select count(*)::int from public.donations where donor_id = 'aaaaaaaa-0000-0000-0000-000000000002'), 0,
  'and everything tied to it');

select * from finish();
rollback;
