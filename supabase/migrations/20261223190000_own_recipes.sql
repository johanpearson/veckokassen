-- The steps of the household's own recipe. A site's steps are never saved, only the link.
alter table public.recipes
  add column own_steps text check (length(own_steps) <= 20000),
  add constraint only_own_recipes_have_steps check (own_steps is null or source_url is null);

-- The app chooses the id of an own recipe, so that a second try after a lost answer does not make two.
grant insert (id, own_steps), update (own_steps), delete on public.recipes to authenticated;
create policy "Members remove their household's own recipes" on public.recipes
  for delete to authenticated using (household_id = (select private.my_household_id()) and source_url is null);

-- Shared by the two functions below. Runs with the caller's own rights.
create function private.replace_ingredients(recipe_id uuid, ingredients jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
begin
  delete from public.recipe_ingredients where recipe_id = replace_ingredients.recipe_id;
  insert into public.recipe_ingredients (recipe_id, position, original, status, item, amount, unit)
    select replace_ingredients.recipe_id, written.position, new.original, new.status, new.item, new.amount, new.unit
    from jsonb_array_elements(replace_ingredients.ingredients) with ordinality as written (ingredient, position),
      jsonb_populate_record(null::public.recipe_ingredients, written.ingredient) as new;
  if (select coalesce(bool_or(status = 'unsure'), true) or not bool_or(status = 'clear') from public.recipe_ingredients where recipe_id = replace_ingredients.recipe_id) then
    raise check_violation using message = 'A saved recipe has ingredients, and none of them is unsure';
  end if;
end
$$;
revoke execute on function private.replace_ingredients from public, anon, service_role;
grant execute on function private.replace_ingredients to authenticated;

-- Saves everything or nothing. The same link again replaces the recipe. Runs with the caller's own rights, so the rules above apply.
create or replace function public.save_recipe(title text, source_url text, minutes integer, servings integer, ingredients jsonb) returns uuid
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

  perform private.replace_ingredients(saved_id, save_recipe.ingredients);
  insert into public.saved_recipes (household_id, recipe_id) values (private.my_household_id(), saved_id) on conflict do nothing;
  return saved_id;
end
$$;

-- The same id again replaces the recipe. Runs with the caller's own rights, so the rules for the tables apply.
create function public.save_own_recipe(id uuid, title text, minutes integer, servings integer, own_steps text, ingredients jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
begin
  insert into public.recipes as recipe (id, household_id, title, minutes, servings, own_steps)
    values (save_own_recipe.id, private.my_household_id(), save_own_recipe.title, save_own_recipe.minutes, save_own_recipe.servings, save_own_recipe.own_steps)
    on conflict (id)
      do update set title = excluded.title, minutes = excluded.minutes, servings = excluded.servings, own_steps = excluded.own_steps
      where recipe.source_url is null;
  if not found then
    raise check_violation using message = 'A recipe from the web is not an own recipe';
  end if;

  perform private.replace_ingredients(save_own_recipe.id, save_own_recipe.ingredients);
  insert into public.saved_recipes (household_id, recipe_id) values (private.my_household_id(), save_own_recipe.id) on conflict do nothing;
end
$$;
revoke execute on function public.save_own_recipe from public, anon, service_role;
grant execute on function public.save_own_recipe to authenticated;
