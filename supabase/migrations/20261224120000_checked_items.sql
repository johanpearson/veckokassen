-- Only what is in the basket. The list itself is always made from the week's recipes, so it can never disagree with them.
create table public.checked_items (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  week text check (week ~ '^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$'),
  -- The name on the list, not a row in a table: most products come from the recipes.
  item text check (btrim(item) <> ''),
  -- As the list showed it when it was checked. When the recipes need another amount, it no longer counts as checked. Empty without an amount.
  quantity text not null,
  primary key (household_id, week, item)
);

alter table public.checked_items enable row level security;
revoke all on public.checked_items from anon, authenticated, service_role;
grant select, insert (household_id, week, item, quantity), update (week, item, quantity), delete on public.checked_items to authenticated;

create policy "Members see what their household has checked" on public.checked_items
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members check items for their household" on public.checked_items
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change what their household has checked" on public.checked_items
  for update to authenticated using (household_id = (select private.my_household_id()));
create policy "Members uncheck items for their household" on public.checked_items
  for delete to authenticated using (household_id = (select private.my_household_id()));
