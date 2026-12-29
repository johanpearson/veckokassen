import { expect, test } from "vitest";
import { type Frequencies, type PlannableRecipe, type RecipeTag, suggest, typeCounts } from "../src/index.ts";

const many = (tag: RecipeTag, count: number, changes: Partial<PlannableRecipe> = {}): PlannableRecipe[] =>
  Array.from({ length: count }, (_, index) => ({ id: `${tag} ${index}`, tags: [tag], minutes: 45, servings: 4, ingredients: [{ status: "clear", original: "ris", item: "ris", amount: null, unit: null }], statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes }));

const free: Frequencies = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };

/** The kinds of food in a week with seven dinners. undefined when there is no such week. */
function weekOf(recipes: readonly PlannableRecipe[], wanted: Partial<Frequencies>) {
  const frequencies = { ...free, ...wanted };
  const styles = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };
  const answer = suggest({ recipes, dinners: 7, frequencies, styles, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0 });
  return answer === "tooFew" ? undefined : answer.week.map((id) => id.split(" ")[0]);
}
const chickenIn = (recipes: readonly PlannableRecipe[]) => weekOf(recipes, { kyckling: 1, atLeast: ["kyckling"] })?.filter((type) => type === "kyckling").length;

test("BR-1-D minst 1 kyckling ger en kycklingrätt även när alla andra går före", () => {
  expect(chickenIn([...many("vego", 9, { isSaved: true }), ...many("kyckling", 9, { isReserve: true })])).toBe(1);
});

test("BR-1-D minst 1 kyckling ger fler när de andra inte räcker", () => {
  expect(chickenIn([...many("vego", 2), ...many("kyckling", 9)])).toBeGreaterThanOrEqual(5);
});

test("BR-1-D minst 1 kyckling ger ingen vecka utan kyckling", () => {
  expect(chickenIn(many("vego", 9))).toBeUndefined();
});

test("BR-1-D 0 betyder aldrig, även om mattypen är sparad som minst", () => {
  expect(weekOf([...many("fisk", 9, { isSaved: true }), ...many("vego", 9)], { fisk: 0, atLeast: ["fisk"] })).not.toContain("fisk");
});

test("BR-1-D fler än minst följer valet, men färre gör det inte", () => {
  expect(typeCounts(many("fisk", 3), { ...free, fisk: 2, vego: 1, atLeast: ["fisk", "vego"] })).toEqual([
    { type: "fisk", count: 3, wanted: 2, isAtLeast: true, isFollowed: true },
    { type: "vego", count: 0, wanted: 1, isAtLeast: true, isFollowed: false },
  ]);
});
