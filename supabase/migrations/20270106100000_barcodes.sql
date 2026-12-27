-- What the household has said that a barcode is, so that a ware can be ticked off by scanning it.
create table public.barcodes (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  -- Without leading zeros, since the same code is written with 12, 13 or 14 digits.
  code text check (code ~ '^[1-9][0-9]{5,12}$'),
  -- The name that the ware has on the list.
  ware text not null check (btrim(ware) <> '' and char_length(ware) <= 200),
  primary key (household_id, code)
);

alter table public.barcodes enable row level security;
revoke all on public.barcodes from anon, authenticated, service_role;
grant select, insert (code, ware), update (code, ware) on public.barcodes to authenticated;

create policy "Members see their household's barcodes" on public.barcodes
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members say what a barcode is for their household" on public.barcodes
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change their household's barcodes" on public.barcodes
  for update to authenticated using (household_id = (select private.my_household_id()));

-- Also the codes of what is linked in the stores, where one code can be for several wares: {"7310000000031": ["matfett", "smör"]}. The household's own answer goes first.
-- In one value, since the API gives at most 1 000 rows.
create function public.known_barcodes() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_object_agg(known.code, known.wares), '{}') from (
    select code, jsonb_build_array(ware) as wares from public.barcodes
    union all
    select linked.code, jsonb_agg(distinct linked.ware)
      from (select ltrim(product ->> 'gtin', '0') as code, ware from public.store_wares) as linked
      where linked.code <> '' and not exists (select from public.barcodes as own where own.code = linked.code)
      group by linked.code
  ) as known
$$;
revoke execute on function public.known_barcodes from public, anon, authenticated, service_role;
grant execute on function public.known_barcodes to authenticated;
