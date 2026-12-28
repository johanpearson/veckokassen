import { expect, test } from "vitest";
import { type PlannableRecipe, type RecipeTag, suggest, type SuggestionRequest } from "../src/index.ts";

/** "fisk 1", "fisk 2" and so on. */
const many = (count: number, tag: RecipeTag, changes: Partial<PlannableRecipe> = {}): PlannableRecipe[] =>
  Array.from({ length: count }, (_, index) => ({ id: `${tag} ${index + 1}`, tags: [tag], minutes: 45, servings: 4, ingredients: [{ status: "clear", original: "ris", item: "ris", amount: null, unit: null }], statedAllergies: [], isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, ...changes }));
const recipes = [...many(4, "fisk", { isNew: true }), ...many(200, "nöt"), ...many(20, "vego", { isSaved: true })];
const free = { fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null };
const noStyle = { snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false };

function suggested(wishes: Partial<SuggestionRequest>) {
  const answer = suggest({ recipes, dinners: 7, frequencies: free, styles: noStyle, exclusions: { allergies: [], dislikes: [] }, seed: 1, priceLevel: "any", portions: 2, lunchboxes: 0, ...wishes });
  if (answer === "tooFew") throw new Error("Ingen vecka");
  return answer;
}
const countOf = (ids: readonly string[], type: string) => ids.filter((id) => id.startsWith(type)).length;

test("BR-11-A nya recept från nätet får två platser i veckan och en bland de andra förslagen, utan att ta hjärtanas", () => {
  for (let seed = 0; seed < 20; seed += 1) {
    const { week, others } = suggested({ seed });
    expect([countOf(week, "fisk"), countOf(others, "fisk")]).toEqual([2, 1]);
    expect(countOf(week, "vego")).toBeGreaterThanOrEqual(3);
  }
});

test("BR-11-A nya recept ändrar inte hur ofta", () => {
  expect(countOf(suggested({ frequencies: { ...free, fisk: 1 } }).week, "fisk")).toBe(1);
});

test("BR-11-A nya recept går inte före den stil som är vald", () => {
  const { week, others } = suggested({ recipes: [...recipes, ...many(12, "kyckling", { minutes: 20 })], styles: { ...noStyle, snabb: true } });
  expect(countOf([...week, ...others], "fisk")).toBe(0);
});
