import { useEffect, useRef, useState } from "react";
import type { ReceptApiProblem } from "../recipes/receptapi";
import { receptApiTexts } from "../recipes/receptapi.texts";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { askReceptApi } from "./ask-receptapi";
import { type Question, questionFor } from "./question-for";
import { swappedOut } from "./swapped-out";
import { rememberedFor } from "./use-suggestion";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";

interface NewRecipes {
  readonly recipes: readonly AnyRecipe[];
  readonly week: Week;
  /** Both are loaded. */
  readonly isReady: boolean;
  readonly reload: () => Promise<unknown>;
}

/** Only for somebody who plans an empty week, since ReceptAPI does not let us fetch in advance. */
function questionAbout({ recipes, week, isReady }: NewRecipes): Question | undefined {
  if (!isReady || week.problem) return undefined;
  if (!week.recipeIds || rememberedFor(week)) return undefined;
  if (week.recipeIds.length > 0) return undefined;
  return questionFor({ week, recipes, swappedOut: swappedOut(week), now: Date.now() });
}

interface Asking {
  /** Shown instead of the suggestions, which must wait. */
  readonly waiting: string | undefined;
  readonly problem: ReceptApiProblem | undefined;
}

/** Fetches the recipes that are missing from the web before the week is suggested, at most once each time the screen is opened. */
export function useNewRecipes(asked: NewRecipes): Asking {
  const [waiting, setWaiting] = useState(weekTexts.suggesting);
  const [answer, setAnswer] = useState<{ readonly problem: ReceptApiProblem | undefined }>();
  const hasAsked = useRef(false);
  const question = answer ? undefined : questionAbout(asked);

  useEffect(() => {
    if (!question || hasAsked.current) return;
    hasAsked.current = true;
    const ask = async () => {
      let isFetching = false;
      const problem = await askReceptApi(question, () => {
        isFetching = true;
        setWaiting(receptApiTexts.asking);
      });
      // Someone else can have filled the week meanwhile. The week goes first, since the suggestions may be shown as soon as there are new recipes.
      await asked.week.reload();
      if (isFetching) await asked.reload();
      // Without the source the person does not need to know that there is one.
      setAnswer({ problem: problem === "off" ? undefined : problem });
    };
    void ask();
  });
  return { waiting: question ? waiting : undefined, problem: answer?.problem };
}
