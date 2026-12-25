import { expect, test } from "vitest";
import { matching } from "./recipe-filter";
import type { SavedRecipe } from "./saved-recipes";

const recipe = (title: string, origin: Partial<SavedRecipe>, original = "2 dl ris"): SavedRecipe => ({
  id: title, title, minutes: 30, servings: 4, url: null, householdId: "a", receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z", tags: null, ingredients: [{ status: "skipped", original }], ...origin,
});
const recipes = [
  recipe("Mormors köttbullar", {}, "500 g blandfärs"),
  recipe("Ugnslax", { url: "https://exempel.se/lax" }, "1 knippe dill"),
  recipe("Gemensam gryta", { householdId: null }),
];
const titles = (tab: Parameters<typeof matching>[1]["tab"], query = "") => matching(recipes, { tab, query }).map(({ title }) => title);

test("BR-12-B flikarna visar rätt recept", () => {
  expect(titles("all")).toEqual(["Mormors köttbullar", "Ugnslax", "Gemensam gryta"]);
  expect(titles("web")).toEqual(["Ugnslax"]);
  expect(titles("own")).toEqual(["Mormors köttbullar"]);
});

test("BR-12-B sök hittar varan när den är rättad", () => {
  const corrected = { ...recipe("Biffar", {}), ingredients: [{ status: "clear", original: "smröj 25 g", item: "smör", amount: 25, unit: "g" } as const] };
  expect(matching([corrected], { tab: "all", query: "smör" })).toHaveLength(1);
});

test("BR-12-B sök hittar rätt och ingrediens, inom fliken", () => {
  expect(titles("all", " KÖTT ")).toEqual(["Mormors köttbullar"]);
  expect(titles("all", "dill")).toEqual(["Ugnslax"]);
  expect(titles("own", "dill")).toEqual([]);
});
