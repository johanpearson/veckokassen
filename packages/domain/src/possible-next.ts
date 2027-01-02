import { type CountedType, countedTypes, type Frequencies, isAtLeast, limitedTypes, type Tagged } from "./frequency.ts";
import { isSlow } from "./is-slow.ts";
import { type LastResort, lastResorts, lastResortsOf, type MaybeLastResort } from "./last-resort.ts";

/** What a week has a number of. */
type Kind = CountedType | LastResort | "långkok";

type Plannable = Tagged & MaybeLastResort;

/** What is left of the week to fill. */
interface Left {
  readonly dinners: number;
  readonly needs: ReadonlyMap<Kind, number>;
  /** Those that can go on when nothing more is needed. */
  readonly atLeast: readonly Kind[];
}

/** Recipes that count for the same kinds, so it does not matter which of them is chosen. */
interface Group {
  readonly types: readonly Kind[];
  readonly count: number;
}

/** undefined when one more recipe of these kinds is too many. */
function afterOne({ dinners, needs, atLeast }: Left, types: readonly Kind[]): Left | undefined {
  if (dinners === 0 || types.some((type) => needs.get(type) === 0 && !atLeast.includes(type))) return undefined;
  return { dinners: dinners - 1, needs: new Map([...needs].map(([type, need]) => [type, types.includes(type) ? Math.max(0, need - 1) : need])), atLeast };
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

function needsOf({ frequencies, exactly = {}, slowDishes }: WeekToFill): ReadonlyMap<Kind, number> {
  const numbers: Readonly<Partial<Record<Kind, number | null | undefined>>> = { ...frequencies, ...exactly, långkok: slowDishes };
  return new Map([...countedTypes, ...lastResorts, "långkok" as const].flatMap((kind) => (typeof numbers[kind] === "number" ? [[kind, numbers[kind]] as const] : [])));
}

const leftIn = (week: WeekToFill): Left => ({ dinners: week.dinners, needs: needsOf(week), atLeast: countedTypes.filter((type) => isAtLeast(type, week.frequencies)) });

export interface WeekToFill {
  readonly dinners: number;
  readonly frequencies: Frequencies;
  /** Exactly this many of them. Any number of one that is left out. */
  readonly exactly?: Readonly<Partial<Record<LastResort, number | undefined>>>;
  /** Exactly this many dishes of slow food, see slow-week.ts. */
  readonly slowDishes?: 0 | 1 | undefined;
  /** The id of one that stays in the week. */
  readonly weekendDish?: string | undefined;
}

/** Those besides the kinds of food that the week has a chosen number of. */
export const countedBesides = (recipe: Plannable, { exactly = {}, slowDishes }: Pick<WeekToFill, "exactly" | "slowDishes">): readonly Kind[] =>
  [...lastResortsOf(recipe).filter((kind) => exactly[kind] !== undefined), ...(slowDishes !== undefined && isSlow(recipe) ? ["långkok" as const] : [])];

/** What the recipe counts for among all that the week has a chosen number of. */
export const kindsOf = (recipe: Plannable, week: WeekToFill): readonly Kind[] =>
  [...limitedTypes(recipe, week.frequencies), ...countedBesides(recipe, week)];

/** The recipes that can be chosen next, so that the others can still fill the week with the chosen numbers. */
export function possibleNext<T extends Plannable>(recipes: readonly T[], chosen: readonly T[], week: WeekToFill): readonly T[] {
  const left = chosen.reduce<Left | undefined>((before, recipe) => before && afterOne(before, kindsOf(recipe, week)), leftIn(week));
  const groups = groupsOf(recipes, week);
  const isPossible = (key: string, { types, count }: Group) => {
    const next = left && afterOne(left, types);
    return next !== undefined && canFill([...new Map(groups).set(key, { types, count: count - 1 }).values()], next);
  };
  const possible = new Set([...groups].filter(([key, group]) => isPossible(key, group)).map(([key]) => key));
  return recipes.filter((recipe) => possible.has(String(kindsOf(recipe, week))));
}
