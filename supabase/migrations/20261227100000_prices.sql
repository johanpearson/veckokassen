-- What the job in .github/workflows/hamta-priser.yml has fetched from Primat, see docs/sources/primat.md. A row for each product in a store, so two households with the same store share them.
create table public.store_prices (
  chain text,
  -- Primat's own, only unique in the chain. The same for product_id.
  store_id text,
  product_id text,
  -- The same in every chain. A household's linked product is the one with the same gtin, or the same product_id when it has none.
  gtin text,
  name text not null,
  brand text,
  category text,
  amount numeric,
  unit text,
  -- The wares that a campaign is certain for although nobody has linked the product. Empty for one that is only linked.
  wares text[] not null,
  -- Kronor for one piece, also when it takes several to get the price. price can be the campaign's, and then normal_price is the ordinary one.
  price numeric,
  member_price numeric,
  multi_price numeric,
  multi_count integer,
  member_multi_price numeric,
  member_multi_count integer,
  -- Can take a card or several pieces. In a store with mostly offers only offer_label says so.
  offer_price numeric,
  normal_price numeric,
  offer_label text,
  offer_ends_on date,
  fetched_at timestamptz not null default now(),
  primary key (chain, store_id, product_id)
);

alter table public.stores add column prices_fetched_at timestamptz;

alter table public.store_prices enable row level security;
revoke all on public.store_prices from anon, authenticated, service_role;
grant select on public.store_prices to authenticated;

-- A price that nobody has fetched again stops here, so that nothing in the app can use an old one. From Thursday to Monday is four days, and the job can be late.
create policy "Members see the current prices in their household's stores" on public.store_prices
  for select to authenticated using (
    case when offer_ends_on is null then fetched_at > now() - case when offer_price is null then interval '5 days' else interval '4 days' end else offer_ends_on >= (now() at time zone 'Europe/Stockholm')::date end
    and exists (
      select from public.stores as store
      where store.household_id = (select private.my_household_id()) and store.chain = store_prices.chain and store.store_id = store_prices.store_id
    )
  );

-- For the job only. A store that several households have is there once. The one that has waited longest goes first, in case the rows of the day run out.
create function public.stores_to_price() returns table (chain text, store_id text, links jsonb)
language sql stable security definer set search_path = '' as $$
  select store.chain, store.store_id, coalesce(jsonb_agg(distinct jsonb_build_object('ware', linked.ware, 'product', linked.product)) filter (where jsonb_typeof(linked.product) = 'object'), '[]')
    from public.stores as store
    left join public.store_wares as linked on linked.household_id = store.household_id and linked.chain = store.chain and linked.store_id = store.store_id
    where store.is_chosen
    group by store.chain, store.store_id
    order by min(store.prices_fetched_at) nulls first, store.chain, store.store_id
$$;

-- For the job only. Everything from the last time goes, so a campaign that is not there any longer has ended. Without the campaigns the fetch is not complete, and then only what is fetched again goes. The names in prices are those of StorePrice in packages/price-sources.
create function public.save_store_prices(chain text, store_id text, prices jsonb, is_complete boolean) returns void
language sql security definer set search_path = '' as $$
  delete from public.store_prices as old where old.chain = save_store_prices.chain and old.store_id = save_store_prices.store_id
    and (save_store_prices.is_complete or old.product_id in (select fetched ->> 'id' from jsonb_array_elements(save_store_prices.prices) as fetched));
  insert into public.store_prices (chain, store_id, product_id, gtin, name, brand, category, amount, unit, wares, price, member_price, multi_price, multi_count, member_multi_price, member_multi_count, offer_price, normal_price, offer_label, offer_ends_on)
    select save_store_prices.chain, save_store_prices.store_id, id, gtin, name, brand, category, amount, unit, wares, price, "memberPrice", "multiPrice", "multiCount", "memberMultiPrice", "memberMultiCount", "offerPrice", "normalPrice", "offerLabel", "offerEndsOn"
    from jsonb_to_recordset(save_store_prices.prices) as fetched (id text, gtin text, name text, brand text, category text, amount numeric, unit text, wares text[], price numeric, "memberPrice" numeric,
      "multiPrice" numeric, "multiCount" integer, "memberMultiPrice" numeric, "memberMultiCount" integer, "offerPrice" numeric, "normalPrice" numeric, "offerLabel" text, "offerEndsOn" date);
  update public.stores as store set prices_fetched_at = now() where save_store_prices.is_complete and store.chain = save_store_prices.chain and store.store_id = save_store_prices.store_id;
$$;

-- The two below are the same as in 20261225080000_stores.sql, but the nightly job can use them too, for every household.
drop function public.wares_to_search(text[]);
create function public.wares_to_search(wares text[]) returns table (household_id uuid, ware text, chain text, store_id text, left_to_search bigint)
language sql stable security invoker set search_path = '' as $$
  select store.household_id, wanted.ware, store.chain, store.store_id, count(*) over ()
    from unnest(wares_to_search.wares) with ordinality as wanted (ware, place)
    cross join public.stores as store
    where store.is_chosen and not exists (
      select from public.store_wares as searched
      where searched.household_id = store.household_id and searched.ware = wanted.ware and searched.chain = store.chain and searched.store_id = store.store_id
    )
    order by row_number() over (partition by store.household_id, store.chain, store.store_id order by wanted.place), wanted.place, store.chain, store.store_id, store.household_id
$$;

drop function public.save_ware_search(text, text, text, jsonb);
create function public.save_ware_search(ware text, chain text, store_id text, hits jsonb, household_id uuid default private.my_household_id()) returns void
language sql security invoker set search_path = '' as $$
  with known as (
    select hit from jsonb_path_query(save_ware_search.hits, '$[*]') as hit
      where hit ->> 'gtin' in (
          select reviewed.product ->> 'gtin' from public.store_wares as reviewed
          where reviewed.household_id = save_ware_search.household_id and reviewed.ware = save_ware_search.ware
        )
        -- The same as canBePriced in packages/domain.
        and (hit ->> 'isForSale')::boolean and hit ->> 'amount' is not null and hit ->> 'unit' is not null
      limit 1
  )
  insert into public.store_wares (household_id, ware, chain, store_id, hits, is_reviewed, product)
    values (save_ware_search.household_id, save_ware_search.ware, save_ware_search.chain, save_ware_search.store_id, save_ware_search.hits, exists (select from known), (select hit from known))
    on conflict do nothing
$$;
-- The policy still only lets members add to their own household.
grant insert (household_id) on public.store_wares to authenticated;
grant select on public.stores, public.store_wares to service_role;
grant insert (household_id, ware, chain, store_id, hits, is_reviewed, product) on public.store_wares to service_role;

-- The day of Primat when the job last started to fetch prices.
alter table private.primat add column prices_on date;

-- Monday and Thursday, until the job for the prices has started. Otherwise a search could use their rows.
create function private.prices_go_first(day date, prices_on date) returns boolean
language sql immutable set search_path = '' as $$
  select extract(isodow from prices_go_first.day) in (1, 4) and prices_go_first.prices_on is distinct from prices_go_first.day
$$;

-- The same as before, but also for the nightly job, and the prices go first.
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

create or replace function public.release_primat(refused_status integer default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_household_id() is null and auth.role() is distinct from 'service_role' then
    raise insufficient_privilege using message = 'Only members can ask for prices';
  end if;
  update private.primat as state set busy_until = null, refused_status = coalesce(state.refused_status, release_primat.refused_status)
    where state.is_only_row;
end
$$;

-- For the job only. Gives it all that is left of the day, a little less than Primat's 2 000, since going over it counts as a refusal. If the job is cut off, the rows stay used.
create function public.claim_primat_prices() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'utc')::date;
  rows_left integer;
  state private.primat;
begin
  select * into state from private.primat for update;
  if state.refused_status is not null then return jsonb_build_object('status', 'refused'); end if;
  if state.busy_until > now() then return jsonb_build_object('status', 'busy'); end if;
  rows_left := 1900 - case when state.day = today then state.rows else 0 end;
  if rows_left <= 0 then return jsonb_build_object('status', 'usedUp'); end if;
  update private.primat set day = today, prices_on = today, rows = 1900, busy_until = now() + interval '150 seconds' where is_only_row;
  return jsonb_build_object('status', 'free', 'rows', rows_left);
end
$$;

-- For the job only. Ends its visit, with the rows that it did not need.
create function public.release_primat_prices(rows_left integer, refused_status integer default null) returns void
language sql security definer set search_path = '' as $$
  update private.primat as state set busy_until = null, rows = state.rows - greatest(release_primat_prices.rows_left, 0), refused_status = coalesce(state.refused_status, release_primat_prices.refused_status)
    where state.is_only_row
$$;

revoke execute on function private.prices_go_first, public.stores_to_price, public.save_store_prices, public.wares_to_search, public.save_ware_search, public.claim_primat_prices, public.release_primat_prices
  from public, anon, authenticated, service_role;
grant execute on function public.wares_to_search, public.save_ware_search to authenticated;
grant execute on function public.stores_to_price, public.save_store_prices, public.wares_to_search, public.save_ware_search, public.claim_primat, public.release_primat, public.claim_primat_prices, public.release_primat_prices to service_role;
