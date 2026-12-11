begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values ('aaaaaaaa-0000-0000-0000-000000000002', 'donor@example.com');

insert into public.offers (id, partner, title, category, cost, stock) values
  ('dddddddd-0000-0000-0000-000000000001', 'Partner pharmacy', '15% off medicines', 'pharmacy', 40, 1),
  ('dddddddd-0000-0000-0000-000000000002', 'Partner insurer', '10% off premium', 'insurance', 1000, null);
insert into public.offers (partner, title, category, cost, active)
values ('Old partner', 'Hidden', 'other', 1, false);

create function pg_temp.balance() returns int language sql security definer as $$
  select coalesce(sum(amount), 0)::int from public.credits where user_id = 'aaaaaaaa-0000-0000-0000-000000000002'
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "aaaaaaaa-0000-0000-0000-000000000002", "role": "authenticated"}';
select is((select count(*)::int from public.offers where title = 'Hidden'), 0, 'inactive offers are hidden');

-- Two donations far apart: 60 credits.
insert into public.donations (donated_on, place_type, place_name) values
  (current_date - 200, 'hospital', 'A'), (current_date - 10, 'hospital', 'B');
select is(pg_temp.balance(), 60, 'starts with 60 credits');

select throws_ok($$select public.redeem_offer('dddddddd-0000-0000-0000-000000000002')$$, 'P0001', null,
  'cannot redeem without enough credits');
select lives_ok($$select public.redeem_offer('dddddddd-0000-0000-0000-000000000001')$$, 'can redeem an affordable offer');
select is(pg_temp.balance(), 20, 'redeeming spends the credits');
select ok((select code ~ '^[0-9A-F]{10}$' from public.redemptions), 'the redemption has a 10-character code');
select is((select public.credits_earned(p) from public.profiles p where id = auth.uid()), 60,
  'credits earned (for levels) are unchanged by spending');
select throws_ok($$select public.redeem_offer('dddddddd-0000-0000-0000-000000000001')$$, 'P0001', null,
  'the per-person limit and stock stop a second redemption');
select throws_ok($$insert into public.redemptions (user_id, offer_id, code, cost)
  values (auth.uid(), 'dddddddd-0000-0000-0000-000000000002', 'FREE', 0)$$, '42501', null,
  'redemptions cannot be written directly');
reset role;

select * from finish();
rollback;
