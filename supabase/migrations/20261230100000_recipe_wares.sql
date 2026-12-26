-- What the recipes of this week and the next need, for each household. The names on the list come from shoppingList in packages/domain. In our own time zone, as the weeks in the app.
create function public.ingredients_to_search() returns table (household_id uuid, ingredients jsonb)
language sql stable security invoker set search_path = '' as $$
  select chosen.household_id, jsonb_agg(jsonb_build_object('item', needed.item, 'amount', needed.amount, 'unit', needed.unit) order by chosen.week, chosen.added_at, chosen.recipe_id, needed.position)
    from public.week_recipes as chosen
    join public.recipe_ingredients as needed on needed.recipe_id = chosen.recipe_id and needed.status = 'clear'
    where chosen.week in (select to_char((now() at time zone 'Europe/Stockholm')::date + days, 'IYYY"-W"IW') from unnest(array[0, 7]) as days)
    group by chosen.household_id
$$;
-- The nightly job searches for every household.
grant select on public.week_recipes, public.recipe_ingredients to service_role;

-- The same as before, with first: the names in the week's recipes for each household, as {"<household_id>": ["mango"]}. They go before wares, and only to the household's own stores.
drop function public.wares_to_search(text[]);
create function public.wares_to_search(wares text[], first jsonb default '{}') returns table (household_id uuid, ware text, chain text, store_id text, left_to_search bigint)
language sql stable security invoker set search_path = '' as $$
  select store.household_id, wanted.ware, store.chain, store.store_id, count(*) over ()
    from public.stores as store
    cross join lateral (
      select each.ware, min(each.place) as place
        from unnest(array(select jsonb_array_elements_text(wares_to_search.first -> store.household_id::text)) || wares_to_search.wares) with ordinality as each (ware, place)
        group by each.ware
    ) as wanted
    where store.is_chosen and not exists (
      select from public.store_wares as searched
      where searched.household_id = store.household_id and searched.ware = wanted.ware and searched.chain = store.chain and searched.store_id = store.store_id
    )
    order by row_number() over (partition by store.household_id, store.chain, store.store_id order by wanted.place), wanted.place, store.chain, store.store_id, store.household_id
$$;

-- The same as before, with with_searched: also the prices of everything that the household has searched in the store, since the week's recipes can have wares that are not in our own price list.
drop function public.prices_for_list(text, text[]);
create function public.prices_for_list(week text, wares text[], with_searched boolean default false) returns table (chain text, "storeId" text, name text, "hasCard" boolean, "isForWeek" boolean, prices jsonb, "correctedPrices" jsonb)
language sql stable security invoker set search_path = '' as $$
  select store.chain, store.store_id, store.name, store.has_card,
      exists (select from public.week_stores as chosen where chosen.week = prices_for_list.week and chosen.chain = store.chain and chosen.store_id = store.store_id),
      coalesce((
        select jsonb_agg(jsonb_build_object('ware', wanted.ware, 'name', price.name, 'brand', price.brand, 'amount', price.amount, 'unit', price.unit, 'price', price.price, 'memberPrice', price.member_price, 'multiPrice', price.multi_price, 'multiCount', price.multi_count,
            'memberMultiPrice', price.member_multi_price, 'memberMultiCount', price.member_multi_count, 'offerPrice', price.offer_price, 'normalPrice', price.normal_price, 'offerLabel', price.offer_label) order by wanted.ware, price.product_id)
          from (
            select unnest(prices_for_list.wares)
            union select searched.ware from public.store_wares as searched where prices_for_list.with_searched and searched.chain = store.chain and searched.store_id = store.store_id
          ) as wanted (ware)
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

revoke execute on function public.ingredients_to_search, public.wares_to_search, public.prices_for_list from public, anon, authenticated, service_role;
grant execute on function public.ingredients_to_search, public.wares_to_search to authenticated, service_role;
grant execute on function public.prices_for_list to authenticated;
