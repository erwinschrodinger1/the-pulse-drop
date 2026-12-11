-- Donation history: logged by the donor, optionally linked to a request they accepted.
-- profiles.last_donated_at follows the latest donation, so eligibility updates on its own.

create type public.donation_place as enum ('hospital', 'blood_drive', 'blood_bank');

create table public.donations (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  donated_on date not null check (donated_on <= current_date and donated_on > '1950-01-01'),
  place_type public.donation_place not null,
  place_name text not null check (char_length(place_name) between 1 and 160),
  request_id uuid references public.blood_requests (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (donor_id, request_id)
);

alter table public.donations enable row level security;

create policy "Donors see their own donations"
  on public.donations for select to authenticated
  using (donor_id = (select auth.uid()));

-- A linked request must be one the donor accepted.
create policy "Donors log their own donations"
  on public.donations for insert to authenticated
  with check (
    donor_id = (select auth.uid())
    and (
      request_id is null
      or exists (
        select 1 from public.request_donors d
        where d.request_id = donations.request_id and d.donor_id = (select auth.uid())
      )
    )
  );

create policy "Donors delete their own donations"
  on public.donations for delete to authenticated
  using (donor_id = (select auth.uid()));

revoke all on public.donations from anon, authenticated;
grant select, delete on public.donations to authenticated;
grant insert (donated_on, place_type, place_name, request_id) on public.donations to authenticated;

create function public.sync_last_donated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  donor uuid := coalesce(new.donor_id, old.donor_id);
begin
  update public.profiles
  set last_donated_at = (select max(donated_on) from public.donations where donor_id = donor)
  where id = donor;
  return null;
end;
$$;

create trigger donations_sync_last_donated_at
  after insert or delete on public.donations
  for each row execute function public.sync_last_donated_at();
