-- What kind of food the recipe is, and its style. null: nobody has chosen, so the app suggests from the ingredients.
-- Quick is not here, since it is counted from the minutes. The same words as recipeTags in packages/domain, see supabase/tests/tags.test.ts.
alter table public.recipes
  add column tags text[],
  add constraint only_known_tags check (tags <@ array['fisk', 'vego', 'kyckling', 'nöt', 'fläsk', 'annat', 'enkel', 'matlåda', 'långkok']),
  add constraint tags_say_what_kind_of_food check (tags && array['fisk', 'vego', 'kyckling', 'nöt', 'fläsk', 'annat']);
grant insert (tags), update (tags) on public.recipes to authenticated;

-- Both functions get one more parameter. A new one beside the old would make the call ambiguous, so the old one goes first.
-- tags may be left out, since a phone can have an older version of the app for a while. Then an earlier choice stays.
drop function public.save_recipe(text, text, integer, integer, jsonb);
drop function public.save_own_recipe(uuid, text, integer, integer, text, jsonb);

-- Saves everything or nothing. The same link again replaces the recipe. Runs with the caller's own rights, so the rules for the tables apply.
create function public.save_recipe(title text, source_url text, minutes integer, servings integer, ingredients jsonb, tags text[] default null) returns uuid
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
declare
  saved_id uuid;
begin
  insert into public.recipes (household_id, title, source_url, minutes, servings, tags)
    values (private.my_household_id(), save_recipe.title, save_recipe.source_url, save_recipe.minutes, save_recipe.servings, save_recipe.tags)
    on conflict (household_id, source_url)
      do update set title = excluded.title, minutes = excluded.minutes, servings = excluded.servings, tags = coalesce(excluded.tags, recipes.tags)
    returning id into saved_id;

  perform private.replace_ingredients(saved_id, save_recipe.ingredients);
  insert into public.saved_recipes (household_id, recipe_id) values (private.my_household_id(), saved_id) on conflict do nothing;
  return saved_id;
end
$$;

-- The same id again replaces the recipe. Runs with the caller's own rights, so the rules for the tables apply.
create function public.save_own_recipe(id uuid, title text, minutes integer, servings integer, own_steps text, ingredients jsonb, tags text[] default null) returns void
language plpgsql security invoker set search_path = '' as $$
#variable_conflict use_column
begin
  insert into public.recipes as recipe (id, household_id, title, minutes, servings, own_steps, tags)
    values (save_own_recipe.id, private.my_household_id(), save_own_recipe.title, save_own_recipe.minutes, save_own_recipe.servings, save_own_recipe.own_steps, save_own_recipe.tags)
    on conflict (id)
      do update set title = excluded.title, minutes = excluded.minutes, servings = excluded.servings, own_steps = excluded.own_steps, tags = coalesce(excluded.tags, recipe.tags)
      where recipe.source_url is null;
  if not found then
    raise check_violation using message = 'A recipe from the web is not an own recipe';
  end if;

  perform private.replace_ingredients(save_own_recipe.id, save_own_recipe.ingredients);
  insert into public.saved_recipes (household_id, recipe_id) values (private.my_household_id(), save_own_recipe.id) on conflict do nothing;
end
$$;

revoke execute on function public.save_recipe, public.save_own_recipe from public, anon, service_role;
grant execute on function public.save_recipe, public.save_own_recipe to authenticated;
