import { useEffect, useState } from "react";
import { recall, remember } from "../navigation/memory";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { choicesOf, type Suggestion, suggestionFor } from "./suggestion-for";
import type { Week } from "./use-week";

interface Memory {
  readonly suggestion: Suggestion;
}

/** The same for everyone in the household, so that two phones do not fill the week with different recipes. */
const seedOf = (week: string) => Number(week.replace("-W", ""));
const anySeed = () => Math.floor(Math.random() * 2 ** 31);

/** What was shown here before, for example on the way back from a recipe. undefined when it is for another week or other choices. */
export function rememberedFor(week: Week): Suggestion | undefined {
  const { suggestion } = recall<Memory>();
  if (suggestion?.week !== week.name) return undefined;
  return !week.plan || suggestion.choices === choicesOf(week) ? suggestion : undefined;
}

function firstFor(week: Week, recipes: readonly AnyRecipe[]): { readonly suggestion?: Suggestion | undefined; readonly weekIds: readonly string[] } {
  const suggestion = rememberedFor(week);
  if (suggestion || !week.recipeIds) return { suggestion, weekIds: [] };
  return suggestionFor({ name: week.name, week, recipes, seed: seedOf(week.name) });
}

/** Remembers the suggestion. True only once, when nothing has been suggested for the week since the screen was opened. */
function isFirstShown(week: Week, suggestion: Suggestion): boolean {
  if (rememberedFor(week)?.seed === suggestion.seed) return false;
  const isFirst = recall<Memory>().suggestion?.week !== week.name;
  remember({ suggestion } satisfies Memory);
  return isFirst;
}

/** Not after a choice that was not saved. The person must read about it, and the week would not follow it. */
const canBeFilled = ({ recipeIds, problem }: Week) => recipeIds?.length === 0 && !problem;

/** The suggestions stay while the person opens recipes and changes the week. An empty week is filled the first time they are shown. */
export function useSuggestion({ recipes, week }: { readonly recipes: readonly AnyRecipe[]; readonly week: Week }) {
  const [{ suggestion, weekIds }, setLatest] = useState(() => firstFor(week, recipes));

  useEffect(() => {
    const isFirst = suggestion !== undefined && isFirstShown(week, suggestion);
    if (isFirst && canBeFilled(week)) week.replaceWith(weekIds);
  });

  const suggestAnother = () => {
    if (!week.recipeIds) return;
    const another = suggestionFor({ name: week.name, week: { ...week, recipeIds: [] }, recipes, seed: anySeed() });
    if (another.weekIds.length === 0) return;
    setLatest(another);
    week.replaceWith(another.weekIds);
  };
  return { suggestion, suggestAnother };
}
