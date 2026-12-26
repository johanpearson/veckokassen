-- The store that the household has chosen for a week. Without a row the app suggests the cheapest. Not in week_plans, since the next week starts with those choices, and this one is only for its week.
create table public.week_stores (
  household_id uuid default private.my_household_id(),
  week text check (week ~ '^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$'),
  chain text not null,
  store_id text not null,
  primary key (household_id, week),
  foreign key (household_id, chain, store_id) references public.stores on delete cascade
);
create index on public.week_stores (household_id, chain, store_id);

alter table public.week_stores enable row level security;
revoke all on public.week_stores from anon, authenticated, service_role;
grant select, insert (week, chain, store_id), update (week, chain, store_id) on public.week_stores to authenticated;

create policy "Members see their household's store for the week" on public.week_stores
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members choose a store for their household's week" on public.week_stores
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change their household's store for the week" on public.week_stores
  for update to authenticated using (household_id = (select private.my_household_id()));

create trigger tell_household after insert or update or delete on public.week_stores
  for each row execute function private.tell_household();

-- One row for each store that the household compares, since the API gives at most 1 000 rows. The names in prices are those of WarePrice in packages/domain.
-- Runs with the caller's own rights, so only prices that hold today, and in the week, are there.
create function public.prices_for_list(week text, wares text[]) returns table (chain text, "storeId" text, name text, "hasCard" boolean, "isForWeek" boolean, prices jsonb)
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
      ), '[]')
    from public.stores as store
    where store.is_chosen
    order by store.name, store.chain, store.store_id
$$;
revoke execute on function public.prices_for_list from public, anon, authenticated, service_role;
grant execute on function public.prices_for_list to authenticated;
