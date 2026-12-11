-- Credits: a ledger awarded only by the database. Each row points at what earned it, so undoing
-- that (deleting a donation, releasing a request, leaving a drive) removes the credits with it.
-- Amounts here are mirrored for display in lib/credits.ts.

create type public.credit_reason as enum (
  'donation',          -- +30, at most once per 90 days (the eligibility gap)
  'request_donation',  -- +50 when the family confirms you donated for their request
  'verification',      -- +50 once, when your identity is verified
  'referral_accept',   -- +20 when someone accepts a request through your shared link
  'drive_join',        -- +5 for joining a drive
  'drive_enrolment',   -- +10 to the organiser per person who joins (up to 100 per drive)
  'drive_referral',    -- +5 when someone joins a drive through your shared link
  'redemption'         -- negative: credits spent on an offer (see the rewards migration)
);

-- Joining a drive through a shared link records who shared it, like request_donors.referred_by.
alter table public.event_attendees
  add column referred_by uuid references public.profiles (id) on delete set null;
grant insert (referred_by) on public.event_attendees to authenticated;

create table public.credits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount int not null,
  reason public.credit_reason not null,
  donation_id uuid references public.donations (id) on delete cascade,
  request_id uuid references public.blood_requests (id) on delete cascade,
  donor_id uuid,
  event_id uuid references public.events (id) on delete cascade,
  attendee_id uuid,
  created_at timestamptz not null default now(),
  foreign key (request_id, donor_id)
    references public.request_donors (request_id, donor_id) on delete cascade,
  foreign key (event_id, attendee_id)
    references public.event_attendees (event_id, user_id) on delete cascade,
  -- One award per user, reason and source.
  constraint one_award unique nulls not distinct
    (user_id, reason, donation_id, request_id, donor_id, event_id, attendee_id)
);

create index credits_user_idx on public.credits (user_id);

alter table public.credits enable row level security;

create policy "Users see their own credits; admins see all"
  on public.credits for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- Read-only for clients: only the triggers below write here.
revoke all on public.credits from anon, authenticated;
grant select on public.credits to authenticated;

-- Computed field: select=*,credit_balance
create function public.credit_balance(p public.profiles)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(amount), 0)::int from public.credits where user_id = p.id;
$$;

-- Donations: +30, with only one credited donation per 90-day window, so logging extra
-- donations earns nothing. (The +50 request bonus comes from the family's confirmation.)
create function public.award_donation(d public.donations)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.credits c join public.donations x on x.id = c.donation_id
    where c.user_id = d.donor_id and c.reason = 'donation'
      and abs(x.donated_on - d.donated_on) < 90
  ) then
    return;
  end if;
  insert into public.credits (user_id, amount, reason, donation_id)
  values (d.donor_id, 30, 'donation', d.id);
end;
$$;

create function public.award_donation_credits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.award_donation(new);
  return null;
end;
$$;

create trigger donations_award_credits
  after insert on public.donations
  for each row execute function public.award_donation_credits();

-- Accepting a request through a shared link: +20 to whoever shared it.
create function public.award_referral(rd public.request_donors)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if rd.referred_by is not null and rd.referred_by <> rd.donor_id then
    insert into public.credits (user_id, amount, reason, request_id, donor_id)
    values (rd.referred_by, 20, 'referral_accept', rd.request_id, rd.donor_id)
    on conflict do nothing;
  end if;
end;
$$;

create function public.award_referral_credits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.award_referral(new);
  return null;
end;
$$;

create trigger request_donors_award_credits
  after insert on public.request_donors
  for each row execute function public.award_referral_credits();

-- Joining a drive: +5 to the person joining, +10 to the organiser (up to 100 joiners per
-- drive), and +5 to whoever shared the link. The organiser joining their own drive earns nothing.
create function public.award_drive(a public.event_attendees)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  host uuid;
begin
  select host_id into host from public.events where id = a.event_id;
  if host = a.user_id then
    return;
  end if;
  insert into public.credits (user_id, amount, reason, event_id, attendee_id)
  values (a.user_id, 5, 'drive_join', a.event_id, a.user_id)
  on conflict do nothing;
  if (select count(*) from public.credits where event_id = a.event_id and reason = 'drive_enrolment') < 100 then
    insert into public.credits (user_id, amount, reason, event_id, attendee_id)
    values (host, 10, 'drive_enrolment', a.event_id, a.user_id)
    on conflict do nothing;
  end if;
  if a.referred_by is not null and a.referred_by not in (a.user_id, host) then
    insert into public.credits (user_id, amount, reason, event_id, attendee_id)
    values (a.referred_by, 5, 'drive_referral', a.event_id, a.user_id)
    on conflict do nothing;
  end if;
end;
$$;

create function public.award_drive_credits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.award_drive(new);
  return null;
end;
$$;

create trigger event_attendees_award_credits
  after insert on public.event_attendees
  for each row execute function public.award_drive_credits();

-- Identity verified: +50 once; taken back if the team revokes verification.
create function public.award_verification_credits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kyc_status = 'verified' and old.kyc_status is distinct from 'verified' then
    insert into public.credits (user_id, amount, reason)
    values (new.id, 50, 'verification')
    on conflict do nothing;
  elsif old.kyc_status = 'verified' and new.kyc_status is distinct from 'verified' then
    delete from public.credits where user_id = new.id and reason = 'verification';
  end if;
  return null;
end;
$$;

create trigger profiles_award_verification_credits
  after update of kyc_status on public.profiles
  for each row execute function public.award_verification_credits();

-- A drive that is cancelled or taken down earns nothing; a request taken down loses its
-- referral credits. Donation credits stay: the blood was still given.
create function public.revoke_event_credits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('cancelled', 'rejected') and old.status is distinct from new.status then
    delete from public.credits where event_id = new.id;
  end if;
  return null;
end;
$$;

create trigger events_revoke_credits
  after update of status on public.events
  for each row execute function public.revoke_event_credits();

create function public.revoke_request_credits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'rejected' and old.status is distinct from new.status then
    delete from public.credits where request_id = new.id and reason = 'referral_accept';
  end if;
  return null;
end;
$$;

create trigger blood_requests_revoke_credits
  after update of status on public.blood_requests
  for each row execute function public.revoke_request_credits();

revoke execute on function public.credit_balance from public, anon;
grant execute on function public.credit_balance to authenticated;

-- The award helpers are internal; only the triggers and this backfill call them.
revoke execute on function public.award_donation, public.award_referral, public.award_drive
  from public, anon, authenticated;

-- Credit what already exists by the same rules, oldest first (a loop, so the order is certain).
do $$
declare
  d public.donations;
  rd public.request_donors;
  a public.event_attendees;
begin
  insert into public.credits (user_id, amount, reason)
  select id, 50, 'verification' from public.profiles where kyc_status = 'verified';
  for d in select * from public.donations order by donated_on, created_at loop
    perform public.award_donation(d);
  end loop;
  for rd in select * from public.request_donors order by created_at loop
    perform public.award_referral(rd);
  end loop;
  for a in
    select x.* from public.event_attendees x join public.events e on e.id = x.event_id
    where e.status = 'approved' order by x.created_at
  loop
    perform public.award_drive(a);
  end loop;
end;
$$;
