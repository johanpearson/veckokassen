import { expect, test } from "vitest";
import { bestFirst, cheaperSwaps, countedTypes, type Frequencies, type PlannableRecipe, type RecipeTag, replacementFor, suggest, type SuggestionRequest, typeCounts } from "../src/index.ts";

const recipe = (id: string, changes: Partial<PlannableRecipe> = {}): PlannableRecipe => ({
  id, tags: ["vego"], minutes: 45, servings: 2, ingredients: [{ status: "clear", original: "ris", item: "ris", amount: 2, unit: "dl" }],
  statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes,
});
/** "eget 1", "eget 2" and so on. */
const some = (name: string, count: number, changes: Partial<PlannableRecipe> = {}) => Array.from({ length: count }, (_, index) => recipe(`${name} ${index + 1}`, changes));
const reserve = (count: number, changes: Partial<PlannableRecipe> = {}) => some("reserv", count, { isReserve: true, ...changes });
const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const styles = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
const requestOf = (changes: Partial<SuggestionRequest>): SuggestionRequest =>
  ({ recipes: [], dinners: 7, frequencies: free, styles, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...changes });
function suggested(changes: Partial<SuggestionRequest>) {
  const answer = suggest(requestOf(changes));
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}
const reservesIn = (ids: readonly string[]) => ids.filter((id) => id.startsWith("reserv")).length;
const levels = [{ priceLevel: "any" }, { priceLevel: "budget" }, { priceLevel: "cheapest" }] as const;

test.each(levels)("BR-11-A räcker de andra recepten har veckan inget ur reserven, hur bra det än passar annars: %j", (level) => {
  const { week, others } = suggested({ ...level, recipes: [...some("eget", 7), ...reserve(30, { tags: ["vego", "enkel"] })], styles: { ...styles, enkel: true } });
  expect(reservesIn(week)).toBe(0);
  // Up to the ten that the app promises.
  expect(others).toHaveLength(3);
});

test.each(levels)("BR-2-A reserven fyller inte på när de andra räcker till tio: %j", (level) => {
  expect(reservesIn(suggested({ ...level, recipes: [...some("eget", 11), ...reserve(30)] }).others)).toBe(0);
});

test.each(levels)("BR-11-A finns bara reserven räcker den till veckan och tio förslag: %j", (level) => {
  const { week, others } = suggested({ ...level, recipes: reserve(30) });
  expect([week.length, others.length]).toEqual([7, 3]);
});

test.each(levels)("BR-2-A hellre reserven än förra veckans recept: %j", (level) => {
  const { week } = suggested({ ...level, recipes: [...some("eget", 5), ...some("förra", 7, { weeksAgo: 1 }), ...reserve(9)] });
  expect(week.filter((id) => id.startsWith("förra"))).toEqual([]);
  expect(reservesIn(week)).toBe(2);
});

test("BR-2-C Byt ger ett recept ur reserven bara när inget annat av samma mattyp är kvar", () => {
  const request = requestOf({ recipes: [...reserve(9), ...some("eget", 2), ...some("förra", 2, { weeksAgo: 1 })] });
  const swap = { recipeId: "eget 1", isInWeek: true };
  expect(replacementFor(request, { ...swap, taken: [] })).toBe("eget 2");
  expect(replacementFor(request, { ...swap, taken: ["eget 2"] })).toMatch(/^reserv/);
});

test("BR-5-A ett billigare byte tas ur reserven bara när inget annat sänker summan", () => {
  const kronor: Readonly<Record<string, number>> = { dyr: 90, billig: 50, "reserv 1": 10 };
  const kronorFor = (week: readonly string[]) => week.reduce((sum, id) => sum + (kronor[id] ?? 0), 0);
  const swapsWith = (recipes: readonly PlannableRecipe[]) => cheaperSwaps(requestOf({ recipes: [recipe("dyr"), ...recipes] }), { week: ["dyr"], kronorFor });
  expect(swapsWith([recipe("billig"), ...reserve(1)])).toEqual([{ from: "dyr", to: "billig", kronor: 40 }]);
  expect(swapsWith(reserve(1))).toEqual([{ from: "dyr", to: "reserv 1", kronor: 80 }]);
});

test("BR-2-B reserven kommer efter de andra men före förra veckans", () => {
  const recipes = [...some("förra", 1, { weeksAgo: 1 }), ...reserve(1, { tags: ["vego", "enkel"] }), ...some("eget", 1)];
  expect(recipes.toSorted(bestFirst(requestOf({ recipes, styles: { ...styles, enkel: true } }))).map(({ id }) => id)).toEqual(["eget 1", "reserv 1", "förra 1"]);
});

const kinds: readonly (readonly RecipeTag[])[] = [["fisk"], ["vego"], ["nöt"], ["fläsk"], ["nöt", "fläsk"], ["annat"]];

/** Every choice of that many recipes, so that the planner is checked by something else than itself. */
function weeksOf(recipes: readonly PlannableRecipe[], count: number): PlannableRecipe[][] {
  if (count === 0) return [[]];
  return recipes.flatMap((first, index) => weeksOf(recipes.slice(index + 1), count - 1).map((others) => [first, ...others]));
}
const followsAll = (week: readonly PlannableRecipe[], frequencies: Frequencies) => typeCounts(week, frequencies).every(({ isFollowed }) => isFollowed);
/** From the latest weeks, and then from the reserve. The first number matters the most. */
const lastResorts = (week: readonly PlannableRecipe[]) => week.reduce((sum, { weeksAgo }) => sum + (weeksAgo ? 10 ** (5 - weeksAgo) : 0), 0) + week.filter(({ isReserve }) => isReserve).length;

function randomFrom(start: number) {
  let state = start;
  const below = (limit: number) => (state = (state * 48271) % 2147483647) % limit;
  return { below, oneOf: <T>(all: readonly T[]) => all[below(all.length)] as T };
}

test("BR-11-A med 1 000 slumpade val har veckan så få recept från de senaste veckorna som det går, det senaste minst, och sedan ur reserven, BR-1-B, BR-1-D och följer hur ofta", () => {
  const { below, oneOf } = randomFrom(103);
  let mixed = 0;
  for (let seed = 0; seed < 1000; seed += 1) {
    const recipes = Array.from({ length: 6 + below(6) }, (_, index) => recipe(`${index}`, { tags: oneOf(kinds), isReserve: below(2) === 0, isSaved: below(4) === 0, weeksAgo: oneOf([1, 2, 3, 4, ...Array<undefined>(12).fill(undefined)] as const) }));
    const frequencies = { ...Object.fromEntries(countedTypes.map((type) => [type, oneOf([0, 1, 1, 2, null, null, null])])), atLeast: countedTypes.filter(() => oneOf([true, false])) } as unknown as Frequencies;
    const request = requestOf({ recipes, dinners: 1 + below(5), frequencies, seed, priceLevel: below(2) === 0 ? "cheapest" : "any" });
    const possible = weeksOf(recipes, request.dinners).filter((week) => followsAll(week, frequencies));
    if (possible.length === 0) continue;
    const { week: ids } = suggested(request);
    const week = recipes.filter(({ id }) => ids.includes(id));
    const fewest = Math.min(...possible.map(lastResorts));
    expect(possible, JSON.stringify({ request, ids })).toContainEqual(week);
    expect(lastResorts(week), JSON.stringify({ request, ids })).toBe(fewest);
    mixed += Number(fewest > 0);
  }
  expect(mixed).toBeGreaterThan(100);
});
