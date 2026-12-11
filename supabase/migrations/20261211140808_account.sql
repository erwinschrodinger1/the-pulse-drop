-- Account basics: recording acceptance of the terms, and deleting your own account.

alter table public.profiles add column terms_accepted_at timestamptz;

-- Email sign-up sends accepted_terms in the user metadata; record when it happened.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, terms_accepted_at)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 120),
    case when (new.raw_user_meta_data ->> 'accepted_terms') = 'true' then now() end
  );
  return new;
end;
$$;

-- Google sign-in has no sign-up form, so the app records acceptance after it.
create function public.accept_terms()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles set terms_accepted_at = now()
  where id = (select auth.uid()) and terms_accepted_at is null;
$$;

-- Deletes the caller's account. Everything tied to it (profile, requests, drives, donations,
-- credits, reports, redemptions) goes with it through the foreign keys. Stored files can't be
-- deleted from SQL, so the app removes the user's own files first.
create function public.delete_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = (select auth.uid());
end;
$$;

revoke execute on function public.accept_terms, public.delete_account from public, anon;
grant execute on function public.accept_terms, public.delete_account to authenticated;

-- Organisers can list (and so clean up) their own banner files; the bucket stays public to read.
create policy "Hosts see their own banner files"
  on storage.objects for select to authenticated
  using (bucket_id = 'event-banners' and (storage.foldername(name))[1] = (select auth.uid())::text);
