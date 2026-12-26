-- What the household has paid for a ware in a store, for when the store's own price is not known. Not tied to a week, so it also holds for the next ones.
create table public.corrected_prices (
  household_id uuid default private.my_household_id(),
  -- The name in packages/domain/src/prices.ts.
  ware text check (btrim(ware) <> ''),
  chain text,
  store_id text,
  -- For one of the packages in prices.ts. The app has the same limits, see apps/web/src/shopping/paid-kronor.ts.
  kronor numeric(6, 2) not null check (kronor > 0 and kronor <= 1000),
  primary key (household_id, ware, chain, store_id),
  foreign key (household_id, chain, store_id) references public.stores on delete cascade
);
create index on public.corrected_prices (household_id, chain, store_id);

alter table public.corrected_prices enable row level security;
revoke all on public.corrected_prices from anon, authenticated, service_role;
grant select, insert (ware, chain, store_id, kronor), update (ware, chain, store_id, kronor), delete on public.corrected_prices to authenticated;

create policy "Members see what their household has paid" on public.corrected_prices
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members correct prices for their household" on public.corrected_prices
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change what their household has paid" on public.corrected_prices
  for update to authenticated using (household_id = (select private.my_household_id()));
create policy "Members remove what their household has paid" on public.corrected_prices
  for delete to authenticated using (household_id = (select private.my_household_id()));

create trigger tell_household after insert or update or delete on public.corrected_prices
  for each row execute function private.tell_household();

-- The same as before, with correctedPrices. One row for each store that the household compares, since the API gives at most 1 000 rows. The names in prices are those of WarePrice in packages/domain.
-- Runs with the caller's own rights, so only prices that hold today, and in the week, are there.
drop function public.prices_for_list(text, text[]);
create function public.prices_for_list(week text, wares text[]) returns table (chain text, "storeId" text, name text, "hasCard" boolean, "isForWeek" boolean, prices jsonb, "correctedPrices" jsonb)
language sql stable security invoker set search_path = '' as $$
  select store.chain, store.store_id, store.name, store.has_card,
      exists (select from public.week_stores as chosen where chosen.week = prices_for_list.week and chosen.chain = store.chain and chosen.store_id = store.store_id),
      coalesce((
        select jsonb_agg(jsonb_build_object('ware', wanted.ware, 'amount', price.amount, 'unit', price.unit, 'price', price.price, 'memberPrice', price.member_price, 'multiPrice', price.multi_price, 'multiCount', price.multi_count,
            'memberMultiPrice', price.member_multi_price, 'memberMultiCount', price.member_multi_count, 'offerPrice', price.offer_price, 'normalPrice', price.normal_price, 'offerLabel', price.offer_label))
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
revoke execute on function public.prices_for_list from public, anon, authenticated, service_role;
grant execute on function public.prices_for_list to authenticated;
