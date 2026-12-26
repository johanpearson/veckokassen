-- The app links certain hits by itself in the stores that have everything. Such a link has a product but is not reviewed, so that it is never taken for the household's own answer.
alter table public.store_wares drop constraint linked_only_by_review;

-- The same as before, with certain: the hit that suggestedProduct in packages/domain is certain about. Only a barcode that the household has approved itself is approved here too.
drop function public.save_ware_search(text, text, text, jsonb, uuid);
create function public.save_ware_search(ware text, chain text, store_id text, hits jsonb, household_id uuid default private.my_household_id(), certain jsonb default null) returns void
language sql security invoker set search_path = '' as $$
  with known as (
    select hit from jsonb_path_query(save_ware_search.hits, '$[*]') as hit
      where hit ->> 'gtin' in (
          select reviewed.product ->> 'gtin' from public.store_wares as reviewed
          where reviewed.household_id = save_ware_search.household_id and reviewed.ware = save_ware_search.ware and reviewed.is_reviewed
        )
        -- The same as canBePriced in packages/domain.
        and (hit ->> 'isForSale')::boolean and hit ->> 'amount' is not null and hit ->> 'unit' is not null
      limit 1
  ), automatic as (
    select save_ware_search.certain as hit from public.stores as store
      where store.household_id = save_ware_search.household_id and store.chain = save_ware_search.chain and store.store_id = save_ware_search.store_id and store.is_whole
  )
  insert into public.store_wares (household_id, ware, chain, store_id, hits, is_reviewed, product)
    values (save_ware_search.household_id, save_ware_search.ware, save_ware_search.chain, save_ware_search.store_id, save_ware_search.hits, exists (select from known), coalesce((select hit from known), (select hit from automatic)))
    on conflict do nothing
$$;
revoke execute on function public.save_ware_search from public, anon, authenticated, service_role;
grant execute on function public.save_ware_search to authenticated, service_role;

-- wordsIn in packages/domain/src/suggested-product.ts.
create function private.words_in(name text) returns text[]
language sql immutable set search_path = '' as $$
  select array(select (regexp_matches(translate(lower(words_in.name), 'éè', 'ee'), '[[:alpha:]]+', 'g'))[1])
$$;

-- For what was searched before the app linked anything by itself, so that Primat is not asked again. Run once below, and kept for its test. New searches get their link from suggestedProduct, and this is the same rule. As there, a barcode that the household has approved in another store goes first.
create function private.link_certain_wares() returns void
language sql set search_path = '' as $$
  update public.store_wares as searched set product = (
      select hit from jsonb_array_elements(searched.hits) with ordinality as found (hit, place)
        cross join lateral (select exists (
          select from public.store_wares as reviewed
          where reviewed.household_id = searched.household_id and reviewed.ware = searched.ware and reviewed.is_reviewed and reviewed.product ->> 'gtin' = hit ->> 'gtin'
        ) as is_approved) as household
        where hit -> 'isForSale' = 'true' and hit ->> 'amount' is not null and hit ->> 'unit' is not null
          and (is_approved or private.words_in(hit ->> 'name') @> private.words_in(searched.ware))
        order by is_approved desc, place limit 1
    )
    from public.stores as store
    where store.household_id = searched.household_id and store.chain = searched.chain and store.store_id = searched.store_id and store.is_whole
      and not searched.is_reviewed and searched.product is null
$$;
revoke execute on function private.words_in, private.link_certain_wares from public, anon, authenticated, service_role;
select private.link_certain_wares();

-- The same as before, with is_whole and isReviewed, since the job trusts a link from the app less than the household's own answer.
drop function public.stores_to_price();
create function public.stores_to_price() returns table (chain text, store_id text, links jsonb, is_waiting boolean, is_whole boolean)
language sql stable security definer set search_path = '' as $$
  select store.chain, store.store_id, coalesce(jsonb_agg(distinct jsonb_build_object('ware', linked.ware, 'isReviewed', linked.is_reviewed, 'product', linked.product || jsonb_strip_nulls(jsonb_build_object('category', (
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

revoke execute on function public.stores_to_price from public, anon, authenticated, service_role;
grant execute on function public.stores_to_price to service_role;

-- The same as before, but the household's answer that a store does not have the ware also holds for the campaigns there. A shelf can now come from a link that nobody has reviewed. One row for each store that the household compares, since the API gives at most 1 000 rows. The names in prices are those of WarePrice in packages/domain.
-- Runs with the caller's own rights, so only prices that hold today, and in the week, are there.
create or replace function public.prices_for_list(week text, wares text[]) returns table (chain text, "storeId" text, name text, "hasCard" boolean, "isForWeek" boolean, prices jsonb, "correctedPrices" jsonb)
language sql stable security invoker set search_path = '' as $$
  select store.chain, store.store_id, store.name, store.has_card,
      exists (select from public.week_stores as chosen where chosen.week = prices_for_list.week and chosen.chain = store.chain and chosen.store_id = store.store_id),
      coalesce((
        select jsonb_agg(jsonb_build_object('ware', wanted.ware, 'name', price.name, 'brand', price.brand, 'amount', price.amount, 'unit', price.unit, 'price', price.price, 'memberPrice', price.member_price, 'multiPrice', price.multi_price, 'multiCount', price.multi_count,
            'memberMultiPrice', price.member_multi_price, 'memberMultiCount', price.member_multi_count, 'offerPrice', price.offer_price, 'normalPrice', price.normal_price, 'offerLabel', price.offer_label) order by wanted.ware, price.product_id)
          from unnest(prices_for_list.wares) as wanted (ware)
          left join public.store_wares as linked on linked.ware = wanted.ware and linked.chain = store.chain and linked.store_id = store.store_id
          join public.store_prices as price on price.chain = store.chain and price.store_id = store.store_id
            -- What is linked, by its barcode or else the chain's own number, and the campaigns that are certain for the ware.
            and (wanted.ware = any (price.wares) or case when linked.product ->> 'gtin' is null then price.product_id = linked.product ->> 'id' else price.gtin = linked.product ->> 'gtin' end)
            -- Not when the household has said that the store does not have it. In a store with mostly offers that is only true until the next campaign.
            and (store.is_whole and linked.is_reviewed and linked.product is null) is not true
            -- Not a campaign that ends before the Monday of the week.
            and (price.offer_ends_on is null or price.offer_ends_on >= to_date(prices_for_list.week, 'IYYY"-W"IW'))
      ), '[]'),
      coalesce((select jsonb_object_agg(paid.ware, paid.kronor) from public.corrected_prices as paid where paid.chain = store.chain and paid.store_id = store.store_id and paid.ware = any (prices_for_list.wares)), '{}')
    from public.stores as store
    where store.is_chosen
    order by store.name, store.chain, store.store_id
$$;
