import { useEffect, useState } from "react";
import { recall, remember } from "../navigation/memory";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { choicesOf, type Suggestion, suggestionFor } from "./suggestion-for";
import { laidOut } from "./lay-out";
import { planLeft } from "./plan-left";
import { type LatestSwap, swapIn, type Swapping, withSwap } from "./swap-in";
import { swappedOut } from "./swapped-out";
import type { Week } from "./use-week";

interface Memory {
  readonly suggestion: Suggestion;
}

/** The same for everyone in the household, so that two phones do not fill the week with different recipes. */
export const seedOf = (week: string) => Number(week.replace("-W", ""));
const anySeed = () => Math.floor(Math.random() * 2 ** 31);

/** What was shown here before, for example on the way back from a recipe. undefined when it is for another week or other choices. */
export function rememberedFor(week: Week): Suggestion | undefined {
  const { suggestion } = recall<Memory>();
  if (suggestion?.week !== week.name) return undefined;
  return !week.plan || suggestion.choices === choicesOf(week) ? suggestion : undefined;
}

interface Shown {
  readonly suggestion?: Suggestion | undefined;
  readonly weekIds: readonly string[];
  readonly latestSwap?: LatestSwap;
}

function firstFor(week: Week, recipes: readonly AnyRecipe[]): Shown {
  const suggestion = rememberedFor(week);
  if (suggestion || !week.recipeIds) return { suggestion, weekIds: [] };
  return suggestionFor({ name: week.name, week, recipes, seed: seedOf(week.name), swappedOut: swappedOut(week) });
}

/** For the days that are left, since the dishes on those that have passed go too. */
const anotherFor = (week: Week, recipes: readonly AnyRecipe[]): Shown | undefined =>
  week.recipeIds && suggestionFor({ name: week.name, week: { ...week, recipeIds: [], plan: planLeft(week.plan, { ...week, dishes: [] }) }, recipes, seed: anySeed(), swappedOut: swappedOut(week) });

/** The whole week, on the days that are left. false when it cannot be changed now. */
const layOut = (week: Week, ids: readonly string[], recipes: readonly AnyRecipe[]) =>
  week.recipeIds !== undefined && week.replaceWith(laidOut(ids.flatMap((id) => recipes.filter((recipe) => recipe.id === id)), { ...week, recipeIds: [] }));

/** Remembers the suggestion. True the first time since the screen was opened, and again for new choices when nothing could be suggested before. */
function isFirstShown(week: Week, suggestion: Suggestion): boolean {
  if (rememberedFor(week)?.seed === suggestion.seed) return false;
  const before = recall<Memory>().suggestion;
  const isFirst = before?.week !== week.name || before.count === 0;
  remember({ suggestion } satisfies Memory);
  return isFirst;
}

/** Not after a choice that was not saved. The person must read about it, and the week would not follow it. Nor when somebody has just cleared the week. */
const canBeFilled = ({ recipeIds, problem, clearing }: Week) => recipeIds?.length === 0 && !problem && !clearing.isCleared;

/** From what is remembered, since more can have changed while the week was saved. undefined when the person has left the screen. */
function rememberSwap(week: Week, change: LatestSwap): Suggestion | undefined {
  const shown = rememberedFor(week);
  if (!shown) return undefined;
  const suggestion = { ...shown, recipeIds: withSwap(shown.recipeIds, change) };
  remember({ suggestion } satisfies Memory);
  return suggestion;
}

/** Without a new week the old one stays, and the screen says why. */
const isPutIn = (week: Week, { weekIds }: Shown, recipes: readonly AnyRecipe[]) => weekIds.length === 0 || layOut(week, weekIds, recipes);

interface Asked extends Pick<Shown, "suggestion"> {
  readonly week: Week;
  readonly recipes: readonly AnyRecipe[];
  readonly setLatest: (shown: Shown) => void;
}

function swapping({ suggestion, week, recipes, setLatest }: Asked): Swapping["swap"] {
  const show = (change: LatestSwap, latest?: Pick<Shown, "latestSwap">) => {
    const next = rememberSwap(week, change);
    if (next) setLatest({ suggestion: next, weekIds: [], ...latest });
  };
  return (from, target) => {
    // Another number on each phone, or two who swap at the same time would always get the same recipe.
    const swapped = swapIn({ suggestion, week, recipes, from, target, seed: anySeed(), onFailure: ({ from: before, to }) => show({ from: to, to: before }) });
    if (typeof swapped === "string") return swapped;
    show(swapped, { latestSwap: swapped });
    return "swapped";
  };
}

/** The suggestions stay while the person opens recipes and changes the week. An empty week is filled the first time they are shown. */
export function useSuggestion({ recipes, week }: { readonly recipes: readonly AnyRecipe[]; readonly week: Week }) {
  const [{ suggestion, weekIds, latestSwap }, setLatest] = useState<Shown>(() => firstFor(week, recipes));

  useEffect(() => {
    const isFirst = suggestion !== undefined && isFirstShown(week, suggestion);
    if (isFirst && canBeFilled(week)) layOut(week, weekIds, recipes);
  });

  const suggestAnother = () => {
    const another = anotherFor(week, recipes);
    if (another && isPutIn(week, another, recipes)) setLatest(another);
  };
  const swap = swapping({ suggestion, week, recipes, setLatest });
  return { suggestion, suggestAnother, latestSwap, swap };
}
