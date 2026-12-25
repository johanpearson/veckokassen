-- The stores that the household compares. An unticked store stays, so that its reviewed wares are still there if it is ticked again.
create table public.stores (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  -- The same as chains in packages/price-sources.
  chain text check (chain in ('ica', 'citygross', 'lidl', 'coop')),
  -- Primat's own, only unique in the chain.
  store_id text check (store_id <> ''),
  name text not null,
  -- false when Primat has little more than the store's offers.
  is_whole boolean not null,
  is_chosen boolean not null default true,
  has_card boolean not null default false,
  primary key (household_id, chain, store_id)
);

-- What a search for one of our wares gave in one store, and which of the hits it is. No prices.
create table public.store_wares (
  household_id uuid default private.my_household_id(),
  -- The name in packages/domain/src/prices.ts.
  ware text check (btrim(ware) <> ''),
  chain text,
  store_id text,
  -- StoreProduct in packages/domain, the best match first.
  hits jsonb not null check (jsonb_typeof(hits) = 'array'),
  is_reviewed boolean not null default false,
  -- One of the hits. Reviewed without a product means that the store does not have the ware.
  product jsonb,
  primary key (household_id, ware, chain, store_id),
  foreign key (household_id, chain, store_id) references public.stores on delete cascade,
  constraint linked_only_by_review check (is_reviewed or product is null),
  constraint linked_to_a_hit check (product is null or hits @> jsonb_build_array(product))
);
create index on public.store_wares (household_id, chain, store_id);

alter table public.stores enable row level security;
alter table public.store_wares enable row level security;
revoke all on public.stores, public.store_wares from anon, authenticated, service_role;
grant select, insert (chain, store_id, name, is_whole, is_chosen, has_card), update (chain, store_id, name, is_whole, is_chosen, has_card) on public.stores to authenticated;
grant select, insert (ware, chain, store_id, hits, is_reviewed, product), update (is_reviewed, product) on public.store_wares to authenticated;

create policy "Members see their household's stores" on public.stores
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members choose stores for their household" on public.stores
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change their household's stores" on public.stores
  for update to authenticated using (household_id = (select private.my_household_id()));

create policy "Members see their household's wares" on public.store_wares
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members add wares for their household" on public.store_wares
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members review their household's wares" on public.store_wares
  for update to authenticated using (household_id = (select private.my_household_id()));

-- The first ware that is left in each store, then the second. So a ware is searched in all stores at once, and a store that never answers does not hold up the others.
create function public.wares_to_search(wares text[]) returns table (ware text, chain text, store_id text, left_to_search bigint)
language sql stable security invoker set search_path = '' as $$
  select wanted.ware, store.chain, store.store_id, count(*) over ()
    from unnest(wares_to_search.wares) with ordinality as wanted (ware, place)
    cross join public.stores as store
    where store.is_chosen and not exists (
      select from public.store_wares as searched
      where searched.ware = wanted.ware and searched.chain = store.chain and searched.store_id = store.store_id
    )
    order by row_number() over (partition by store.chain, store.store_id order by wanted.place), wanted.place, store.chain, store.store_id
$$;

-- A barcode that the household has already chosen for the ware in another store is the same product here.
create function public.save_ware_search(ware text, chain text, store_id text, hits jsonb) returns void
language sql security invoker set search_path = '' as $$
  with known as (
    select hit from jsonb_path_query(save_ware_search.hits, '$[*]') as hit
      where hit ->> 'gtin' in (select reviewed.product ->> 'gtin' from public.store_wares as reviewed where reviewed.ware = save_ware_search.ware)
        -- The same as canBePriced in packages/domain.
        and (hit ->> 'isForSale')::boolean and hit ->> 'amount' is not null and hit ->> 'unit' is not null
      limit 1
  )
  insert into public.store_wares (ware, chain, store_id, hits, is_reviewed, product)
    values (save_ware_search.ware, save_ware_search.chain, save_ware_search.store_id, save_ware_search.hits, exists (select from known), (select hit from known))
    on conflict do nothing
$$;

-- The API refuses an update without "where", so the changes below name the row.
-- One row for everyone, since all households share the key. Only the functions below reach it.
create table private.primat (
  is_only_row boolean primary key default true check (is_only_row),
  day date not null default '-infinity',
  -- Counted before they are fetched, so there can be fewer in reality.
  rows integer not null default 0,
  busy_until timestamptz,
  -- Set when Primat has said no. Only Johan can clear it, see docs/SETUP.md.
  refused_status integer
);
insert into private.primat default values;
alter table private.primat enable row level security;
revoke all on private.primat from public, anon, authenticated, service_role;

-- Ask this before every visit to Primat. Security definer, because nobody may change the count themselves.
-- A member who calls these without visiting Primat can stop the searches for everyone, but never get more rows or undo a refusal.
create function public.claim_primat(rows integer) returns text
language plpgsql security definer set search_path = '' as $$
declare
  -- Primat's day also starts at midnight UTC.
  today date := (now() at time zone 'utc')::date;
  used integer;
  state private.primat;
begin
  if private.my_household_id() is null then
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
  if claim_primat.rows > 0 and used > 1500 then return 'usedUp'; end if;
  -- Longer than the edge function runs, so that a visit that was cut off does not stop the next one for long.
  update private.primat set day = today, rows = used, busy_until = now() + interval '60 seconds' where is_only_row;
  return 'free';
end
$$;

create function public.release_primat(refused_status integer default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_household_id() is null then
    raise insufficient_privilege using message = 'Only members can ask for prices';
  end if;
  update private.primat as state set busy_until = null, refused_status = coalesce(state.refused_status, release_primat.refused_status)
    where state.is_only_row;
end
$$;

revoke execute on function public.wares_to_search, public.save_ware_search, public.claim_primat, public.release_primat from public, anon, service_role;
grant execute on function public.wares_to_search, public.save_ware_search, public.claim_primat, public.release_primat to authenticated;
