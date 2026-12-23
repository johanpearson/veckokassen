import type { StarterRecipe } from "./read-recipe.ts";

/** Can run again: a recipe that exists is changed where it is, so hearts and notes on it stay. */
export const migrationFor = (recipes: readonly StarterRecipe[]) => `-- Written by npm run starter-recipes, from supabase/starter-recipes. Do not change it here.
-- shortcut: a recipe that is taken out of the files stays in the database, delete it by hand in a migration if that is needed.
do $do$
declare
  recipe record;
begin
  for recipe in select * from jsonb_to_recordset($pack$[
${recipes.map((recipe) => JSON.stringify(recipe, (key, value) => (key === "tags" ? undefined : value))).join(",\n")}
]$pack$) as pack (id uuid, title text, minutes integer, servings integer, own_steps text, ingredients jsonb)
  loop
    insert into public.recipes as shared (id, title, minutes, servings, own_steps)
      values (recipe.id, recipe.title, recipe.minutes, recipe.servings, recipe.own_steps)
      on conflict (id)
        do update set title = excluded.title, minutes = excluded.minutes, servings = excluded.servings, own_steps = excluded.own_steps
        where shared.household_id is null;
    if not found then
      raise 'A household has a recipe with the id %', recipe.id;
    end if;
    perform private.replace_ingredients(recipe.id, recipe.ingredients);
  end loop;
end
$do$;
`;
