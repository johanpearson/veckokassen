import { expect, test } from "vitest";
import { measuredText } from "./measured.texts";
import { recipeTexts } from "./recipe.texts";

/** What is under "2 dl grädde" in the list, when those who eat need another amount than the recipe has. */
const note = (original: string, { amount = 2, needed = amount, servings = 4 }: { amount?: number; needed?: number; servings?: number } = {}) =>
  recipeTexts.note({ row: { status: "clear", original, item: "grädde", amount, unit: "dl" }, amount: measuredText({ amount: needed, unit: "dl" }), servings });

test.each(["2 dl grädde", "Grädde 2 dl"])("BR-11-C %s behöver ingen förklaring", (original) => {
  expect(note(original)).toBeUndefined();
});

test.each(["2-3 dl grädde", "4 dl grädde", "2 dl vispad grädde", "2 dl grädde (40 %)"])("BR-11-C %s visas som den stod, med receptets portioner", (original) => {
  expect(note(original)).toBe(`För 4 portioner: ${original}`);
});

test("BR-3-A en mängd som skiljer sig från receptets har alltid originalraden", () => {
  expect(note("2 dl grädde", { needed: 1 })).toBe("För 4 portioner: 2 dl grädde");
  expect(note("2 dl grädde", { needed: 4, servings: 1 })).toBe("För 1 portion: 2 dl grädde");
  // Rounded, also for as many as in the recipe.
  expect(note("0,7 dl grädde", { amount: 0.7 })).toBe("För 4 portioner: 0,7 dl grädde");
});

test.each(["0,5 dl grädde", "½ dl grädde"])("BR-11-C %s säger inget mer än ½ dl", (original) => {
  expect(note(original, { amount: 0.5 })).toBeUndefined();
});
