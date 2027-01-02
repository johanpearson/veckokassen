import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { type CountedType, countedTypes, isAtLeast, limitedTypes } from "./frequency.ts";
import { isSlow } from "./is-slow.ts";
import { type LastResort, lastResortsOf } from "./last-resort.ts";
import { beyondMost, mainWareOf } from "./main-ware.ts";

type Recipes = readonly PlannableRecipe[];
type Choices = Pick<SuggestionRequest, "dinners" | "frequencies" | "slowDishes">;

/** Each is more than a week of what comes after it: rather one from last week than a third dinner with the same main ware, rather one from the week before than from last week, and rather one from the reserve than any of them. */
const penalties = { reserve: 1, 4: 8, 3: 8 ** 2, 2: 8 ** 3, 1: 8 ** 4 } as const satisfies Record<LastResort, number>;
const sameMainWare = 8 ** 5;

/** What a week can have a chosen number of. */
type Counted = CountedType | "långkok";
const counted: readonly Counted[] = [...countedTypes, "långkok"];

/** What in a recipe has a chosen number. */
interface Kinds {
  readonly exact: readonly Counted[];
  /** More of them is fine too. */
  readonly atLeast: readonly CountedType[];
}

/** In a week that has a chosen number of them. */
const countsAsSlow = (recipe: PlannableRecipe, { slowDishes }: Choices) => slowDishes !== undefined && isSlow(recipe);

function kindsIn(recipe: PlannableRecipe, choices: Choices): Kinds {
  const { frequencies } = choices;
  const types = limitedTypes(recipe, frequencies);
  return { exact: [...types.filter((type) => !isAtLeast(type, frequencies)), ...(countsAsSlow(recipe, choices) ? ["långkok" as const] : [])], atLeast: types.filter((type) => isAtLeast(type, frequencies)) };
}

/** Recipes that are the same for the numbers of the week. */
interface Group {
  readonly kinds: Kinds;
  readonly penalty: number;
  readonly count: number;
}

// possibleNext answers a simpler question for the many weeks that cheapestWeek tries. This one also compares how good the weeks are, which takes longer.
/** What is left of the week to fill, as a number with three bits for the dinners and three for each kind of food and for slow food. None is ever more than 7. */
type Left = number;
const unitOf = (type: Counted) => 8 ** (counted.indexOf(type) + 1);
const has = (left: Left, unit: number) => Math.floor(left / unit) % 8 > 0;

/** undefined when one more recipe of these kinds is too many. */
function afterOne(left: Left, { exact, atLeast }: Kinds): Left | undefined {
  const isNeeded = (type: Counted) => has(left, unitOf(type));
  return has(left, 1) && exact.every(isNeeded) ? [...exact, ...atLeast.filter(isNeeded)].reduce((sum, type) => sum - unitOf(type), left - 1) : undefined;
}

/** The lowest penalty for each way to fill a part of the week. */
type Ways = ReadonlyMap<Left, number>;

function lowest(ways: Iterable<readonly [Left, number]>): Ways {
  const best = new Map<Left, number>();
  for (const [left, penalty] of ways) if (penalty < (best.get(left) ?? Number.POSITIVE_INFINITY)) best.set(left, penalty);
  return best;
}

const withOneMore = (ways: Ways, { kinds, penalty }: Group): Ways =>
  lowest([...ways].flatMap(([left, before]) => {
    const after = afterOne(left, kinds);
    return after === undefined ? [] : [[after, before + penalty] as const];
  }));

/** The ways after some of the recipes with one main ware, by how many of them there are in the week. */
function withGroup(byCount: readonly Ways[], group: Group): readonly Ways[] {
  const all = byCount.map((ways) => [...ways]);
  let moved = byCount;
  for (let taken = 1; taken <= group.count && moved.some((ways) => ways.size > 0); taken += 1) {
    moved = moved.map((ways) => withOneMore(ways, group));
    moved.forEach((ways, count) => (all[count + taken] ??= []).push(...ways));
  }
  return all.map(lowest);
}

/** By main ware, and then by what else the week counts. */
function groupsOf(recipes: Recipes, choices: Choices): ReadonlyMap<string | undefined, ReadonlyMap<string, Group>> {
  const groups = new Map<string | undefined, Map<string, Group>>();
  for (const recipe of recipes) {
    const same = groups.get(mainWareOf(recipe)) ?? new Map<string, Group>();
    const key = keyOf(recipe, choices);
    same.set(key, { kinds: kindsIn(recipe, choices), penalty: penaltyOf(recipe), count: (same.get(key)?.count ?? 0) + 1 });
    groups.set(mainWareOf(recipe), same);
  }
  return groups;
}

const penaltyOf = (recipe: PlannableRecipe) => lastResortsOf(recipe).reduce((sum, kind) => sum + penalties[kind], 0);
const keyOf = (recipe: PlannableRecipe, choices: Choices) => `${String(limitedTypes(recipe, choices.frequencies))} ${countsAsSlow(recipe, choices)} ${penaltyOf(recipe)}`;

/** The lowest penalty of all weeks with the chosen recipes. Infinity when there is no such week. */
function lowestPenalty(recipes: Recipes, chosen: Recipes, choices: Choices): number {
  const { dinners, frequencies, slowDishes = 0 } = choices;
  const start = countedTypes.reduce((sum, type) => sum + (frequencies[type] ?? 0) * unitOf(type), dinners + slowDishes * unitOf("långkok"));
  const left = chosen.reduce<Left | undefined>((before, recipe) => (before === undefined ? before : afterOne(before, kindsIn(recipe, choices))), start);
  if (left === undefined) return Number.POSITIVE_INFINITY;
  let ways: Ways = new Map([[left, chosen.reduce((sum, recipe) => sum + penaltyOf(recipe), 0)]]);
  const groups = groupsOf(recipes.filter((recipe) => !chosen.includes(recipe)), choices);
  // Also those that only the chosen recipes have.
  for (const ware of new Set([...groups.keys(), ...chosen.map(mainWareOf)])) {
    const before = chosen.filter((recipe) => mainWareOf(recipe) === ware).length;
    const byCount = [...(groups.get(ware)?.values() ?? [])].reduce(withGroup, [ways]);
    const penalty = (count: number) => (ware === undefined ? 0 : beyondMost(before + count) * sameMainWare);
    ways = lowest(byCount.flatMap((each, count) => [...each].map(([after, sum]) => [after, sum + penalty(count)] as const)));
  }
  return ways.get(0) ?? Number.POSITIVE_INFINITY;
}

/** Whether a recipe can come next, so that the others can still fill one of the best weeks: as few as possible beyond two with the same main ware, then from the latest weeks, and then from the reserve. The kept ones are in the week whatever they are. */
export function inBestWeek(recipes: Recipes, choices: Choices, kept: Recipes = []) {
  const best = lowestPenalty(recipes, kept, choices);
  return (chosen: Recipes) => {
    const known = new Map<string, boolean>();
    return (recipe: PlannableRecipe): boolean => {
      const key = `${mainWareOf(recipe)} ${keyOf(recipe, choices)}`;
      const isBest = known.get(key) ?? lowestPenalty(recipes, [...chosen, recipe], choices) === best;
      known.set(key, isBest);
      return isBest;
    };
  };
}
