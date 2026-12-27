import { commonDishes, type FoodShares, foodShares, type PlateRecipe } from "@veckokassen/domain";
import { answerOf, supabase } from "../account/supabase";
import { plateOf } from "../recipes/plate-of";
import { readAgain } from "../recipes/read-again";
import { recipeColumns, type SavedRecipe } from "../recipes/saved-recipes";
import { tagsOf } from "../recipes/tags-of";
import { thisWeek, weeksBefore } from "../week/iso-week";

interface CommonDish extends PlateRecipe {
  readonly times: number;
}

export interface EatenDishes extends FoodShares {
  readonly common: readonly CommonDish[];
}

const weeksInYear = 52;

/** From the weeks that are over, a year back. */
export async function loadEaten(): Promise<EatenDishes | undefined> {
  const now = thisWeek();
  const first = weeksBefore(now, weeksInYear).at(-1);
  const inYear = (table: string, columns: string) => supabase.from(table).select(columns).gte("week", first).lt("week", now);
  const [chosen, removed] = await Promise.all([
    answerOf(inYear("week_recipes", `recipe:recipes(${recipeColumns})`).order("position", { referencedTable: "recipe.ingredients" }).overrideTypes<{ recipe: SavedRecipe }[], { merge: false }>()),
    answerOf(inYear("removed_recipes", "title").overrideTypes<{ title: string }[], { merge: false }>()),
  ]);
  if (!chosen || !removed) return undefined;
  const saved = chosen.map(({ recipe }) => readAgain(recipe)).map((recipe) => ({ ...plateOf(recipe), tags: tagsOf(recipe) }));
  // Last, so that a recipe that is still here gives the plate.
  const dishes = [...saved, ...removed.map(({ title }) => ({ title, ingredients: [], tags: [] }))];
  return { ...foodShares(dishes), common: commonDishes(dishes).map(({ dish, times }) => ({ ...dish, times })) };
}
