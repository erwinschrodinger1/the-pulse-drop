-- Profiles: one row per auth user, created automatically on sign-up.

create extension if not exists postgis with schema extensions;
create extension if not exists moddatetime with schema extensions;

create type public.blood_group as enum ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-');
create type public.kyc_status as enum ('unverified', 'pending', 'verified', 'rejected');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text unique check (phone ~ '^\+[1-9][0-9]{7,14}$'), -- E.164
  blood_group public.blood_group,
  date_of_birth date check (date_of_birth > '1900-01-01'),
  weight_kg numeric(4, 1) check (weight_kg between 20 and 300),
  home_location extensions.geography(point, 4326),
  country text not null default 'NP' check (country ~ '^[A-Z]{2}$'), -- ISO 3166-1 alpha-2
  language text not null default 'en' check (language ~ '^[a-z]{2}$'),
  available boolean not null default true,
  last_donated_at date,
  kyc_status public.kyc_status not null default 'unverified',
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function extensions.moddatetime(updated_at);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 120)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Security definer so policies on profiles can call it without recursing into RLS.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select is_admin from public.profiles where id = (select auth.uid())), false);
$$;

alter table public.profiles enable row level security;

create policy "Users read their own profile; admins read all"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());

create policy "Users update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Column-level grants: verification, admin and donation history are never client-writable.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone, blood_group, date_of_birth, weight_kg, home_location, country, language, available)
  on public.profiles to authenticated;
