-- The app links certain hits by itself in all stores, also in those with mostly offers, since nobody reviews the wares any more (BR-6-F).
-- The same as before, without is_whole.
create or replace function public.save_ware_search(ware text, chain text, store_id text, hits jsonb, household_id uuid default private.my_household_id(), certain jsonb default null) returns void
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
  )
  insert into public.store_wares (household_id, ware, chain, store_id, hits, is_reviewed, product)
    values (save_ware_search.household_id, save_ware_search.ware, save_ware_search.chain, save_ware_search.store_id, save_ware_search.hits, exists (select from known), coalesce((select hit from known), save_ware_search.certain))
    on conflict do nothing
$$;

-- For what is already searched. The same as before, without is_whole.
create or replace function private.link_certain_wares() returns void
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
    where not searched.is_reviewed and searched.product is null
$$;
select private.link_certain_wares();
