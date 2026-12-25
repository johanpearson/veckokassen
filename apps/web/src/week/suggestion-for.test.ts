import { expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { choicesOf, limitsFor, suggestionFor } from "./suggestion-for";
import type { WeekPlan } from "./week-plan";

const plan: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, priceLevel: "any", budget: 900 };
const recipes: AnyRecipe[] = Array.from({ length: 9 }, (_, index) => ({
  id: `vego ${index}`,
  title: `Vego ${index}`,
  minutes: 45,
  servings: 4,
  url: null,
  householdId: null, receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z",
  ingredients: [{ status: "clear", original: "2 dl ris", item: "ris", amount: 2, unit: "dl" }],
  tags: ["vego"],
  hearts: [],
}));
const week = { recipeIds: [], lastWeekIds: [], plan, exclusions: { allergies: [], dislikes: [], isChangeLost: false } };
const suggested = (swappedOut: readonly string[]) => suggestionFor({ name: "2026-W53", week, recipes, seed: 1, swappedOut }).suggestion;

test("BR-2-C det bortbytta föreslås inte igen", () => {
  const { recipeIds, count } = suggested(["vego 3", "vego 5"]);
  expect(count).toBe(7);
  expect(recipeIds).not.toContain("vego 3");
  expect(recipeIds).not.toContain("vego 5");
});

test("BR-2-C det bortbytta kommer inte tillbaka ens när veckan inte går ihop utan det", () => {
  expect(suggested(["vego 3", "vego 5", "vego 7"])).toMatchObject({ count: 0, recipeIds: [] });
});

test("BR-5-B så billigt som möjligt visar det billigaste per portion först, och det som saknar pris sist", () => {
  const costing = (id: string, item: string, amount: number, servings = 4): AnyRecipe => ({ ...recipes[0]!, id, servings, ingredients: [{ status: "clear", original: "", item, amount, unit: "dl" }] });
  const bank = [costing("okänt", "drakfrukt", 1), costing("dyrt", "ris", 8), costing("billigt", "ris", 2), costing("stort", "ris", 6, 6), costing("mellan", "ris", 5)];
  const cheapest = { ...week, recipeIds: ["mellan"], plan: { ...plan, dinners: 2, priceLevel: "cheapest" as const } };
  expect(suggestionFor({ name: "2026-W53", week: cheapest, recipes: bank, seed: 1, swappedOut: [] }).suggestion.recipeIds).toEqual(["billigt", "stort", "mellan", "dyrt", "okänt"]);
});

test("BR-5-B ett byte mellan budget och så billigt som möjligt ger nya förslag, men inte ett nytt belopp", () => {
  const choicesWith = (change: Partial<WeekPlan>) => choicesOf({ ...week, plan: { ...plan, ...change } });
  expect(choicesWith({ priceLevel: "cheapest" })).not.toBe(choicesWith({ priceLevel: "budget" }));
  expect(choicesWith({ priceLevel: "budget", budget: 500 })).toBe(choicesWith({}));
});

test("BR-2-D alla recept som passar visas, även när veckan redan har recept som inte gör det", () => {
  const old = Array.from({ length: 7 }, (_, index) => `gammalt ${index}`);
  const { recipeIds } = suggestionFor({ name: "2026-W53", week: { ...week, recipeIds: old }, recipes, seed: 1, swappedOut: [] }).suggestion;
  expect(recipeIds).toHaveLength(16);
});

test("BR-2-D det bortbytta räknas inte bland dem som passar, varken nu eller om ni lättar på ett val", () => {
  const fish = { ...plan, fisk: 1 as const };
  const limitsWithout = (swappedOut: readonly string[]) => limitsFor({ week: { ...week, plan: fish }, recipes, swappedOut });
  expect(limitsWithout([])).toEqual({ count: 0, easing: { eased: [{ kind: "frequency", type: "fisk", from: 1 }], count: 9 } });
  expect(limitsWithout(["vego 3"]).easing?.count).toBe(8);
});

test("BR-11-A ett recept ur startpaketet är kvar i veckan, men inget annat ur det tränger undan hushållets egna", () => {
  const fish = ["fisk 1", "fisk 2"].map((id): AnyRecipe => ({ ...recipes[0]!, id, tags: ["fisk"] }));
  const own = Array.from({ length: 11 }, (_, index): AnyRecipe => ({ ...recipes[0]!, id: `eget ${index}`, householdId: "a" }));
  const chosen = { ...week, recipeIds: ["fisk 1"], plan: { ...plan, fisk: 1 as const } };
  for (let seed = 0; seed < 10; seed += 1) {
    const { recipeIds } = suggestionFor({ name: "2026-W53", week: chosen, recipes: [...fish, ...own], seed, swappedOut: [] }).suggestion;
    expect(recipeIds[0]).toBe("fisk 1");
    expect(recipeIds.slice(1).toSorted()).toEqual(own.map(({ id }) => id).toSorted());
  }
});
