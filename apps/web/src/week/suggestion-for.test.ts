import { expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { limitsFor, suggestionFor } from "./suggestion-for";
import type { WeekPlan } from "./week-plan";

const plan: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false };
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
