-- Blood drives: hosted by verified users, joined by anyone signed in.
-- shortcut: events go live as 'approved' like requests; 'pending' is kept for a later review step.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  about text check (char_length(about) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue text not null check (char_length(venue) between 1 and 160),
  venue_address text check (char_length(venue_address) <= 200),
  venue_location extensions.geography(point, 4326) not null,
  goal smallint check (goal between 1 and 10000),
  banner_path text,
  status public.request_status not null default 'approved',
  created_at timestamptz not null default now(),
  constraint ends_after_start check (ends_at > starts_at),
  constraint banner_own_folder check (banner_path like host_id::text || '/%')
);

create index events_location_idx on public.events using gist (venue_location);

create table public.event_attendees (
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

alter table public.events enable row level security;
alter table public.event_attendees enable row level security;

create policy "Live events are visible; hosts and admins see their own"
  on public.events for select to authenticated
  using (status = 'approved' or host_id = (select auth.uid()) or public.is_admin());

create policy "Verified users host events"
  on public.events for insert to authenticated
  with check (
    host_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and kyc_status = 'verified')
  );

create policy "Users see their own attendance"
  on public.event_attendees for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users join live events that haven't ended"
  on public.event_attendees for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.events e
      where e.id = event_id and e.status = 'approved' and e.ends_at > now()
    )
  );

create policy "Users leave events"
  on public.event_attendees for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.events, public.event_attendees from anon, authenticated;
grant select on public.events to authenticated;
grant insert (title, about, starts_at, ends_at, venue, venue_address, venue_location, goal, banner_path)
  on public.events to authenticated;
grant select, delete on public.event_attendees to authenticated;
grant insert (event_id) on public.event_attendees to authenticated;

-- Computed fields: select=*,venue_point,going_count,going,km_away
create function public.venue_point(e public.events)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'lat', extensions.st_y(e.venue_location::extensions.geometry),
    'lng', extensions.st_x(e.venue_location::extensions.geometry));
$$;

create function public.going_count(e public.events)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::int from public.event_attendees where event_id = e.id;
$$;

create function public.going(e public.events)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from public.event_attendees where event_id = e.id and user_id = (select auth.uid()));
$$;

create function public.km_away(e public.events)
returns float8
language sql
stable
set search_path = ''
as $$
  select round((extensions.st_distance(e.venue_location, p.home_location) / 1000)::numeric, 1)::float8
  from public.profiles p where p.id = (select auth.uid());
$$;

-- Upcoming or running events within radius_km of the caller's home, soonest first.
create function public.nearby_events(radius_km float8)
returns setof public.events
language sql
stable
set search_path = ''
as $$
  select e.* from public.events e, public.profiles p
  where p.id = (select auth.uid())
    and e.status = 'approved'
    and e.ends_at > now()
    and extensions.st_dwithin(e.venue_location, p.home_location, radius_km * 1000)
  order by e.starts_at;
$$;

create function public.cancel_event(event uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.events set status = 'cancelled'
  where id = event and host_id = (select auth.uid()) and status in ('pending', 'approved');
$$;

revoke execute on function public.going_count, public.cancel_event from public, anon;
grant execute on function public.going_count, public.cancel_event to authenticated;

-- Event posters: public (they're meant to be spread), one folder per host.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-banners', 'event-banners', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Hosts upload their own banners"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'event-banners' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Hosts delete their own banners"
  on storage.objects for delete to authenticated
  using (bucket_id = 'event-banners' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Hosts edit their own drive until it ends; status stays out of their hands.
create policy "Hosts edit their own drives before they end"
  on public.events for update to authenticated
  using (host_id = (select auth.uid()) and status in ('pending', 'approved') and ends_at > now())
  with check (host_id = (select auth.uid()));

grant update (title, about, starts_at, ends_at, venue, venue_address, venue_location, goal, banner_path)
  on public.events to authenticated;

-- Every upcoming or running drive, nearest first from a point (the caller's current
-- location), else from their home. Paged by the client; id keeps the order stable.
create function public.events_by_distance(lng float8 default null, lat float8 default null)
returns setof public.events
language sql
stable
set search_path = ''
as $$
  select e.* from public.events e
  where e.status = 'approved' and e.ends_at > now()
  order by extensions.st_distance(
      e.venue_location,
      coalesce(
        extensions.st_setsrid(extensions.st_makepoint(lng, lat), 4326)::extensions.geography,
        (select p.home_location from public.profiles p where p.id = (select auth.uid()))
      )
    ) nulls last,
    e.starts_at,
    e.id;
$$;
