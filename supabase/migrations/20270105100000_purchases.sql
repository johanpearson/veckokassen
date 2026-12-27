-- What the household has bought, so that there is something to count and suggest from.
-- The price is saved here, since fetched prices are deleted when they are old.

-- What the list showed when a ware was ticked off. The phone sends it with the tick, so that the two are never saved without each other.
create type public.purchase as (
  item text,
  -- The phone's own day, since the tick can be sent later.
  bought_on date,
  -- null when the list only had our own estimates.
  chain text,
  store_id text,
  -- null when the list showed no price.
  kronor numeric,
  is_estimated boolean
);

-- Empty for a tick from an app from before it existed, and for all but one when one tick is for several rows. The price was for all of them.
alter table public.checked_items add column purchase public.purchase;
alter table public.own_items add column purchase public.purchase;
grant insert (purchase), update (purchase) on public.checked_items, public.own_items to authenticated;

create table public.purchases (
  household_id uuid references public.households on delete cascade,
  -- The ticked row, "2026-W53 potatis" or the id of an own item, so that the same tick is never counted twice.
  source text,
  item text not null check (btrim(item) <> ''),
  bought_on date not null,
  -- Not a reference, since the household can have stopped using the store.
  chain text,
  store_id text,
  kronor numeric check (kronor >= 0),
  is_estimated boolean not null,
  primary key (household_id, source)
);

alter table public.purchases enable row level security;
revoke all on public.purchases from anon, authenticated, service_role;
grant select on public.purchases to authenticated;
create policy "Members see what their household has bought" on public.purchases
  for select to authenticated using (household_id = (select private.my_household_id()));

-- Security definer, because members can only read the history.
create function private.keep_purchase() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  mark record;
  ticked text;
  is_in_basket boolean;
begin
  if tg_op = 'DELETE' then
    -- Cleared by a nightly job. It was still bought.
    if auth.uid() is null then return null; end if;
    mark := old;
  else
    mark := new;
  end if;
  if tg_table_name = 'own_items' then
    -- Gone together with its list. It was still bought.
    if mark.list_id is not null and not exists (select from public.lists where household_id = mark.household_id and id = mark.list_id) then return null; end if;
    ticked := mark.id;
    is_in_basket := mark.place = 'basket';
  else
    ticked := mark.week || ' ' || mark.item;
    is_in_basket := not (mark.at_home or mark.is_removed);
  end if;

  delete from public.purchases where household_id = mark.household_id and source = ticked;
  -- One field, since a row with any empty field does not count as "not null".
  if tg_op <> 'DELETE' and is_in_basket and (mark.purchase).item is not null then
    insert into public.purchases (household_id, source, item, bought_on, chain, store_id, kronor, is_estimated)
      values (mark.household_id, ticked, (mark.purchase).item, (mark.purchase).bought_on, (mark.purchase).chain, (mark.purchase).store_id, (mark.purchase).kronor, (mark.purchase).is_estimated);
  end if;
  return null;
end
$$;
revoke execute on function private.keep_purchase from public;

create trigger keep_purchase after insert or update or delete on public.checked_items
  for each row execute function private.keep_purchase();
create trigger keep_purchase after insert or update or delete on public.own_items
  for each row execute function private.keep_purchase();

-- Also from the ticks, which are kept longer. Own items are gone after a week.
select cron.schedule('radera-gammal-historik', '37 3 * * *', $$
  delete from public.purchases where bought_on < current_date - interval '12 months';
  update public.checked_items set purchase = null where (purchase).bought_on < current_date - interval '12 months';
$$);
