import { expect, test } from "vitest";
import { forPortions, portionsFor } from "@veckokassen/domain";

test.each([
  ["en vuxen", { adults: 1, children: [] }, 1],
  ["ett barn 1-3 år", { adults: 1, children: ["child_1_3"] }, 1.4],
  ["ett barn 4-9 år", { adults: 1, children: ["child_4_9"] }, 1.7],
  ["ett barn 10-17 år", { adults: 1, children: ["child_10_17"] }, 2],
  // Added as decimals, this is 4.1000000000000005.
  ["två vuxna och ett barn i varje ålder", { adults: 2, children: ["child_1_3", "child_4_9", "child_10_17"] }, 4.1],
] as const)("BR-1-A portioner för %s", (_name, eaters, portions) => {
  expect(portionsFor(eaters)).toBe(portions);
});

test("BR-3-A en matlåda är en vuxenportion utöver dem som äter middagen", () => {
  expect(portionsFor({ adults: 2, children: ["child_1_3"] }, 4)).toBe(6.4);
});

const recipe = {
  servings: 4,
  ingredients: [
    { original: "600 g laxfilé", amount: 600 },
    { original: "1 citron", amount: 1 },
    { original: "salt", amount: null },
    { original: "jordnötter till servering" },
  ],
};

test("BR-1-A mängden är receptets mängd delat med dess portioner gånger de portioner som behövs", () => {
  expect(forPortions(recipe, 2.4)).toEqual([
    { original: "600 g laxfilé", amount: 360 },
    { original: "1 citron", amount: 0.6 },
    { original: "salt", amount: null },
    { original: "jordnötter till servering" },
  ]);
});

test("BR-1-A samma antal portioner som receptet ger receptets mängder", () => {
  expect(forPortions(recipe, 4)).toEqual(recipe.ingredients);
});
