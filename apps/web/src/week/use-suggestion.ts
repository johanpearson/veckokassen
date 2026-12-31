import { useEffect, useState } from "react";
import { isSameWeek, toUseUp } from "@veckokassen/domain";
import { recall, remember } from "../navigation/memory";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { choicesOf, limitsFor, type Suggestion, suggestionFor } from "./suggestion-for";
import { laidOut } from "./lay-out";
import { planLeft } from "./plan-left";
import { type LatestSwap, swapIn, type Swapping, withSwap } from "./swap-in";
import { swappedOut } from "./swapped-out";
import type { Week } from "./use-week";
import { weekTexts } from "./week.texts";
import { forgetWeekToFill, isAskedToFill } from "./week-to-fill";

interface Memory {
  readonly suggestion: Suggestion;
  /** The person has asked for a week, but no week follows the choices. */
  readonly isWaiting?: boolean;
}

/** The same for everyone in the household, so that two phones do not fill the week with different recipes. */
export const seedOf = (week: string) => Number(week.replace("-W", ""));
const anySeed = () => Math.floor(Math.random() * 2 ** 31);

/** What was shown here before, for example on the way back from a recipe. undefined when it is for another week or other choices, or when the person has asked for a new one. */
export function rememberedFor(week: Week): Suggestion | undefined {
  const { suggestion } = recall<Memory>();
  if (suggestion?.week !== week.name || isAskedToFill(week.name)) return undefined;
  return !week.plan || suggestion.choices === choicesOf(week) ? suggestion : undefined;
}

interface Shown {
  readonly suggestion?: Suggestion | undefined;
  readonly weekIds: readonly string[];
  /** The one of them that is for the weekend, when it may cost more. */
  readonly dearerDish?: string | undefined;
  readonly latestSwap?: LatestSwap;
  /** The person has asked for another week, and there is none. */
  readonly hasNoOther?: boolean;
}

function firstFor(week: Week, recipes: readonly AnyRecipe[]): Shown {
  const suggestion = rememberedFor(week);
  if (suggestion || !week.recipeIds) return { suggestion, weekIds: [] };
  return suggestionFor({ name: week.name, week, recipes, seed: seedOf(week.name), swappedOut: swappedOut(week) });
}

/** The cheapest week is the same each time, so it needs to know which ones the person has seen. */
const seenIn = (week: Week): readonly (readonly string[])[] =>
  week.plan?.priceLevel === "cheapest" && week.recipeIds?.length ? [...(rememberedFor(week)?.seenWeeks ?? []), week.recipeIds] : [];

/** So that a phone with many recipes does not stop for long. */
const mostOnWeekend = 5;

/** For the days that are left, since the dishes on those that have passed go too. "none" when every week that is nearly as cheap has been seen. */
function anotherFor(week: Week, recipes: readonly AnyRecipe[], notOnWeekend: readonly string[] = []): Shown | "none" | undefined {
  if (!week.recipeIds) return undefined;
  const seenWeeks = seenIn(week);
  const another = suggestionFor({ name: week.name, week: { ...week, recipeIds: [], plan: planLeft(week.plan, { ...week, dishes: [] }) }, recipes, seed: anySeed(), swappedOut: swappedOut(week), seenWeeks, notOnWeekend });
  if (!seenWeeks.some((seen) => isSameWeek(another.weekIds, seen))) return another;
  // The rest of the week can be the only one that is as cheap, but with another dish on the weekend it is another week.
  return another.dearerDish && notOnWeekend.length < mostOnWeekend ? anotherFor(week, recipes, [...notOnWeekend, another.dearerDish]) : "none";
}

/** The whole week, on the days that are left. false when it cannot be changed now. */
const layOut = (week: Week, { weekIds, dearerDish }: Shown, recipes: readonly AnyRecipe[]) =>
  week.recipeIds !== undefined && week.replaceWith(laidOut(weekIds.flatMap((id) => recipes.filter((recipe) => recipe.id === id)), { ...week, recipeIds: [] }, { dearerDish, useUp: toUseUp(week.plan.useUp).useUp }));

/** Remembers the suggestion. True once after the person has asked for it, or for the next choices when nothing could be suggested then. */
function isToBeFilled(week: Week, suggestion: Suggestion): boolean {
  if (rememberedFor(week)?.seed === suggestion.seed) return false;
  const isAsked = isAskedToFill(week.name) || recall<Memory>().isWaiting === true;
  const isWaiting = isAsked && suggestion.count === 0;
  forgetWeekToFill();
  remember({ suggestion, isWaiting } satisfies Memory);
  return isAsked && !isWaiting;
}

/** Not after a choice that was not saved. The person must read about it, and the week would not follow it. Nor when somebody has just cleared the week. */
const canBeFilled = ({ recipeIds, problem, clearing }: Week) => recipeIds?.length === 0 && !problem && !clearing.isCleared;

/** From what is remembered, since more can have changed while the week was saved. undefined when the person has left the screen. */
function rememberChange(week: Week, changed: (shown: Suggestion) => Suggestion): Suggestion | undefined {
  const shown = rememberedFor(week);
  if (!shown) return undefined;
  const suggestion = changed(shown);
  remember({ suggestion } satisfies Memory);
  return suggestion;
}

/** Last, also after what somebody else has put in the week, so that nothing moves. Counted again when there was no week, since there can be one now. */
const withFound = (ids: readonly string[], recipes: readonly AnyRecipe[], week: Week) => (shown: Suggestion): Suggestion => {
  const added = ids.filter((id) => !shown.recipeIds.includes(id));
  const { recipeIds } = week;
  const count = shown.count === 0 && recipeIds ? limitsFor({ week: { ...week, recipeIds }, recipes, swappedOut: swappedOut(week) }).count : shown.count + added.length;
  return { ...shown, recipeIds: [...new Set([...shown.recipeIds, ...(recipeIds ?? []), ...added])], count };
};

/** Without a new week the old one stays, and the screen says why. */
const isPutIn = (week: Week, shown: Shown, recipes: readonly AnyRecipe[]) => shown.weekIds.length === 0 || layOut(week, shown, recipes);

interface Asked extends Pick<Shown, "suggestion"> {
  readonly week: Week;
  readonly recipes: readonly AnyRecipe[];
  readonly setLatest: (shown: Shown) => void;
}

function swapping({ suggestion, week, recipes, setLatest }: Asked): Swapping["swap"] {
  const show = (change: LatestSwap, latest?: Pick<Shown, "latestSwap">) => {
    const next = rememberChange(week, (before) => ({ ...before, recipeIds: withSwap(before.recipeIds, change) }));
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

const addingTo = (week: Week, setLatest: (changed: (before: Shown) => Shown) => void) => (ids: readonly string[], loaded: readonly AnyRecipe[]) => {
  const suggestion = rememberChange(week, withFound(ids, loaded, week));
  if (suggestion) setLatest((before) => ({ ...before, suggestion }));
  return suggestion !== undefined;
};

/** The suggestions stay while the person opens recipes and changes the week. An empty week is only filled when the person has asked for it. */
export function useSuggestion({ recipes, week }: { readonly recipes: readonly AnyRecipe[]; readonly week: Week }) {
  const [shown, setLatest] = useState<Shown>(() => firstFor(week, recipes));
  const { suggestion, latestSwap, hasNoOther = false } = shown;

  useEffect(() => {
    const isAsked = suggestion !== undefined && isToBeFilled(week, suggestion);
    if (isAsked && canBeFilled(week)) layOut(week, shown, recipes);
  });

  const suggestAnother = () => {
    const another = anotherFor(week, recipes);
    if (another === "none") setLatest({ suggestion, weekIds: [], hasNoOther: true });
    else if (another && isPutIn(week, another, recipes)) setLatest(another);
  };
  const swap = swapping({ suggestion, week, recipes, setLatest });
  return { suggestion, suggestAnother, addFound: addingTo(week, setLatest), latestSwap, swap, notice: hasNoOther ? weekTexts.noOtherWeek : "" };
}
