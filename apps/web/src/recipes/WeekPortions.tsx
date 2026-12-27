import type { Eaters } from "@veckokassen/domain";
import { Attribution } from "../stores/Attribution";
import type { Week } from "../week/use-week";
import { useWeekStore } from "../week/use-week-store";
import { recipeTexts } from "./recipe.texts";
import type { SavedRecipe } from "./saved-recipes";
import { useEveryRecipe } from "./use-every-recipe";

interface WeekPortionsProps {
  recipe: SavedRecipe;
  week: Week;
  eaters: Eaters;
  lunchboxes: number | undefined;
}

/** Who the amounts are for, and what the recipe costs in the week's store. */
export function WeekPortions({ recipe, week, eaters, lunchboxes }: WeekPortionsProps) {
  const store = useWeekStore({ week, recipes: useEveryRecipe() });
  return (
    <>
      <p className="support">{recipeTexts.portionsFor(week, { eaters, lunchboxes, store }, recipe)}</p>
      {store?.chain && <Attribution />}
    </>
  );
}
