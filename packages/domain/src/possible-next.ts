import { type CountedType, countedTypes, type Frequencies, limitedTypes, type Tagged } from "./frequency.ts";

/** What is left of the week to fill. */
interface Left {
  readonly dinners: number;
  readonly needs: ReadonlyMap<CountedType, number>;
}

/** Recipes that count for the same kinds of food, so it does not matter which of them is chosen. */
interface Group {
  readonly types: readonly CountedType[];
  readonly count: number;
}

/** undefined when one more recipe of these kinds is too many. */
function afterOne({ dinners, needs }: Left, types: readonly CountedType[]): Left | undefined {
  if (dinners === 0 || types.some((type) => needs.get(type) === 0)) return undefined;
  return { dinners: dinners - 1, needs: new Map([...needs].map(([type, need]) => [type, types.includes(type) ? need - 1 : need])) };
}

/** Tries every number of recipes from each group. There are few groups, and at most seven dinners. */
function canFill([group, ...others]: readonly Group[], left: Left): boolean {
  if (!group) return left.dinners === 0 && [...left.needs.values()].every((need) => need === 0);
  let next: Left | undefined = left;
  for (let taken = 0; next && taken <= group.count; taken += 1) {
    if (canFill(others, next)) return true;
    next = afterOne(next, group.types);
  }
  return false;
}

function groupsOf(recipes: readonly Tagged[], frequencies: Frequencies): ReadonlyMap<string, Group> {
  const groups = new Map<string, Group>();
  for (const recipe of recipes) {
    const types = limitedTypes(recipe, frequencies);
    groups.set(String(types), { types, count: (groups.get(String(types))?.count ?? 0) + 1 });
  }
  return groups;
}

function needsOf(frequencies: Frequencies): ReadonlyMap<CountedType, number> {
  const needs = new Map<CountedType, number>();
  for (const type of countedTypes) if (frequencies[type] !== null) needs.set(type, frequencies[type]);
  return needs;
}

interface WeekToFill {
  readonly dinners: number;
  readonly frequencies: Frequencies;
}

/** The recipes that can be chosen next, so that the others can still fill the week with exactly the chosen numbers. */
export function possibleNext<T extends Tagged>(recipes: readonly T[], chosen: readonly T[], { dinners, frequencies }: WeekToFill): readonly T[] {
  const left = chosen.reduce<Left | undefined>((before, recipe) => before && afterOne(before, limitedTypes(recipe, frequencies)), { dinners, needs: needsOf(frequencies) });
  const groups = groupsOf(recipes, frequencies);
  const isPossible = (key: string, { types, count }: Group) => {
    const next = left && afterOne(left, types);
    return next !== undefined && canFill([...new Map(groups).set(key, { types, count: count - 1 }).values()], next);
  };
  const possible = new Set([...groups].filter(([key, group]) => isPossible(key, group)).map(([key]) => key));
  return recipes.filter((recipe) => possible.has(String(limitedTypes(recipe, frequencies))));
}
