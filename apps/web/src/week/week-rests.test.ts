import { expect, test } from "vitest";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { WeekPlan } from "./week-plan";
import { restsIn } from "./week-rests";
import { weekTexts } from "./week.texts";

const plan: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, kalorisnål: false, proteinrik: false, fiberrik: false, priceLevel: "any", budget: 900, dearerWeekend: false, useUp: [] };
const recipe = (id: string, rows: [item: string, amount: number, unit: "dl" | "st" | "kruka"][], tags: SavedRecipe["tags"] = ["vego"]): SavedRecipe => ({
  id, title: id, minutes: 45, servings: 2, url: null, householdId: null, receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z", tags,
  ingredients: rows.map(([item, amount, unit]) => ({ status: "clear", original: item, item, amount, unit })),
});
const recipes = [recipe("a", [["crème fraiche", 1, "dl"], ["dill", 0.5, "kruka"]]), recipe("b", [["crème fraiche", 1, "dl"], ["dill", 0.5, "kruka"]]), recipe("c", [["ris", 2, "dl"]])];
const textsIn = (recipeIds: string[], change: Partial<WeekPlan> = {}, bank = recipes) => {
  const rests = restsIn({ recipeIds, dishes: [], plan: { ...plan, ...change } }, bank);
  return Object.fromEntries(bank.flatMap((each) => (rests.get(each.id) ? [[each.id, weekTexts.usesRest(rests.get(each.id) ?? [])]] : [])));
};

test("SYN-5-C säger vilka varor ett förslag använder resten av, och ändras när veckan ändras", () => {
  const text = "Använder resten av dillen och crème fraichen";
  expect(textsIn(["a"])).toEqual({ b: text });
  expect(textsIn(["b"])).toEqual({ a: text });
  expect(textsIn(["c"])).toEqual({});
  // Only the later day uses the rest.
  expect(textsIn(["b", "a"])).toEqual({ a: text });
});

test("SYN-5-C räknar med dem som äter och med matlådorna", () => {
  expect(textsIn(["a"], { adults: 4 })).toEqual({});
  const withBoxes = [recipe("a", [["crème fraiche", 0.5, "dl"]], ["matlåda"]), recipe("b", [["crème fraiche", 1, "dl"]])];
  expect(textsIn(["a"], {}, withBoxes)).toEqual({});
  expect(textsIn(["a"], { lunchboxes: 2 }, withBoxes)).toEqual({ b: "Använder resten av crème fraichen" });
});
