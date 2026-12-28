import { expect, test } from "vitest";
import { hasTraits, nutritionTraits, type NutritionTrait } from "../src/index.ts";

const portion = { kcal: 600, protein: 0, fat: 0, carbohydrates: 0, fiber: 0 };

test.each([
  // Shown in whole kcal, so 500.4 is 500 in the app.
  ["kalorisnål", "högst 500 kcal", { kcal: 500.4 }, { kcal: 500.5 }],
  // 600 kcal: 20 percent is 120 kcal, and a gram of protein is 4 kcal.
  ["proteinrik", "minst 20 procent av energin", { protein: 30 }, { protein: 29.9 }],
  // 600 kcal: 1.5 g for each 100 kcal.
  ["fiberrik", "minst 1,5 g per 100 kcal", { fiber: 9 }, { fiber: 8.9 }],
] as const)("BR-4-D %s är %s, precis på gränsen men inte precis utanför", (trait, _limit, on, outside) => {
  expect(hasTraits({ ...portion, ...on }, [trait])).toBe(true);
  expect(hasTraits({ ...portion, ...outside }, [trait])).toBe(false);
});

test("BR-4-D flera egenskaper måste alla stämma", () => {
  const both: readonly NutritionTrait[] = ["kalorisnål", "proteinrik"];
  expect(hasTraits({ ...portion, kcal: 400, protein: 20 }, both)).toBe(true);
  expect(hasTraits({ ...portion, kcal: 400, protein: 19 }, both)).toBe(false);
  expect(hasTraits({ ...portion, protein: 30 }, both)).toBe(false);
});

test("BR-4-D något helt utan energi når ingen gräns", () => {
  for (const trait of nutritionTraits) expect(hasTraits({ ...portion, kcal: 0 }, [trait])).toBe(false);
});
