import { expect, test } from "vitest";
import { moreTexts } from "./more.texts";

test("BR-11-E svaret säger hur många nya recept det blev, eller varför det inte blev några", () => {
  expect(moreTexts.answer(["a"], "failed")).toBe("Ett nytt recept ligger sist bland förslagen.");
  expect(moreTexts.answer(["a", "b"], "nothing")).toBe("2 nya recept ligger sist bland förslagen.");
  expect(moreTexts.answer([], "usedUp")).toMatch(/^Dagens hämtningar från ReceptAPI är slut\./u);
});
