-- The wares that the household wants to know about when they are on offer, "Köper ofta".
create table public.watched_wares (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  -- The name that the ware has on the list and in store_wares. It does not have to be in our own price list.
  ware text check (btrim(ware) <> '' and char_length(ware) <= 200),
  -- null: all the brands on the shelf.
  only_brand text check (btrim(only_brand) <> '' and char_length(only_brand) <= 200),
  primary key (household_id, ware)
);

alter table public.watched_wares enable row level security;
revoke all on public.watched_wares from anon, authenticated, service_role;
grant select, insert (ware, only_brand), update (only_brand), delete on public.watched_wares to authenticated;
-- The nightly job searches for every household.
grant select on public.watched_wares to service_role;

create policy "Members see what their household watches" on public.watched_wares
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members watch wares for their household" on public.watched_wares
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change what their household watches" on public.watched_wares
  for update to authenticated using (household_id = (select private.my_household_id()));
create policy "Members stop watching for their household" on public.watched_wares
  for delete to authenticated using (household_id = (select private.my_household_id()));

-- Each one is searched and looked up in every store, and Primat gives a limited number of rows a day. See docs/sources/primat.md. The app has the same limit in its text.
-- shortcut: two phones at the same moment can get past it by one, lock the household if that ever matters.
create function private.limit_watched_wares() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.watched_wares where household_id = new.household_id) > 30 then
    raise check_violation using message = 'A household can watch at most 30 wares';
  end if;
  return null;
end
$$;
revoke execute on function private.limit_watched_wares from public;
create trigger limit_watched_wares after insert on public.watched_wares
  for each row execute function private.limit_watched_wares();

-- The same as before, but what the household watches goes first.
create or replace function public.wares_to_search(wares text[], first jsonb default '{}') returns table (household_id uuid, ware text, chain text, store_id text, left_to_search bigint)
language sql stable security invoker set search_path = '' as $$
  select store.household_id, wanted.ware, store.chain, store.store_id, count(*) over ()
    from public.stores as store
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

-- The same as before, with isWatched, since the job saves more campaigns for those.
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
    left join public.store_wares as linked on linked.household_id = store.household_id and linked.chain = store.chain and linked.store_id = store.store_id
    where store.is_chosen
    group by store.chain, store.store_id
    order by min(store.prices_fetched_at) nulls first, store.chain, store.store_id
$$;

-- The watched wares that a campaign is on the shelf of, whatever the product is called. Not in wares, since those also give the price on the list.
alter table public.store_prices add column shelf_wares text[] not null default '{}';

-- The same as before, with shelfWares. Missing from a job that is older than this migration.
create or replace function public.save_store_prices(chain text, store_id text, prices jsonb, is_complete boolean) returns void
language sql security definer set search_path = '' as $$
  delete from public.store_prices as old where old.chain = save_store_prices.chain and old.store_id = save_store_prices.store_id
    and (save_store_prices.is_complete or old.product_id in (select fetched ->> 'id' from jsonb_array_elements(save_store_prices.prices) as fetched));
  insert into public.store_prices (chain, store_id, product_id, gtin, name, brand, category, amount, unit, wares, shelf_wares, price, member_price, multi_price, multi_count, member_multi_price, member_multi_count, offer_price, normal_price, offer_label, offer_ends_on)
    select save_store_prices.chain, save_store_prices.store_id, id, gtin, name, brand, category, amount, unit, wares, coalesce("shelfWares", '{}'), price, "memberPrice", "multiPrice", "multiCount", "memberMultiPrice", "memberMultiCount", "offerPrice", "normalPrice", "offerLabel", "offerEndsOn"
    from jsonb_to_recordset(save_store_prices.prices) as fetched (id text, gtin text, name text, brand text, category text, amount numeric, unit text, wares text[], "shelfWares" text[], price numeric, "memberPrice" numeric,
      "multiPrice" numeric, "multiCount" integer, "memberMultiPrice" numeric, "memberMultiCount" integer, "offerPrice" numeric, "normalPrice" numeric, "offerLabel" text, "offerEndsOn" date);
  update public.stores as store set prices_fetched_at = now() where save_store_prices.is_complete and store.chain = save_store_prices.chain and store.store_id = save_store_prices.store_id;
$$;

-- The campaigns on what the household watches, in each store that it compares. The names in offers are those of WatchedPrice in packages/domain, which decides what the household can get.
-- Runs with the caller's own rights, so only campaigns that hold today are there.
create function public.watched_offers() returns table (chain text, "storeId" text, name text, "hasCard" boolean, offers jsonb)
language sql stable security invoker set search_path = '' as $$
  select store.chain, store.store_id, store.name, store.has_card, coalesce((
      select jsonb_agg(jsonb_build_object('ware', watched.ware, 'name', price.name, 'brand', price.brand, 'amount', price.amount, 'unit', price.unit, 'price', price.price, 'memberPrice', price.member_price, 'multiPrice', price.multi_price, 'multiCount', price.multi_count,
          'memberMultiPrice', price.member_multi_price, 'memberMultiCount', price.member_multi_count, 'offerPrice', price.offer_price, 'normalPrice', price.normal_price, 'offerLabel', price.offer_label) order by watched.ware, price.product_id)
        from public.watched_wares as watched
        left join public.store_wares as linked on linked.ware = watched.ware and linked.chain = store.chain and linked.store_id = store.store_id
        join public.store_prices as price on price.chain = store.chain and price.store_id = store.store_id and price.offer_price is not null
          -- What is linked, by its barcode or else the chain's own number, and what is on the same shelf.
          and (watched.ware = any (price.shelf_wares || price.wares) or case when linked.product ->> 'gtin' is null then price.product_id = linked.product ->> 'id' else price.gtin = linked.product ->> 'gtin' end)
          and (watched.only_brand is null or lower(price.brand) = lower(watched.only_brand))
          -- As in prices_for_list.
          and (store.is_whole and linked.is_reviewed and linked.product is null) is not true
    ), '[]')
    from public.stores as store
    where store.is_chosen
    order by store.name, store.chain, store.store_id
$$;
revoke execute on function public.watched_offers from public, anon, authenticated, service_role;
grant execute on function public.watched_offers to authenticated;
