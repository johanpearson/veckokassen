-- A household can correct a price without a store. Then it is instead of our own estimate in every store, see ownPurchaseIn in packages/domain. Policies, rights and trigger are those that the table has.
alter table public.corrected_prices drop constraint corrected_prices_pkey;
alter table public.corrected_prices
  alter column household_id set not null,
  alter column ware set not null,
  alter column chain drop not null,
  alter column store_id drop not null,
  -- One price without a store for each ware.
  add unique nulls not distinct (household_id, ware, chain, store_id),
  add check ((chain is null) = (store_id is null)),
  -- The key to the stores says nothing about a row without one.
  add foreign key (household_id) references public.households on delete cascade;
