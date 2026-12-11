-- Donor eligibility, identity lock after verification, and KYC document submission.

-- Eligibility (Nepal NBTS): age 18–60, at least 45 kg, 90 days between donations, marked available.
-- Taking a profiles row makes these PostgREST computed fields: select=*,eligibility_issues,next_eligible_on
create function public.eligibility_issues(p public.profiles)
returns text[]
language sql
stable
set search_path = ''
as $$
  select array_remove(array[
    case when p.blood_group is null or p.date_of_birth is null or p.weight_kg is null
      then 'incomplete' end,
    case when p.date_of_birth > (current_date - interval '18 years')::date
      or p.date_of_birth <= (current_date - interval '61 years')::date
      then 'age' end,
    case when p.weight_kg < 45 then 'weight' end,
    case when p.last_donated_at > current_date - 90 then 'recent_donation' end,
    case when not p.available then 'unavailable' end
  ], null);
$$;

create function public.next_eligible_on(p public.profiles)
returns date
language sql
stable
set search_path = ''
as $$
  select p.last_donated_at + 90;
$$;

-- Once verified, the identity fields checked against the ID document can't be changed by the user.
create function public.lock_verified_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.kyc_status = 'verified'
    and current_user = 'authenticated'
    and (new.blood_group is distinct from old.blood_group
      or new.date_of_birth is distinct from old.date_of_birth) then
    raise exception 'blood group and date of birth are locked after verification'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_lock_verified_identity
  before update on public.profiles
  for each row execute function public.lock_verified_identity();

-- KYC documents: private bucket, one folder per user, fixed names so re-uploads replace.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kyc', 'kyc', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Users upload their own KYC documents"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'kyc' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users replace their own KYC documents"
  on storage.objects for update to authenticated
  using (bucket_id = 'kyc' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'kyc' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Users read their own KYC documents; admins read all"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'kyc'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  );

-- Moves the caller to 'pending' once all three documents exist. Admins then set 'verified'
-- or 'rejected' from the dashboard; users never write kyc_status directly.
create function public.submit_kyc()
returns public.kyc_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  status public.kyc_status;
  documents int;
begin
  select kyc_status into status from public.profiles where id = uid;
  if status is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if status in ('pending', 'verified') then
    return status;
  end if;

  select count(*) into documents from storage.objects
  where bucket_id = 'kyc'
    and name in (uid || '/id-front', uid || '/id-back', uid || '/selfie');
  if documents < 3 then
    raise exception 'all three documents are required' using errcode = 'P0001', hint = 'kyc_incomplete';
  end if;

  update public.profiles set kyc_status = 'pending' where id = uid;
  return 'pending';
end;
$$;

revoke execute on function public.submit_kyc() from public, anon;
grant execute on function public.submit_kyc() to authenticated;
