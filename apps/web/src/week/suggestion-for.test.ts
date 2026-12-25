import { expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { suggestionFor } from "./suggestion-for";
import type { WeekPlan } from "./week-plan";

const plan: WeekPlan = { adults: 2, children: [], dinners: 7, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false };
const recipes: AnyRecipe[] = Array.from({ length: 9 }, (_, index) => ({
  id: `vego ${index}`,
  title: `Vego ${index}`,
  minutes: 45,
  servings: 4,
  url: null,
  householdId: null,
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
