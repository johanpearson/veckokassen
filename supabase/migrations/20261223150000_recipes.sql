-- The same words as Unit in packages/domain, see supabase/tests/units.test.ts.
create type public.unit as enum (
  'krm', 'tsk', 'msk', 'ml', 'cl', 'dl', 'l', 'g', 'hg', 'kg', 'st', 'burk', 'förpackning', 'klyfta', 'kruka', 'knippe', 'näve',
  'skiva', 'kvist', 'stjälk', 'bit', 'cm', 'nypa'
);

-- Only suggest a recipe with a clear row and no unsure row. A skipped row is not bought, but may contain something a person is allergic to.
create type public.ingredient_status as enum ('clear', 'skipped', 'unsure');

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  -- null: from the starter pack, for every household.
  household_id uuid references public.households on delete cascade,
  title text not null check (btrim(title) <> ''),
  -- null: not from the web. The app shows it as a link, so it must not be able to run code.
  source_url text check (source_url ~ '^https://' and length(source_url) <= 2000),
  minutes integer not null check (minutes between 1 and 99999),
  servings integer not null check (servings between 1 and 999),
  unique (household_id, source_url)
);

create table public.recipe_ingredients (
  recipe_id uuid references public.recipes on delete cascade,
  position integer,
  -- As written in the recipe. Look for allergies here too.
  original text not null,
  status public.ingredient_status not null,
  -- shortcut: the name as text, point to a table of items when stage 2 has prices for them.
  item text check (btrim(item) <> ''),
  -- For the whole recipe, not per person. null for "salt efter smak".
  amount numeric check (amount > 0 and amount < 100000),
  unit public.unit,
  primary key (recipe_id, position),
  constraint only_clear_rows_have_an_item check ((status = 'clear') = (item is not null)),
  constraint amounts_have_an_item check (item is not null or amount is null),
  constraint amounts_have_a_unit check ((amount is null) = (unit is null))
);

-- Våra recept.
create table public.saved_recipes (
  household_id uuid references public.households on delete cascade,
  recipe_id uuid references public.recipes on delete cascade,
  primary key (household_id, recipe_id)
);
create index on public.saved_recipes (recipe_id);

alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.saved_recipes enable row level security;

revoke all on public.recipes, public.recipe_ingredients, public.saved_recipes from anon, authenticated, service_role;
grant select, insert (household_id, title, source_url, minutes, servings), update (title, minutes, servings) on public.recipes to authenticated;
grant select, insert, delete on public.recipe_ingredients to authenticated;
grant select, insert on public.saved_recipes to authenticated;

create policy "Members see shared recipes and their household's" on public.recipes
  for select to authenticated using (
    household_id = (select private.my_household_id())
    or (household_id is null and (select private.my_household_id()) is not null)
  );
create policy "Members add recipes to their household" on public.recipes
  for insert to authenticated with check (household_id = (select private.my_household_id()));
create policy "Members change their household's recipes" on public.recipes
  for update to authenticated using (household_id = (select private.my_household_id()));

create policy "Members see ingredients of the recipes they see" on public.recipe_ingredients
  for select to authenticated using (recipe_id in (select id from public.recipes));
create policy "Members add ingredients to their household's recipes" on public.recipe_ingredients
  for insert to authenticated
  with check (recipe_id in (select id from public.recipes where household_id = (select private.my_household_id())));
create policy "Members remove ingredients from their household's recipes" on public.recipe_ingredients
  for delete to authenticated
  using (recipe_id in (select id from public.recipes where household_id = (select private.my_household_id())));

create policy "Members see what their household has saved" on public.saved_recipes
  for select to authenticated using (household_id = (select private.my_household_id()));
create policy "Members save recipes they see for their household" on public.saved_recipes
  for insert to authenticated
  with check (household_id = (select private.my_household_id()) and recipe_id in (select id from public.recipes));

-- Saves everything or nothing. The same link again replaces the recipe. Runs with the caller's own rights, so the rules above apply.
create function public.save_recipe(title text, source_url text, minutes integer, servings integer, ingredients jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  saved_id uuid;
begin
  insert into public.recipes (household_id, title, source_url, minutes, servings)
    values (private.my_household_id(), save_recipe.title, save_recipe.source_url, save_recipe.minutes, save_recipe.servings)
    on conflict (household_id, source_url)
      do update set title = excluded.title, minutes = excluded.minutes, servings = excluded.servings
    returning id into saved_id;

  delete from public.recipe_ingredients where recipe_id = saved_id;
  insert into public.recipe_ingredients (recipe_id, position, original, status, item, amount, unit)
    select saved_id, written.position, new.original, new.status, new.item, new.amount, new.unit
    from jsonb_array_elements(save_recipe.ingredients) with ordinality as written (ingredient, position),
      jsonb_populate_record(null::public.recipe_ingredients, written.ingredient) as new;
  if (select coalesce(bool_or(status = 'unsure'), true) or not bool_or(status = 'clear') from public.recipe_ingredients where recipe_id = saved_id) then
    raise check_violation using message = 'A saved recipe has ingredients, and none of them is unsure';
  end if;

  insert into public.saved_recipes (household_id, recipe_id) values (private.my_household_id(), saved_id) on conflict do nothing;
  return saved_id;
end
$$;
revoke execute on function public.save_recipe from public, anon, service_role;
grant execute on function public.save_recipe to authenticated;
