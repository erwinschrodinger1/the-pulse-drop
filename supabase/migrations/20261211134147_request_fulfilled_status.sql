-- A family closes a request once they have enough blood. On its own migration because a new
-- enum value can't be used in the same transaction that adds it.
alter type public.request_status add value if not exists 'fulfilled';
