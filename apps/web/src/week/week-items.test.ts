import { expect, test } from "vitest";
import type { SavedRecipe } from "../recipes/saved-recipes";
import { itemsFor } from "./week-items";

const recipe = (id: string, rows: [item: string, amount: number][]): SavedRecipe => ({
  id,
  title: id,
  minutes: 20,
  servings: 2,
  url: null,
  householdId: null,
  receptapiSlug: null,
  statedAllergies: [],
  addedAt: "2026-12-01T00:00:00Z",
  ingredients: rows.map(([item, amount]) => ({ status: "clear", original: item, item, amount, unit: "g" })),
  tags: [],
});
const recipes = [recipe("måndag", [["ris", 200], ["lax", 400]]), recipe("onsdag", [["ris", 300]]), recipe("extra", [["salt", 5]])];
const dishes = [{ id: "måndag", day: 1, isSuitable: true }, { id: "onsdag", day: 3, isSuitable: false }, { id: "extra", day: null, isSuitable: false }];
const plan = { adults: 2, children: [], lunchboxes: 0 };
const amounts = (firstDay: number, lunchboxes = 0) => itemsFor({ recipes, dishes, plan: { ...plan, lunchboxes }, firstDay }).items.map(({ name, quantities }) => [name, quantities[0]?.amount]);

test("BR-7-A, BR-15-D en rätt vars dag har passerat ger inga varor, och en vara som behövs senare har mängden som då behövs", () => {
  expect(amounts(1)).toEqual(expect.arrayContaining([["ris", 500], ["lax", 400], ["salt", 5]]));
  expect(amounts(2)).toEqual(expect.arrayContaining([["ris", 300], ["salt", 5]]));
  expect(amounts(2)).toHaveLength(2);
  expect(amounts(3)).toEqual(amounts(2));
  // A dish without a day has not been eaten.
  expect(amounts(4)).toEqual([["salt", 5]]);
});

test("BR-3-B matlådorna från en rätt som har passerat flyttas inte till de som är kvar", () => {
  expect(amounts(2, 1)).toEqual(amounts(2));
});

test("BR-7-A, BR-15-D ett alternativ som är hoplagt för hela veckan byter inte namn när en dag har passerat, så att det köpta förblir köpt", () => {
  const butter = [recipe("måndag", [["smör", 50]]), recipe("onsdag", [["smör eller margarin", 20]])];
  const left = (firstDay: number) => itemsFor({ recipes: butter, dishes, plan, firstDay }).items.map(({ name, quantities }) => [name, quantities[0]?.amount]);
  expect(left(1)).toEqual([["smör", 70]]);
  expect(left(2)).toEqual([["smör", 20]]);
});

test("SYN-6-E det som finns hemma räcker till de första rätterna, och resten köps till dagarna efter", () => {
  const left = (useUp: readonly string[], change: { readonly firstDay?: number } = {}) => itemsFor({ recipes, dishes, plan: { ...plan, useUp }, ...change }).items.filter(({ name }) => name === "ris").map(({ quantities, isPartlyAtHome }) => [quantities[0]?.amount, isPartlyAtHome]);
  // 200 g on Monday and 300 g on Wednesday.
  expect([left(["250 g ris"]), left(["250 g ris"], { firstDay: 2 })]).toEqual([[[250, undefined]], [[250, undefined]]]);
  expect([left(["100 g ris"]), left(["100 g ris"], { firstDay: 2 })]).toEqual([[[400, undefined]], [[300, undefined]]]);
  expect(left(["500 g ris"])).toEqual([]);
  expect(left(["ris"])).toEqual([[500, true]]);
});
