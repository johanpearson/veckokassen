import { expect, test } from "vitest";
import { nutritionTexts } from "./nutrition.texts";

test("BR-4-A värdena visas i hela kcal och gram", () => {
  const values = nutritionTexts.values({ kcal: 1234.4, protein: 35.5, fat: 0.4, carbohydrates: 60, fiber: 7.2 });
  expect(values.map(([, value]) => value.replace(/\s/gu, " "))).toEqual(["1 234 kcal", "36 g", "0 g", "60 g", "7 g"]);
});

test("BR-4-B BR-4-C raderna namnges som de stod i receptet", () => {
  expect(nutritionTexts.unknown(["4 skivor bröd", "1 dl salsa"])).toContain(": 4 skivor bröd och 1 dl salsa.");
  expect(nutritionTexts.similar([{ row: "1 dl rårörda lingon", to: "lingonsylt" }, { row: "4 skivor bröd", to: "vitt formbröd" }])).toBe(
    "Räknat som liknande vara: 1 dl rårörda lingon (lingonsylt) och 4 skivor bröd (vitt formbröd).",
  );
  expect(nutritionTexts.leftOut(["2 msk kalvfond"])).toBe("Inte medräknat: 2 msk kalvfond.");
});
