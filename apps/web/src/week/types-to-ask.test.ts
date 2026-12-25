import type { RecipeTag } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { AnyRecipe } from "../recipes/saved-recipes";
import { typesToAsk } from "./types-to-ask";
import type { WeekPlan } from "./week-plan";

const now = Date.parse("2026-12-26T12:00:00Z");
const plan: WeekPlan = { adults: 2, children: [], dinners: 7, lunchboxes: 0, fisk: null, vego: null, kyckling: null, nöt: null, fläsk: null, snabb: false, enkel: false, långkok: false, matlåda: false, priceLevel: "any", budget: 900 };
const fetched = (id: string, change: Partial<AnyRecipe> = {}): AnyRecipe => ({
  id, title: id, minutes: 45, servings: 4, url: "https://www.exempel.se", householdId: "a", receptapiSlug: id, statedAllergies: [], addedAt: "2026-12-25T12:00:00Z",
  ingredients: [{ status: "clear", original: "2 dl ris", item: "ris", amount: 2, unit: "dl" }], tags: ["vego"] satisfies RecipeTag[], hearts: [], ...change,
});
const asked = (recipes: readonly AnyRecipe[], change: Partial<WeekPlan> = {}, lastWeekIds: readonly string[] = []) =>
  typesToAsk({ week: { name: "2026-W53", plan: { ...plan, ...change }, recipeIds: [], lastWeekIds, exclusions: { allergies: ["mjölk"], dislikes: [], isChangeLost: false } }, recipes, swappedOut: [], now });

test("BR-11-A högst tre mattyper söks, och bara sådana som får vara med", () => {
  const types = asked([], { fisk: 0, vego: 0 });
  expect(types.toSorted()).toEqual(["fläsk", "kyckling", "nöt"]);
  expect(asked([])).toHaveLength(3);
});

test("BR-11-A mattyperna turas om från vecka till vecka", () => {
  const typesIn = (name: string) => typesToAsk({ week: { name, plan, recipeIds: [], lastWeekIds: [], exclusions: { allergies: [], dislikes: [], isChangeLost: false } }, recipes: [], swappedOut: [], now });
  expect(new Set(["2026-W50", "2026-W51", "2026-W52"].flatMap(typesIn)).size).toBe(5);
});

test("BR-11-A är veckans alla middagar bestämda söks bara de mattyperna", () => {
  expect(asked([], { dinners: 4, fisk: 2, vego: 2 }).toSorted()).toEqual(["fisk", "vego"]);
  expect(asked([], { dinners: 5, fisk: 2, vego: 2 })).toHaveLength(3);
});

test("BR-11-A inget hämtas när det redan finns tre nya recept att välja bland", () => {
  const three = ["a", "b", "c"].map((id) => fetched(id));
  expect(asked(three)).toEqual([]);
  expect(asked(three.slice(1))).toHaveLength(3);
});

test.each<[string, Partial<AnyRecipe>, string[]]>([
  ["är äldre än en vecka", { addedAt: "2026-12-18T12:00:00Z" }, []],
  ["kommer från en länk", { receptapiSlug: null }, []],
  ["har en osäker rad", { ingredients: [{ status: "unsure", original: "ris" }] }, []],
  ["innehåller något uteslutet", { statedAllergies: ["mjölk"] }, []],
  ["låg i förra veckan", {}, ["c"]],
])("BR-11-A ett recept som %s räknas inte som nytt att välja", (_, change, lastWeekIds) => {
  expect(asked([fetched("a"), fetched("b"), fetched("c", change)], {}, lastWeekIds)).toHaveLength(3);
});
