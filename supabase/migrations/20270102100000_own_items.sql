-- The household's lists besides Mat, which always exists and has no row here.
create table public.lists (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  -- From the phone, so that a list can be made without a network and never twice.
  id uuid,
  name text not null check (btrim(name) <> '' and char_length(name) <= 200),
  primary key (household_id, id)
);

-- What the household has written itself. It belongs to no week. A row that is taken off the list is deleted, since it was never bought.
create table public.own_items (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  -- From the phone, so that what is sent again is the same row.
  id uuid,
  -- null is Mat.
  list_id uuid,
  -- As it was written, "2 kaffe". packages/domain reads it.
  text text not null check (btrim(text) <> '' and char_length(text) <= 200),
  -- null while it is left to buy.
  place text check (place in ('basket', 'home')),
  -- The phone's own day. The next day it is no longer shown.
  marked_on date,
  primary key (household_id, id),
  foreign key (household_id, list_id) references public.lists on delete cascade,
  constraint marked_on_a_day check ((place is null) = (marked_on is null))
);
create index on public.own_items (household_id, list_id);

alter table public.lists enable row level security;
alter table public.own_items enable row level security;
revoke all on public.lists, public.own_items from anon, authenticated, service_role;
grant select, insert (household_id, id, name), update (id, name), delete on public.lists to authenticated;
grant select, insert (household_id, id, list_id, text, place, marked_on), update (id, list_id, text, place, marked_on), delete on public.own_items to authenticated;

create policy "Members see their household's lists" on public.lists
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members make lists for their household" on public.lists
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change their household's lists" on public.lists
  for update to authenticated using (household_id = (select private.my_household_id()));
create policy "Members remove their household's lists" on public.lists
  for delete to authenticated using (household_id = (select private.my_household_id()));

create policy "Members see what their household has written" on public.own_items
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members write items for their household" on public.own_items
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change what their household has written" on public.own_items
  for update to authenticated using (household_id = (select private.my_household_id()));
create policy "Members remove what their household has written" on public.own_items
  for delete to authenticated using (household_id = (select private.my_household_id()));

create trigger tell_household after insert or update or delete on public.own_items
  for each row execute function private.tell_household();

-- No phone shows them any more, whatever its time zone.
select cron.schedule('radera-avbockade-egna-varor', '27 3 * * *', $$delete from public.own_items where marked_on < current_date - 7$$);

-- A ware from the recipes that is taken off the week's list, without being bought. Then at_home says nothing.
alter table public.checked_items add column is_removed boolean not null default false;
grant insert (is_removed), update (is_removed) on public.checked_items to authenticated;
