-- Monday and Thursday are not enough for the rows of all campaigns, so the job goes on Tuesday, Wednesday and Friday with the stores that are left. See docs/sources/primat.md.

-- All stores are fetched again from here. In Primat's day, which starts at midnight UTC.
create function private.round_start(day date) returns date
language sql immutable set search_path = '' as $$
  select date_trunc('week', round_start.day::timestamp)::date + case when extract(isodow from round_start.day) >= 4 then 3 else 0 end
$$;

-- The stores without all their campaigns from this round. Not where the chain has nothing linked, since then no campaign is certain.
create function private.stores_waiting(day date) returns table (chain text, store_id text)
language sql stable set search_path = '' as $$
  select store.chain, store.store_id from public.stores as store
    where store.is_chosen and exists (
      select from public.stores as other
      join public.store_wares as linked on linked.household_id = other.household_id and linked.chain = other.chain and linked.store_id = other.store_id
      where other.is_chosen and other.chain = store.chain and jsonb_typeof(linked.product) = 'object'
    )
    group by store.chain, store.store_id
    having coalesce(min(store.prices_fetched_at) < private.round_start(stores_waiting.day)::timestamp at time zone 'utc', true)
$$;

-- The same as before, but the prices also go first on the extra days when a store is waiting.
create or replace function private.prices_go_first(day date, prices_on date) returns boolean
language sql stable set search_path = '' as $$
  select prices_go_first.prices_on is distinct from prices_go_first.day and (
    extract(isodow from prices_go_first.day) in (1, 4)
    or extract(isodow from prices_go_first.day) in (2, 3, 5) and exists (select from private.stores_waiting(prices_go_first.day))
  )
$$;

-- The same as before, with is_waiting and the shelf from the last fetch. A product that was approved before the category was saved has none, and on the extra days the other stores of the chain are not looked up.
drop function public.stores_to_price();
create function public.stores_to_price() returns table (chain text, store_id text, links jsonb, is_waiting boolean)
language sql stable security definer set search_path = '' as $$
  select store.chain, store.store_id, coalesce(jsonb_agg(distinct jsonb_build_object('ware', linked.ware, 'product', linked.product || jsonb_strip_nulls(jsonb_build_object('category', (
        select max(known.category) from public.store_prices as known
          where known.chain = linked.chain and case when linked.product ->> 'gtin' is null then known.product_id = linked.product ->> 'id' else known.gtin = linked.product ->> 'gtin' end
      ))))) filter (where jsonb_typeof(linked.product) = 'object'), '[]'),
      (store.chain, store.store_id) in (select waiting.chain, waiting.store_id from private.stores_waiting((now() at time zone 'utc')::date) as waiting)
    from public.stores as store
    left join public.store_wares as linked on linked.household_id = store.household_id and linked.chain = store.chain and linked.store_id = store.store_id
    where store.is_chosen
    group by store.chain, store.store_id
    order by min(store.prices_fetched_at) nulls first, store.chain, store.store_id
$$;

revoke execute on function private.round_start, private.stores_waiting, public.stores_to_price from public, anon, authenticated, service_role;
grant execute on function public.stores_to_price to service_role;
