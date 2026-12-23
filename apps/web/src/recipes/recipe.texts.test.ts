import { expect, test } from "vitest";
import { recipeTexts } from "./recipe.texts";

const note = (original: string) => recipeTexts.note({ status: "clear", original, item: "grädde", amount: 2, unit: "dl" });

test.each(["2 dl grädde", "Grädde 2 dl"])("BR-11-C %s behöver ingen förklaring", (original) => {
  expect(note(original)).toBeUndefined();
});

test.each(["2-3 dl grädde", "4 dl grädde", "2 dl vispad grädde", "2 dl grädde (40 %)"])("BR-11-C %s visas som den stod", (original) => {
  expect(note(original)).toBe(`I receptet: ${original}`);
});
