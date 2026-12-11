-- Push notifications through Expo, sent by the database itself (pg_net for the HTTP call,
-- pg_cron for scheduled ones), so there is no separate server to run.
-- shortcut: Expo receipts (e.g. uninstalled apps) aren't checked yet; stale tokens just fail
-- quietly. Add a receipts job and an Expo access token when volume grows.

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- Devices ---------------------------------------------------------------------------------

create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);

alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

-- A shared phone moves to whoever signed in last.
create function public.register_push_token(token text, platform text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.push_tokens (token, user_id, platform)
  values (token, (select auth.uid()), platform)
  on conflict (token) do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
$$;

create function public.unregister_push_token(token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens t where t.token = unregister_push_token.token
    and t.user_id = (select auth.uid());
$$;

-- Preferences (the Notification settings screen) -------------------------------------------

alter table public.profiles
  add column notify_requests boolean not null default true,
  add column notify_radius_km smallint not null default 10
    check (notify_radius_km in (5, 10, 15, 20, 30)),
  add column notify_any_group boolean not null default false,
  add column notify_drives boolean not null default true,
  add column notify_updates boolean not null default true,
  add column notify_reminders boolean not null default true;

grant update (notify_requests, notify_radius_km, notify_any_group, notify_drives, notify_updates,
  notify_reminders) on public.profiles to authenticated;

-- Sending ---------------------------------------------------------------------------------

-- title and body are {"en": ..., "ne": ...}; each person gets their profile language.
create function public.send_push(users uuid[], title jsonb, body jsonb, data jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  batch jsonb;
begin
  for batch in
    select jsonb_agg(jsonb_build_object(
      'to', m.token,
      'title', coalesce(title ->> m.language, title ->> 'en'),
      'body', coalesce(body ->> m.language, body ->> 'en'),
      'data', data,
      'sound', 'default',
      'channelId', 'alerts'
    ))
    from (
      select t.token, p.language, (row_number() over () - 1) / 100 as chunk
      from public.push_tokens t join public.profiles p on p.id = t.user_id
      where t.user_id = any (users)
    ) m
    group by m.chunk
  loop
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := batch,
      headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
    );
  end loop;
end;
$$;

-- "by 6:00 PM, 14 Dec" in Nepal time.
create function public.npt(ts timestamptz)
returns text
language sql
immutable
set search_path = ''
as $$
  select to_char(ts at time zone 'Asia/Kathmandu', 'FMHH12:MI AM, FMDD Mon');
$$;

-- Requests: alerts in growing rings ----------------------------------------------------------

-- Each ring is alerted once: 5 km straight away, then 10, 15, 20 and 30 km while the request
-- is still short of donors. A ring only reaches donors whose own alert distance covers it.
create table public.request_alerts (
  request_id uuid not null references public.blood_requests (id) on delete cascade,
  ring_km smallint not null,
  sent_at timestamptz not null default now(),
  primary key (request_id, ring_km)
);
alter table public.request_alerts enable row level security;
revoke all on public.request_alerts from anon, authenticated;

create function public.alert_request_ring(r public.blood_requests, ring int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  inner_km int := coalesce((select max(x) from unnest(array[5, 10, 15, 20, 30]) x where x < ring), 0);
  recipients uuid[];
begin
  insert into public.request_alerts (request_id, ring_km) values (r.id, ring)
  on conflict do nothing;
  if not found then
    return;
  end if;
  select array_agg(p.id) into recipients
  from public.profiles p
  where p.id <> r.requester_id
    and p.notify_requests
    and ring <= p.notify_radius_km
    and p.home_location is not null
    and extensions.st_dwithin(r.hospital_location, p.home_location, ring * 1000)
    and not extensions.st_dwithin(r.hospital_location, p.home_location, inner_km * 1000)
    -- Donors who can give now; "any group" donors hear about everything to help spread it.
    and (p.notify_any_group or (
      p.available and public.can_donate(p.blood_group, r.blood_group)
      and cardinality(public.eligibility_issues(p)) = 0
    ))
    and not exists (select 1 from public.request_donors d where d.request_id = r.id and d.donor_id = p.id);
  if recipients is null then
    return;
  end if;
  perform public.send_push(
    recipients,
    jsonb_build_object(
      'en', r.blood_group || ' blood needed near you',
      'ne', 'नजिकै ' || r.blood_group || ' रगत चाहियो'),
    jsonb_build_object(
      'en', r.hospital_name || ' · ' || r.units || ' unit' || case when r.units > 1 then 's' else '' end
        || ' · by ' || public.npt(r.needed_by),
      'ne', r.hospital_name || ' · ' || r.units || ' युनिट · ' || public.npt(r.needed_by) || ' सम्म'),
    jsonb_build_object('url', '/request/' || r.id)
  );
end;
$$;

create function public.alert_new_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    perform public.alert_request_ring(new, 5);
  end if;
  return null;
end;
$$;

create trigger blood_requests_alert
  after insert or update of status on public.blood_requests
  for each row execute function public.alert_new_request();

-- Run by cron: widen requests still short of donors, one ring every 15 minutes.
create function public.expand_request_alerts()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  due record;
  r public.blood_requests;
begin
  for due in
    select b.id, (select min(x) from unnest(array[10, 15, 20, 30]) x where x > a.last_ring) as next_ring
    from public.blood_requests b
    join (
      select request_id, max(ring_km) as last_ring, max(sent_at) as last_sent
      from public.request_alerts group by request_id
    ) a on a.request_id = b.id
    where b.status = 'approved'
      and b.needed_by > now()
      and a.last_ring < 30
      and a.last_sent < now() - interval '15 minutes'
      and (select count(*) from public.request_donors d where d.request_id = b.id) < b.units
  loop
    select * into r from public.blood_requests where id = due.id;
    perform public.alert_request_ring(r, due.next_ring);
  end loop;
end;
$$;

-- Requests: updates to the people involved ---------------------------------------------------

create function public.notify_request_donors()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.blood_requests;
  donor text;
begin
  select * into r from public.blood_requests where id = coalesce(new.request_id, old.request_id);
  select full_name into donor from public.profiles where id = coalesce(new.donor_id, old.donor_id);
  if tg_op = 'INSERT' then
    perform public.send_push(
      array(select id from public.profiles where id = r.requester_id and notify_updates),
      '{"en": "A donor is coming", "ne": "एक दाता आउँदै हुनुहुन्छ"}',
      jsonb_build_object(
        'en', donor || ' accepted your request for ' || r.hospital_name || '. Call them from the request.',
        'ne', donor || ' ले ' || r.hospital_name || ' को अनुरोध स्वीकार गर्नुभयो। अनुरोधबाट फोन गर्नुहोस्।'),
      jsonb_build_object('url', '/request/' || r.id));
  elsif tg_op = 'DELETE' and r.status = 'approved' then
    perform public.send_push(
      array(select id from public.profiles where id = r.requester_id and notify_updates),
      '{"en": "A donor can''t make it", "ne": "एक दाता आउन सक्नुहुन्न"}',
      jsonb_build_object(
        'en', donor || ' released their spot for ' || r.hospital_name || '. We''ll keep looking.',
        'ne', donor || ' ले ' || r.hospital_name || ' को ठाउँ छोड्नुभयो। हामी खोजिरहनेछौं।'),
      jsonb_build_object('url', '/request/' || r.id));
  elsif tg_op = 'UPDATE' and new.confirmed_at is not null and old.confirmed_at is null then
    perform public.send_push(
      array(select id from public.profiles where id = new.donor_id and notify_updates),
      '{"en": "Thank you for donating", "ne": "रक्तदान गर्नुभएकोमा धन्यवाद"}',
      '{"en": "The family confirmed your donation · +50 credits", "ne": "परिवारले तपाईंको रक्तदान पुष्टि गर्‍यो · +५० क्रेडिट"}',
      '{"url": "/credits"}');
  end if;
  return null;
end;
$$;

create trigger request_donors_notify
  after insert or delete or update of confirmed_at on public.request_donors
  for each row execute function public.notify_request_donors();

-- Verification result -----------------------------------------------------------------------

create function public.notify_kyc()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.notify_updates and new.kyc_status is distinct from old.kyc_status then
    if new.kyc_status = 'verified' then
      perform public.send_push(array[new.id],
        '{"en": "You''re verified", "ne": "तपाईं प्रमाणित हुनुभयो"}',
        '{"en": "You can now post requests and host drives · +50 credits", "ne": "अब तपाईं अनुरोध गर्न र कार्यक्रम आयोजना गर्न सक्नुहुन्छ · +५० क्रेडिट"}',
        '{"url": "/verification"}');
    elsif new.kyc_status = 'rejected' then
      perform public.send_push(array[new.id],
        '{"en": "Verification needs another look", "ne": "प्रमाणीकरण फेरि हेर्नुपर्छ"}',
        '{"en": "Open the app to check your documents.", "ne": "कागजात जाँच्न एप खोल्नुहोस्।"}',
        '{"url": "/verification"}');
    end if;
  end if;
  return null;
end;
$$;

create trigger profiles_notify_kyc
  after update of kyc_status on public.profiles
  for each row execute function public.notify_kyc();

-- Drives ------------------------------------------------------------------------------------

create function public.notify_new_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    perform public.send_push(
      array(
        select p.id from public.profiles p
        where p.id <> new.host_id and p.notify_drives and p.home_location is not null
          and extensions.st_dwithin(new.venue_location, p.home_location, p.notify_radius_km * 1000)
      ),
      '{"en": "Blood drive near you", "ne": "नजिकै रक्तदान कार्यक्रम"}',
      jsonb_build_object(
        'en', new.title || ' · ' || public.npt(new.starts_at) || ' · ' || new.venue,
        'ne', new.title || ' · ' || public.npt(new.starts_at) || ' · ' || new.venue),
      jsonb_build_object('url', '/event/' || new.id));
  end if;
  return null;
end;
$$;

create trigger events_notify
  after insert or update of status on public.events
  for each row execute function public.notify_new_event();

-- Run by cron at 6 PM Nepal time: drives starting tomorrow.
create function public.remind_drives()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.events;
begin
  for e in
    select * from public.events
    where status = 'approved'
      and (starts_at at time zone 'Asia/Kathmandu')::date
        = ((now() at time zone 'Asia/Kathmandu')::date + 1)
  loop
    perform public.send_push(
      array(
        select a.user_id from public.event_attendees a join public.profiles p on p.id = a.user_id
        where a.event_id = e.id and p.notify_reminders
      ),
      jsonb_build_object('en', 'Tomorrow: ' || e.title, 'ne', 'भोलि: ' || e.title),
      jsonb_build_object(
        'en', public.npt(e.starts_at) || ' at ' || e.venue || '. Eat well and bring an ID.',
        'ne', public.npt(e.starts_at) || ' · ' || e.venue || '। राम्रोसँग खाएर परिचयपत्र लिएर आउनुहोस्।'),
      jsonb_build_object('url', '/event/' || e.id));
  end loop;
end;
$$;

-- Run by cron at 9 AM Nepal time: donors who can give again from today.
create function public.remind_eligible()
returns void
language sql
security definer
set search_path = ''
as $$
  select public.send_push(
    array(
      select id from public.profiles
      where notify_reminders and available
        and last_donated_at + 90 = (now() at time zone 'Asia/Kathmandu')::date
    ),
    '{"en": "You can donate again", "ne": "तपाईं फेरि रगत दिन सक्नुहुन्छ"}',
    '{"en": "It''s been three months since your last donation. Someone nearby may need you.", "ne": "पछिल्लो रक्तदानको तीन महिना भयो। नजिकै कसैलाई तपाईं चाहिन सक्छ।"}',
    '{"url": "/"}');
$$;

-- Schedules (UTC; Nepal is UTC+5:45) ---------------------------------------------------------

select cron.schedule('request-alert-rings', '*/5 * * * *', 'select public.expand_request_alerts()');
select cron.schedule('drive-reminders', '15 12 * * *', 'select public.remind_drives()');
select cron.schedule('eligible-again', '15 3 * * *', 'select public.remind_eligible()');

-- Only the app-facing functions are callable from the app.
revoke execute on function public.send_push, public.alert_request_ring, public.expand_request_alerts,
  public.remind_drives, public.remind_eligible from public, anon, authenticated;
revoke execute on function public.register_push_token, public.unregister_push_token from public, anon;
grant execute on function public.register_push_token, public.unregister_push_token to authenticated;
