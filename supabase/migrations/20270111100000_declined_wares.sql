-- What the household buys often but has said no to watching, so that the app does not ask again.
create table public.declined_wares (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  -- The same name as in purchases and watched_wares.
  ware text check (btrim(ware) <> '' and char_length(ware) <= 200),
  primary key (household_id, ware)
);

alter table public.declined_wares enable row level security;
revoke all on public.declined_wares from anon, authenticated, service_role;
grant select, insert (ware), delete on public.declined_wares to authenticated;

create policy "Members see what their household has said no to" on public.declined_wares
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members say no for their household" on public.declined_wares
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members undo a no for their household" on public.declined_wares
  for delete to authenticated using (household_id = (select private.my_household_id()));
