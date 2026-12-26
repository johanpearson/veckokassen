-- The same as before, with the name and the brand of each product, so that the list can say what a campaign is for, and always in the same order, since the first is used when two cost the same. One row for each store that the household compares, since the API gives at most 1 000 rows. The names in prices are those of WarePrice in packages/domain.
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
            -- What the household has approved, by its barcode or else the chain's own number, and the campaigns that are certain for the ware.
            and (wanted.ware = any (price.wares) or case when linked.product ->> 'gtin' is null then price.product_id = linked.product ->> 'id' else price.gtin = linked.product ->> 'gtin' end)
            -- Not a campaign that ends before the Monday of the week.
            and (price.offer_ends_on is null or price.offer_ends_on >= to_date(prices_for_list.week, 'IYYY"-W"IW'))
      ), '[]'),
      coalesce((select jsonb_object_agg(paid.ware, paid.kronor) from public.corrected_prices as paid where paid.chain = store.chain and paid.store_id = store.store_id and paid.ware = any (prices_for_list.wares)), '{}')
    from public.stores as store
    where store.is_chosen
    order by store.name, store.chain, store.store_id
$$;
