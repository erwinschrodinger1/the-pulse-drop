-- Exchanging credits for partner offers (insurance, pharmacy, check-ups...). The team manages
-- offers in the dashboard; users redeem through redeem_offer, which spends the credits and
-- hands back a code to show the partner.

create type public.offer_category as enum ('insurance', 'pharmacy', 'health_check', 'lab', 'other');

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  partner text not null check (char_length(partner) between 1 and 120),
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 1000),
  terms text check (char_length(terms) <= 2000),
  category public.offer_category not null,
  cost int not null check (cost > 0),
  stock int check (stock >= 0),            -- null means unlimited
  per_user_limit smallint not null default 1 check (per_user_limit > 0),
  valid_until date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  offer_id uuid not null references public.offers (id) on delete restrict,
  code text not null unique,
  cost int not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index redemptions_user_idx on public.redemptions (user_id);

alter table public.offers enable row level security;
alter table public.redemptions enable row level security;

create policy "Signed-in users see live offers; admins see all"
  on public.offers for select to authenticated
  using ((active and (valid_until is null or valid_until >= current_date)) or public.is_admin());

create policy "Users see their own redemptions; admins see all"
  on public.redemptions for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

revoke all on public.offers, public.redemptions from anon, authenticated;
grant select on public.offers, public.redemptions to authenticated;

-- Spending shows in the credit ledger as a negative entry tied to the redemption.
alter table public.credits
  add column redemption_id uuid references public.redemptions (id) on delete cascade;
alter table public.credits drop constraint one_award;
alter table public.credits add constraint one_award unique nulls not distinct
  (user_id, reason, donation_id, request_id, donor_id, event_id, attendee_id, redemption_id);

-- Levels follow credits earned in total, so spending never drops a donor's level.
-- Computed field: select=*,credits_earned
create function public.credits_earned(p public.profiles)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(amount), 0)::int from public.credits where user_id = p.id and amount > 0;
$$;

create function public.redeem_offer(offer uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  o public.offers;
  balance int;
  r public.redemptions;
begin
  -- Lock the user's profile so two taps can't spend the same credits twice.
  perform 1 from public.profiles where id = uid for update;
  select * into o from public.offers where id = offer for update;
  if o.id is null or not o.active or (o.valid_until is not null and o.valid_until < current_date) then
    raise exception 'offer not available' using errcode = 'P0001', hint = 'unavailable';
  end if;
  if o.stock is not null and o.stock <= 0 then
    raise exception 'offer is sold out' using errcode = 'P0001', hint = 'sold_out';
  end if;
  if (select count(*) from public.redemptions where user_id = uid and offer_id = offer) >= o.per_user_limit then
    raise exception 'already redeemed' using errcode = 'P0001', hint = 'limit';
  end if;
  select coalesce(sum(amount), 0) into balance from public.credits where user_id = uid;
  if balance < o.cost then
    raise exception 'not enough credits' using errcode = 'P0001', hint = 'not_enough';
  end if;

  insert into public.redemptions (user_id, offer_id, code, cost)
  -- Code for the partner: 10 hex characters (digits and A-F, so no O/0 or I/1 mix-ups).
  values (uid, offer, upper(encode(extensions.gen_random_bytes(5), 'hex')), o.cost)
  returning * into r;
  insert into public.credits (user_id, amount, reason, redemption_id)
  values (uid, -o.cost, 'redemption', r.id);
  if o.stock is not null then
    update public.offers set stock = stock - 1 where id = offer;
  end if;
  return r;
end;
$$;

revoke execute on function public.redeem_offer, public.credits_earned from public, anon;
grant execute on function public.redeem_offer, public.credits_earned to authenticated;
