-- After posting: the family can edit a live request, close it as fulfilled, and confirm which
-- donors actually donated. Confirmation (not the donor's own log) earns the +50 request bonus.

alter table public.request_donors add column confirmed_at timestamptz;

-- Editing: details that can change while the request is live. The blood group stays fixed,
-- since donors accepted based on it.
create policy "Requesters edit their live requests"
  on public.blood_requests for update to authenticated
  using (requester_id = (select auth.uid()) and status in ('pending', 'approved'))
  with check (requester_id = (select auth.uid()));

grant update (patient_name, units, needed_by, hospital_name, hospital_address, hospital_location, urgency)
  on public.blood_requests to authenticated;

-- Units can't drop below the donors already on the way.
create function public.check_request_units()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.units < (select count(*) from public.request_donors where request_id = new.id) then
    raise exception 'fewer units than donors who accepted' using errcode = 'P0001', hint = 'units_below_donors';
  end if;
  return new;
end;
$$;

create trigger blood_requests_check_units
  before update of units on public.blood_requests
  for each row execute function public.check_request_units();

create function public.close_request(request uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.blood_requests set status = 'fulfilled'
  where id = request and requester_id = (select auth.uid()) and status = 'approved';
end;
$$;

-- The family confirms a donor who accepted actually donated.
create function public.confirm_donation(request uuid, donor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.blood_requests where id = request and requester_id = (select auth.uid())
  ) then
    raise exception 'not your request' using errcode = '42501';
  end if;
  update public.request_donors set confirmed_at = now()
  where request_id = request and donor_id = donor and confirmed_at is null;
end;
$$;

create function public.award_request_bonus()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.confirmed_at is not null and old.confirmed_at is null then
    insert into public.credits (user_id, amount, reason, request_id, donor_id)
    values (new.donor_id, 50, 'request_donation', new.request_id, new.donor_id)
    on conflict do nothing;
  end if;
  return null;
end;
$$;

create trigger request_donors_award_bonus
  after update of confirmed_at on public.request_donors
  for each row execute function public.award_request_bonus();

-- Contacts now also say which donor each row is and whether the family confirmed them.
drop function public.request_contacts(uuid);
create function public.request_contacts(request uuid)
returns table (name text, phone text, is_requester boolean, donor_id uuid, confirmed boolean)
language sql
stable
security definer
set search_path = ''
as $$
  -- A donor who accepted sees the requester.
  select p.full_name, p.phone, true, null::uuid, false
  from public.blood_requests r join public.profiles p on p.id = r.requester_id
  where r.id = request
    and exists (select 1 from public.request_donors d where d.request_id = r.id and d.donor_id = (select auth.uid()))
  union all
  -- The requester sees every donor who accepted.
  select p.full_name, p.phone, false, d.donor_id, d.confirmed_at is not null
  from public.request_donors d
  join public.blood_requests r on r.id = d.request_id
  join public.profiles p on p.id = d.donor_id
  where d.request_id = request and r.requester_id = (select auth.uid());
$$;

revoke execute on function public.close_request, public.confirm_donation, public.request_contacts
  from public, anon;
grant execute on function public.close_request, public.confirm_donation, public.request_contacts
  to authenticated;
