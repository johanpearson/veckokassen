import { useRef } from "react";
import type { ListStatus } from "../recipes/LoadedRecipes";
import { NutritionSourceFor } from "../recipes/NutritionSourceFor";
import { receptApiTexts } from "../recipes/receptapi.texts";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { ChooseList } from "./ChooseList";
import { Suggestions } from "./Suggestions";
import { choicesOf } from "./suggestion-for";
import { useNewRecipes } from "./use-new-recipes";
import { rememberedFor } from "./use-suggestion";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

export interface SuggestedRecipesProps {
  /** Every recipe that the household can choose. */
  recipes: readonly AnyRecipe[];
  /** Also those that the household leaves out, to count how many more there would be without a choice. */
  everyRecipe: readonly AnyRecipe[];
  status: ListStatus;
  week: Week;
  reload: () => Promise<readonly AnyRecipe[] | undefined>;
}

/** Waits for what the suggestions are made from. Starts again if someone in the household changes the choices meanwhile. */
export function SuggestedRecipes({ recipes, everyRecipe, status, week, reload }: SuggestedRecipesProps) {
  const easingRef = useRef(false);
  const isReady = status === "fresh" && week.recipeIds !== undefined;
  const { waiting, problem } = useNewRecipes({ recipes: everyRecipe, week, isReady, reload });
  if (waiting) return <output className="content">{waiting}</output>;
  if (isReady || rememberedFor(week)) {
    return (
      <>
        {problem && <output className="from-source">{receptApiTexts.problems[problem]}</output>}
        <Suggestions key={week.plan && choicesOf(week)} recipes={recipes} everyRecipe={everyRecipe} isReady={isReady} week={week} easingRef={easingRef} reload={reload} />
      </>
    );
  }
  // Then the list from the last time is better than nothing.
  if ([status, week.problem].includes("unreachable")) {
    return (
      <>
        <ChooseList recipes={recipes} week={week} />
        <NutritionSourceFor recipes={recipes} />
      </>
    );
  }
  return <p className="content">{weekTexts.suggesting}</p>;
}
