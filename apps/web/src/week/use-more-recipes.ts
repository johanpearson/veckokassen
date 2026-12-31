import { candidatesFor, possibleNext } from "@veckokassen/domain";
import { useEffect, useRef, useState } from "react";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { askReceptApi, mayAskReceptApi } from "./ask-receptapi";
import { moreTexts } from "./more.texts";
import { moreFor } from "./question-for";
import { requestWithout } from "./suggestion-for";
import { swappedOut } from "./swapped-out";
import type { Week } from "./use-week";

export interface MoreRecipes {
  /** Also those that the household leaves out. */
  readonly recipes: readonly AnyRecipe[];
  readonly week: Week;
  readonly reload: () => Promise<readonly AnyRecipe[] | undefined>;
  /** Shows the new recipes with the ids among the suggestions. false when the person has left them. */
  readonly onFound: (ids: readonly string[], recipes: readonly AnyRecipe[]) => boolean;
}

interface Visit {
  /** The ids from before. */
  readonly known: ReadonlySet<string>;
  readonly answer: ReturnType<typeof askReceptApi>;
}

/** Until its recipes are shown, since the person can look at a recipe meanwhile. */
let visit: Visit | undefined;

/** Those that can be suggested. When no week follows the choices, those that follow them on their own. */
function suggestableIn(week: Week, recipes: readonly AnyRecipe[]): readonly string[] {
  const { recipeIds } = week;
  if (!recipeIds) return [];
  const request = requestWithout({ week: { ...week, recipeIds }, recipes, seed: 0, swappedOut: swappedOut(week) });
  const candidates = candidatesFor(request);
  const possible = possibleNext(candidates, [], request);
  return (possible.length > 0 ? possible : candidates).map(({ id }) => id);
}

const canFindMore = (plan: Week["plan"]) => plan !== undefined && moreFor(plan, 0) !== undefined;

/** Returns what to tell the person, or "off". */
async function show({ known, answer }: Visit, { week, reload, onFound }: MoreRecipes): Promise<string> {
  const problem = (await answer) ?? "nothing";
  const loaded = await reload();
  // The screen says that already.
  if (!loaded) return "";
  const found = suggestableIn(week, loaded).filter((id) => !known.has(id));
  if (onFound(found, loaded)) visit = undefined;
  return problem === "off" ? problem : moreTexts.answer(found, problem);
}

/** One round from ReceptAPI each time the person asks. Changes nothing in the week. */
export function useMoreRecipes(asked: MoreRecipes) {
  const { plan } = asked.week;
  const [isOn, setIsOn] = useState(false);
  const [notice, setNotice] = useState(visit ? moreTexts.asking : "");
  const [isAsking, setIsAsking] = useState(visit !== undefined);
  const isOpened = useRef(false);

  const finish = (told: string) => {
    setIsOn(told !== "off");
    setNotice(told);
    setIsAsking(false);
  };
  useEffect(() => void mayAskReceptApi().then(setIsOn), []);
  useEffect(() => {
    if (isOpened.current) return;
    isOpened.current = true;
    // From before the person left the screen.
    if (visit) void show(visit, asked).then(finish);
  });

  const ask = () => {
    const question = plan && moreFor(plan, Math.random());
    if (!question) return;
    visit = { known: new Set(asked.recipes.map(({ id }) => id)), answer: askReceptApi(question) };
    setIsAsking(true);
    setNotice(moreTexts.asking);
    void show(visit, asked).then(finish);
  };
  return { canAsk: isOn && canFindMore(plan), ask, isAsking, notice };
}
