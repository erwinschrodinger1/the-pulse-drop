-- Blood requests: posted by verified users, answered by compatible donors.
-- shortcut: requests go live as 'approved'; 'pending' is kept for a later review step (e.g. AI checking the requisition).

create type public.request_urgency as enum ('critical', 'urgent', 'planned');
create type public.request_status as enum ('pending', 'approved', 'rejected', 'cancelled');

-- Red-cell compatibility: can a donor of group `donor` give to a patient of group `patient`?
create function public.can_donate(donor public.blood_group, patient public.blood_group)
returns boolean
language sql
immutable
set search_path = ''
as $$
  -- ABO: O gives to all, AB receives from all. Rh: negative gives to both, positive only to positive.
  select (d = 'O' or d = p or p = 'AB') and (donor::text like '%-' or patient::text like '%+')
  from (select rtrim(donor::text, '+-') as d, rtrim(patient::text, '+-') as p) as abo;
$$;

create table public.blood_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  patient_name text not null check (char_length(patient_name) between 1 and 120),
  blood_group public.blood_group not null,
  units smallint not null check (units between 1 and 10),
  needed_by timestamptz not null,
  hospital_name text not null check (char_length(hospital_name) between 1 and 160),
  hospital_address text check (char_length(hospital_address) <= 200),
  hospital_location extensions.geography(point, 4326) not null,
  urgency public.request_urgency not null,
  requisition_path text not null,
  status public.request_status not null default 'approved',
  created_at timestamptz not null default now(),
  constraint requisition_own_folder check (requisition_path like requester_id::text || '/%')
);

create index blood_requests_location_idx on public.blood_requests using gist (hospital_location);

-- Donors who accepted a request; contact details are shared only within this pair.
create table public.request_donors (
  request_id uuid not null references public.blood_requests (id) on delete cascade,
  donor_id uuid not null references public.profiles (id) on delete cascade,
  -- Who shared the link the donor accepted through, for tracking shares that lead to donors.
  referred_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (request_id, donor_id)
);

alter table public.blood_requests enable row level security;
alter table public.request_donors enable row level security;

create policy "Approved requests are visible; requesters and admins see their own"
  on public.blood_requests for select to authenticated
  using (status = 'approved' or requester_id = (select auth.uid()) or public.is_admin());

-- Only verified users with a phone (the contact shared with donors) can post.
create policy "Verified users post requests"
  on public.blood_requests for insert to authenticated
  with check (
    requester_id = (select auth.uid())
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and kyc_status = 'verified' and phone is not null
    )
  );

create policy "Donors see their own answers; requesters see answers to their requests"
  on public.request_donors for select to authenticated
  using (
    donor_id = (select auth.uid())
    or exists (select 1 from public.blood_requests r where r.id = request_id and r.requester_id = (select auth.uid()))
  );

-- Status and answers only change through the functions below (or the dashboard).
revoke all on public.blood_requests, public.request_donors from anon, authenticated;
grant select on public.blood_requests, public.request_donors to authenticated;
grant insert (patient_name, blood_group, units, needed_by, hospital_name, hospital_address,
  hospital_location, urgency, requisition_path)
  on public.blood_requests to authenticated;

-- Computed fields: select=*,hospital_point,donor_count,accepted,compatible,distance_km
create function public.hospital_point(r public.blood_requests)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'lat', extensions.st_y(r.hospital_location::extensions.geometry),
    'lng', extensions.st_x(r.hospital_location::extensions.geometry));
$$;

create function public.donor_count(r public.blood_requests)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.request_donors where request_id = r.id;
$$;

create function public.accepted(r public.blood_requests)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.request_donors where request_id = r.id and donor_id = (select auth.uid()));
$$;

create function public.compatible(r public.blood_requests)
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(public.can_donate(p.blood_group, r.blood_group), false)
  from public.profiles p where p.id = (select auth.uid());
$$;

create function public.distance_km(r public.blood_requests)
returns float8
language sql
stable
set search_path = ''
as $$
  select round((extensions.st_distance(r.hospital_location, p.home_location) / 1000)::numeric, 1)::float8
  from public.profiles p where p.id = (select auth.uid());
$$;

-- Open requests within radius_km of the caller's home, soonest first.
create function public.nearby_requests(radius_km float8)
returns setof public.blood_requests
language sql
stable
set search_path = ''
as $$
  select r.* from public.blood_requests r, public.profiles p
  where p.id = (select auth.uid())
    and r.status = 'approved'
    and r.needed_by > now()
    and extensions.st_dwithin(r.hospital_location, p.home_location, radius_km * 1000)
  order by r.needed_by;
$$;

-- Every open request, nearest first from a point (the caller's current location),
-- else from their home. Paged by the client with limit/offset; id keeps the order stable.
create function public.requests_by_distance(lng float8 default null, lat float8 default null)
returns setof public.blood_requests
language sql
stable
set search_path = ''
as $$
  select r.* from public.blood_requests r
  where r.status = 'approved' and r.needed_by > now()
  order by extensions.st_distance(
      r.hospital_location,
      coalesce(
        extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography,
        (select p.home_location from public.profiles p where p.id = (select auth.uid()))
      )
    ) nulls last,
    r.needed_by,
    r.id;
$$;

create function public.accept_request(request uuid, referrer uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  r public.blood_requests;
  donor public.profiles;
begin
  -- Lock the request so two donors can't both take the last spot.
  select * into r from public.blood_requests where id = request for update;
  select * into donor from public.profiles where id = uid;
  if r.id is null or r.status <> 'approved' or r.needed_by <= now() then
    raise exception 'request is not open' using errcode = 'P0001', hint = 'not_open';
  end if;
  if r.requester_id = uid then
    raise exception 'cannot accept your own request' using errcode = 'P0001', hint = 'own_request';
  end if;
  if cardinality(public.eligibility_issues(donor)) > 0 then
    raise exception 'not eligible to donate' using errcode = 'P0001', hint = 'not_eligible';
  end if;
  if not public.can_donate(donor.blood_group, r.blood_group) then
    raise exception 'blood group is not compatible' using errcode = 'P0001', hint = 'incompatible';
  end if;
  if exists (select 1 from public.request_donors where request_id = request and donor_id = uid) then
    return;
  end if;
  if (select count(*) from public.request_donors where request_id = request) >= r.units then
    raise exception 'enough donors already' using errcode = 'P0001', hint = 'full';
  end if;
  -- Unknown referrers and self-referrals are dropped rather than failing the accept.
  insert into public.request_donors (request_id, donor_id, referred_by)
  values (request, uid, (select id from public.profiles where id = referrer and id <> uid));
end;
$$;

create function public.release_request(request uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.request_donors where request_id = request and donor_id = (select auth.uid());
$$;

create function public.cancel_request(request uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.blood_requests set status = 'cancelled'
  where id = request and requester_id = (select auth.uid()) and status in ('pending', 'approved');
$$;

-- Names and phones shared between a requester and the donors who accepted, nobody else.
create function public.request_contacts(request uuid)
returns table (name text, phone text, is_requester boolean)
language sql
stable
security definer
set search_path = ''
as $$
  -- A donor who accepted sees the requester.
  select p.full_name, p.phone, true
  from public.blood_requests r join public.profiles p on p.id = r.requester_id
  where r.id = request
    and exists (select 1 from public.request_donors d where d.request_id = r.id and d.donor_id = (select auth.uid()))
  union all
  -- The requester sees every donor who accepted.
  select p.full_name, p.phone, false
  from public.request_donors d
  join public.blood_requests r on r.id = d.request_id
  join public.profiles p on p.id = d.donor_id
  where d.request_id = request and r.requester_id = (select auth.uid());
$$;

revoke execute on function public.accept_request, public.release_request, public.cancel_request,
  public.request_contacts, public.donor_count from public, anon;
grant execute on function public.accept_request, public.release_request, public.cancel_request,
  public.request_contacts, public.donor_count to authenticated;

-- Doctor's requisition photos: private; shown to signed-in users while the request is live.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('requisitions', 'requisitions', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Users upload their own requisitions"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'requisitions' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Requisitions of approved requests are visible"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'requisitions'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin()
      or exists (
        select 1 from public.blood_requests r
        where r.requisition_path = name and r.status = 'approved'
      )
    )
  );
