-- One household's check of how the ingredient rows of a recipe were read. Only for the review before stage 2.
create table public.recipe_checks (
  household_id uuid default private.my_household_id() references public.households on delete cascade,
  recipe_id uuid references public.recipes on delete cascade,
  -- As it was when the recipe was checked, so that a later fix does not make the first result look better.
  total integer not null check (total > 0),
  unsure integer not null check (unsure between 0 and total),
  -- The rows, as written in the recipe, that were read wrong without being marked as unsure.
  wrong text[] not null check (cardinality(wrong) <= total - unsure),
  primary key (household_id, recipe_id)
);
create index on public.recipe_checks (recipe_id);

alter table public.recipe_checks enable row level security;
revoke all on public.recipe_checks from anon, authenticated, service_role;
grant select, insert (recipe_id, total, unsure, wrong), update (recipe_id, total, unsure, wrong) on public.recipe_checks to authenticated;

create policy "Members see their household's checks" on public.recipe_checks
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members check recipes they see" on public.recipe_checks
  for insert to authenticated
  with check (household_id = (select private.my_household_id()) and recipe_id in (select id from public.recipes));
create policy "Members change their household's checks" on public.recipe_checks
  for update to authenticated using (household_id = (select private.my_household_id()))
  with check (household_id = (select private.my_household_id()) and recipe_id in (select id from public.recipes));
