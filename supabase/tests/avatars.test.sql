begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'donor@example.com'),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'other@example.com');

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000001", "role": "authenticated"}';

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('avatars', 'aaaaaaaa-0000-0000-0000-000000000001/1.jpg')$$,
  'a user can upload into their own avatar folder');
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('avatars', 'aaaaaaaa-0000-0000-0000-000000000002/1.jpg')$$,
  '42501', null, 'a user cannot upload into someone else''s avatar folder');
select lives_ok(
  $$update public.profiles set avatar_path = 'aaaaaaaa-0000-0000-0000-000000000001/1.jpg' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'a user can point their profile at their own photo');
select throws_ok(
  $$update public.profiles set avatar_path = 'aaaaaaaa-0000-0000-0000-000000000002/1.jpg' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '23514', null, 'a profile cannot point at someone else''s photo');

reset role;
select * from finish();
rollback;
