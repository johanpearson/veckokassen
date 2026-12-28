import { expect, test } from "vitest";
import { countWithoutNutrition, matching, type RecipeFilter } from "./recipe-filter";
import type { SavedRecipe } from "./saved-recipes";

const recipe = (title: string, origin: Partial<SavedRecipe>, original = "2 dl ris"): SavedRecipe => ({
  id: title, title, minutes: 30, servings: 4, url: null, householdId: "a", receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z", tags: null, ingredients: [{ status: "skipped", original }], ...origin,
});
const recipes = [
  recipe("Mormors köttbullar", {}, "500 g blandfärs"),
  recipe("Ugnslax", { url: "https://exempel.se/lax" }, "1 knippe dill"),
  recipe("Gemensam gryta", { householdId: null }),
];
const titles = (tab: Parameters<typeof matching>[1]["tab"], query = "") => matching(recipes, { tab, query, traits: [] }).map(({ title }) => title);

test("BR-12-B flikarna visar rätt recept", () => {
  expect(titles("all")).toEqual(["Mormors köttbullar", "Ugnslax", "Gemensam gryta"]);
  expect(titles("web")).toEqual(["Ugnslax"]);
  expect(titles("own")).toEqual(["Mormors köttbullar"]);
});

test("BR-12-B sök hittar varan när den är rättad", () => {
  const corrected = { ...recipe("Biffar", {}), ingredients: [{ status: "clear", original: "smröj 25 g", item: "smör", amount: 25, unit: "g" } as const] };
  expect(matching([corrected], { tab: "all", query: "smör", traits: [] })).toHaveLength(1);
});

test("BR-12-B sök hittar rätt och ingrediens, inom fliken", () => {
  expect(titles("all", " KÖTT ")).toEqual(["Mormors köttbullar"]);
  expect(titles("all", "dill")).toEqual(["Ugnslax"]);
  expect(titles("own", "dill")).toEqual([]);
});

/** For each portion, from the values for "Kycklingfilé" and "Ris": about 220 kcal of nearly only protein, and 700 kcal with little of it. */
const chicken = recipe("Kyckling", { ingredients: [{ status: "clear", original: "800 g kycklingfilé", item: "kycklingfilé", amount: 800, unit: "g" }] });
const rice = recipe("Ris", { url: "https://exempel.se/ris", ingredients: [{ status: "clear", original: "800 g ris", item: "ris", amount: 800, unit: "g" }] });
const counted = [...recipes, chicken, rice];
const found = (filter: Partial<RecipeFilter>) => matching(counted, { tab: "all", query: "", traits: [], ...filter }).map(({ title }) => title);

test("BR-4-D ett filter visar bara recept med uträknad näring som når gränsen, inom fliken och sökningen", () => {
  expect(found({ traits: ["proteinrik"] })).toEqual(["Kyckling"]);
  expect(found({ traits: ["kalorisnål", "proteinrik"] })).toEqual(["Kyckling"]);
  expect(found({ traits: ["proteinrik", "fiberrik"] })).toEqual([]);
  expect(found({ traits: ["proteinrik"], tab: "web" })).toEqual([]);
  expect(found({ traits: ["proteinrik"], query: "ris" })).toEqual([]);
});

test("BR-4-D recepten som saknar näring räknas inom fliken och sökningen", () => {
  expect(countWithoutNutrition(counted, { tab: "all", query: "", traits: ["proteinrik"] })).toBe(3);
  expect(countWithoutNutrition(counted, { tab: "web", query: "", traits: ["proteinrik"] })).toBe(1);
  expect(countWithoutNutrition(counted, { tab: "all", query: "kött", traits: ["proteinrik"] })).toBe(1);
});
