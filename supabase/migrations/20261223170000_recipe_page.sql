-- The app does not know the household's id, so the database fills it in.
alter table public.saved_recipes alter column household_id set default private.my_household_id();
grant delete on public.saved_recipes to authenticated;
create policy "Members remove what their household has saved" on public.saved_recipes
  for delete to authenticated using (household_id = (select private.my_household_id()));

-- A household's own words about a recipe. A table of its own, so that they stay when the recipe leaves Våra recept.
create table public.recipe_notes (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  recipe_id uuid references public.recipes on delete cascade,
  text text not null check (btrim(text) <> '' and length(text) <= 10000),
  primary key (household_id, recipe_id)
);
create index on public.recipe_notes (recipe_id);

alter table public.recipe_notes enable row level security;
revoke all on public.recipe_notes from anon, authenticated, service_role;
-- recipe_id because an upsert through the API sets every column it is given.
grant select, insert, update (recipe_id, text), delete on public.recipe_notes to authenticated;

create policy "Members see their household's notes" on public.recipe_notes
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members write notes on recipes they see" on public.recipe_notes
  for insert to authenticated
  with check (household_id = (select private.my_household_id()) and recipe_id in (select id from public.recipes));
create policy "Members change their household's notes" on public.recipe_notes
  for update to authenticated using (household_id = (select private.my_household_id()))
  with check (household_id = (select private.my_household_id()) and recipe_id in (select id from public.recipes));
create policy "Members remove their household's notes" on public.recipe_notes
  for delete to authenticated using (household_id = (select private.my_household_id()));
