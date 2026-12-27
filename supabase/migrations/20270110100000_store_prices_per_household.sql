-- "Butikernas priser" in Hushåll i appen. Without them a household has our own estimates and what it has paid itself, and nothing is asked of Primat for it. See docs/sources/primat.md.

-- On for the households that are there already, and off for new ones.
alter table public.households add column has_store_prices boolean not null default true;
alter table public.households alter column has_store_prices set default false;
-- Members can read all of their household's row already, but not change this. The nightly search runs with the job's own rights.
grant select (id, has_store_prices) on public.households to service_role;

-- For the caller's household.
create function private.has_store_prices() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select from public.households where id = private.my_household_id() and has_store_prices) $$;
revoke execute on function private.has_store_prices from public;
grant execute on function private.has_store_prices to authenticated;

-- On top of the policy that says which prices a member sees.
create policy "Only households with the stores' prices see them" on public.store_prices
  as restrictive for select to authenticated using ((select private.has_store_prices()));

-- The same as before, with hasStorePrices.
drop function public.households_in_app();
create function public.households_in_app() returns table (id uuid, name text, people integer, "hasStorePrices" boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.runs_app() then
    raise insufficient_privilege using message = 'Only whoever runs the app sees the households';
  end if;
  return query select household.id, household.name, (select count(*)::integer from public.members where household_id = household.id), household.has_store_prices
    from public.households as household order by household.name, household.id;
end
$$;

-- false when the household is not there any longer. Its phones are told, so that a list that is open changes at once. See household-changes.ts.
create function public.set_store_prices(household uuid, is_on boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.runs_app() then
    raise insufficient_privilege using message = 'Only whoever runs the app decides who has the prices';
  end if;
  update public.households as changed set has_store_prices = set_store_prices.is_on where changed.id = set_store_prices.household;
  if not found then return false; end if;
  perform realtime.send('{}', 'has_store_prices', user_id::text, true)
    from public.members where household_id = set_store_prices.household and user_id is not null;
  return true;
end
$$;

revoke execute on function public.households_in_app, public.set_store_prices from public, anon, authenticated, service_role;
grant execute on function public.households_in_app, public.set_store_prices to authenticated;

-- The five below are the same as before, but only for households with the prices.
create or replace function public.wares_to_search(wares text[], first jsonb default '{}') returns table (household_id uuid, ware text, chain text, store_id text, left_to_search bigint)
language sql stable security invoker set search_path = '' as $$
  select store.household_id, wanted.ware, store.chain, store.store_id, count(*) over ()
    from public.stores as store
    join public.households as household on household.id = store.household_id and household.has_store_prices
    cross join lateral (
      select each.ware, min(each.place) as place
        from unnest(array(select watched.ware from public.watched_wares as watched where watched.household_id = store.household_id order by watched.ware)
          || array(select jsonb_array_elements_text(wares_to_search.first -> store.household_id::text)) || wares_to_search.wares) with ordinality as each (ware, place)
        group by each.ware
    ) as wanted
    where store.is_chosen and not exists (
      select from public.store_wares as searched
      where searched.household_id = store.household_id and searched.ware = wanted.ware and searched.chain = store.chain and searched.store_id = store.store_id
    )
    order by row_number() over (partition by store.household_id, store.chain, store.store_id order by wanted.place), wanted.place, store.chain, store.store_id, store.household_id
$$;

create or replace function public.stores_to_price() returns table (chain text, store_id text, links jsonb, is_waiting boolean, is_whole boolean)
language sql stable security definer set search_path = '' as $$
  select store.chain, store.store_id, coalesce(jsonb_agg(distinct jsonb_build_object('ware', linked.ware, 'isReviewed', linked.is_reviewed,
      'isWatched', exists (select from public.watched_wares as watched where watched.household_id = linked.household_id and watched.ware = linked.ware),
      'product', linked.product || jsonb_strip_nulls(jsonb_build_object('category', (
        select max(known.category) from public.store_prices as known
          where known.chain = linked.chain and case when linked.product ->> 'gtin' is null then known.product_id = linked.product ->> 'id' else known.gtin = linked.product ->> 'gtin' end
      ))))) filter (where jsonb_typeof(linked.product) = 'object'), '[]'),
      (store.chain, store.store_id) in (select waiting.chain, waiting.store_id from private.stores_waiting((now() at time zone 'utc')::date) as waiting),
      bool_and(store.is_whole)
    from public.stores as store
    join public.households as household on household.id = store.household_id and household.has_store_prices
    left join public.store_wares as linked on linked.household_id = store.household_id and linked.chain = store.chain and linked.store_id = store.store_id
    where store.is_chosen
    group by store.chain, store.store_id
    order by min(store.prices_fetched_at) nulls first, store.chain, store.store_id
$$;

create or replace function private.stores_waiting(day date) returns table (chain text, store_id text)
language sql stable set search_path = '' as $$
  select store.chain, store.store_id from public.stores as store
    join public.households as household on household.id = store.household_id and household.has_store_prices
    where store.is_chosen and exists (
      select from public.stores as other
      join public.households as others on others.id = other.household_id and others.has_store_prices
      join public.store_wares as linked on linked.household_id = other.household_id and linked.chain = other.chain and linked.store_id = other.store_id
      where other.is_chosen and other.chain = store.chain and jsonb_typeof(linked.product) = 'object'
    )
    group by store.chain, store.store_id
    having coalesce(min(store.prices_fetched_at) < private.round_start(stores_waiting.day)::timestamp at time zone 'utc', true)
$$;

create or replace function private.offers_watched_by(household uuid) returns table (chain text, "storeId" text, name text, "hasCard" boolean, offers jsonb)
language sql stable security definer set search_path = '' as $$
  select store.chain, store.store_id, store.name, store.has_card, coalesce((
      select jsonb_agg(jsonb_build_object('id', price.product_id, 'endsOn', price.offer_ends_on, 'ware', watched.ware, 'name', price.name, 'brand', price.brand, 'amount', price.amount, 'unit', price.unit, 'price', price.price, 'memberPrice', price.member_price, 'multiPrice', price.multi_price, 'multiCount', price.multi_count,
          'memberMultiPrice', price.member_multi_price, 'memberMultiCount', price.member_multi_count, 'offerPrice', price.offer_price, 'normalPrice', price.normal_price, 'offerLabel', price.offer_label) order by watched.ware, price.product_id)
        from public.watched_wares as watched
        left join public.store_wares as linked on linked.household_id = watched.household_id and linked.ware = watched.ware and linked.chain = store.chain and linked.store_id = store.store_id
        join public.store_prices as price on price.chain = store.chain and price.store_id = store.store_id and price.offer_price is not null
          -- As in the policy on store_prices, which does not apply here.
          and case when price.offer_ends_on is null then price.fetched_at > now() - interval '4 days' else price.offer_ends_on >= (now() at time zone 'Europe/Stockholm')::date end
          -- What is linked, by its barcode or else the chain's own number, and what is on the same shelf.
          and (watched.ware = any (price.shelf_wares || price.wares) or case when linked.product ->> 'gtin' is null then price.product_id = linked.product ->> 'id' else price.gtin = linked.product ->> 'gtin' end)
          and (watched.only_brand is null or lower(price.brand) = lower(watched.only_brand))
          -- As in prices_for_list.
          and (store.is_whole and linked.is_reviewed and linked.product is null) is not true
        where watched.household_id = household
    ), '[]')
    from public.stores as store
    join public.households as home on home.id = store.household_id and home.has_store_prices
    where store.is_chosen and store.household_id = household
    order by store.name, store.chain, store.store_id
$$;

-- "off" stops the questions about stores near a place too, which cost no rows.
create or replace function public.claim_primat(rows integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  -- Primat's day also starts at midnight UTC.
  today date := (now() at time zone 'utc')::date;
  used integer;
  state private.primat;
begin
  if private.my_household_id() is null and auth.role() is distinct from 'service_role' then
    raise insufficient_privilege using message = 'Only members can ask for prices';
  end if;
  if private.my_household_id() is not null and not private.has_store_prices() then return 'off'; end if;
  if claim_primat.rows is null or claim_primat.rows < 0 then
    raise check_violation using message = 'Rows cannot be given back';
  end if;
  select * into state from private.primat for update;
  if state.refused_status is not null then return 'refused'; end if;
  if state.busy_until > now() then return 'busy'; end if;
  used := claim_primat.rows + case when state.day = today then state.rows else 0 end;
  -- Primat gives 2 000 rows a day. The rest is for fetching the prices.
  if claim_primat.rows > 0 and (used > 1500 or private.prices_go_first(today, state.prices_on)) then return 'usedUp'; end if;
  -- Longer than the edge function runs, so that a visit that was cut off does not stop the next one for long.
  update private.primat set day = today, rows = used, busy_until = now() + interval '60 seconds' where is_only_row;
  return 'free';
end
$$;
