import type { CheckedRow } from "../check/rows-to-check";
import { siteOf } from "../recipes/site-of";
import { trialTexts } from "./trial.texts";
import type { Trial } from "./try-receptapi";

/** "exempel.se 2, annan.example 1", the most common first. */
function countEach(names: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts].toSorted(([, a], [, b]) => b - a).map((pair) => pair.join(" ")).join(", ");
}

/** For the issue, so nothing that is written in a recipe may be here. */
export function summaryOf(trial: Trial, rowsByRecipe: readonly (readonly CheckedRow[])[]): string[] {
  const { searches, recipes, stopped } = trial;
  const rows = rowsByRecipe.flat().filter(({ isHeading, isWrong }) => !isHeading || isWrong);
  const unsure = rows.filter(({ interpretation }) => !interpretation).length;
  const wrong = rows.filter(({ isWrong }) => isWrong).length;
  const counted = recipes.length > 0 && [
    trialTexts.rows({ recipes: recipes.length, total: rows.length, unsure, wrong }),
    trialTexts.fields({ minutes: recipes.filter(({ minutes }) => minutes !== null).length, servings: recipes.filter(({ servings }) => servings !== null).length }),
    trialTexts.sources(countEach(recipes.map(({ url }) => siteOf(url)))),
    trialTexts.tags(countEach(recipes.flatMap(({ tags }) => tags))),
  ];
  return [
    trialTexts.calls(trial),
    stopped && trialTexts.stopped(stopped, trial.remaining),
    searches.length > 0 && trialTexts.searches(searches),
    ...(counted || []),
  ].filter((line) => typeof line === "string");
}
