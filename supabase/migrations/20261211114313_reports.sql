-- Reports: users flag spam or suspicious requests and drives; the team reviews them.

create type public.report_reason as enum ('spam', 'fake', 'inappropriate', 'other');

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  request_id uuid references public.blood_requests (id) on delete cascade,
  event_id uuid references public.events (id) on delete cascade,
  reason public.report_reason not null,
  details text check (char_length(details) <= 1000),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint one_target check (num_nonnulls(request_id, event_id) = 1),
  unique (reporter_id, request_id),
  unique (reporter_id, event_id)
);

alter table public.reports enable row level security;

create policy "Users see their own reports; admins see all"
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or public.is_admin());

-- Only things the reporter can see, and never their own posts.
create policy "Users report others' requests and drives"
  on public.reports for insert to authenticated
  with check (
    reporter_id = (select auth.uid())
    and (
      exists (
        select 1 from public.blood_requests r
        where r.id = request_id and r.requester_id <> (select auth.uid())
      )
      or exists (
        select 1 from public.events e
        where e.id = event_id and e.host_id <> (select auth.uid())
      )
    )
  );

revoke all on public.reports from anon, authenticated;
grant select on public.reports to authenticated;
grant insert (request_id, event_id, reason, details) on public.reports to authenticated;
