import { type CountedType, countedTypes, type Frequencies, limitedTypes, type Tagged } from "./frequency.ts";

/** What a week has a number of. */
type Kind = CountedType | LastResort;

/** Recipes that a week should have as few of as possible. */
export type LastResort = "isReserve" | "wasLastWeek";
const lastResorts: readonly LastResort[] = ["isReserve", "wasLastWeek"];

interface Plannable extends Tagged, Partial<Readonly<Record<LastResort, boolean>>> {}

/** What is left of the week to fill. */
interface Left {
  readonly dinners: number;
  readonly needs: ReadonlyMap<Kind, number>;
}

/** Recipes that count for the same kinds, so it does not matter which of them is chosen. */
interface Group {
  readonly types: readonly Kind[];
  readonly count: number;
}

/** undefined when one more recipe of these kinds is too many. */
function afterOne({ dinners, needs }: Left, types: readonly Kind[]): Left | undefined {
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

function groupsOf(recipes: readonly Plannable[], week: WeekToFill): ReadonlyMap<string, Group> {
  const groups = new Map<string, Group>();
  for (const recipe of recipes) {
    const types = kindsOf(recipe, week);
    groups.set(String(types), { types, count: (groups.get(String(types))?.count ?? 0) + 1 });
  }
  return groups;
}

function needsOf({ frequencies, exactly = {} }: WeekToFill): ReadonlyMap<Kind, number> {
  const numbers: Readonly<Partial<Record<Kind, number | null>>> = { ...frequencies, ...exactly };
  return new Map([...countedTypes, ...lastResorts].flatMap((kind) => (typeof numbers[kind] === "number" ? [[kind, numbers[kind]] as const] : [])));
}

export interface WeekToFill {
  readonly dinners: number;
  readonly frequencies: Frequencies;
  /** Exactly this many of them. Any number of one that is left out. */
  readonly exactly?: Readonly<Partial<Record<LastResort, number>>>;
}

/** What the recipe counts for among all that the week has a chosen number of. */
export const kindsOf = (recipe: Plannable, { frequencies, exactly = {} }: WeekToFill): readonly Kind[] =>
  [...limitedTypes(recipe, frequencies), ...lastResorts.filter((kind) => exactly[kind] !== undefined && recipe[kind])];

/** The recipes that can be chosen next, so that the others can still fill the week with exactly the chosen numbers. */
export function possibleNext<T extends Plannable>(recipes: readonly T[], chosen: readonly T[], week: WeekToFill): readonly T[] {
  const left = chosen.reduce<Left | undefined>((before, recipe) => before && afterOne(before, kindsOf(recipe, week)), { dinners: week.dinners, needs: needsOf(week) });
  const groups = groupsOf(recipes, week);
  const isPossible = (key: string, { types, count }: Group) => {
    const next = left && afterOne(left, types);
    return next !== undefined && canFill([...new Map(groups).set(key, { types, count: count - 1 }).values()], next);
  };
  const possible = new Set([...groups].filter(([key, group]) => isPossible(key, group)).map(([key]) => key));
  return recipes.filter((recipe) => possible.has(String(kindsOf(recipe, week))));
}
