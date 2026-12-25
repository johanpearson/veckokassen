import { expect, test } from "vitest";
import { readAgain } from "./read-again";
import type { RecipeRow } from "./saved-recipes";

test("BR-11-D en rad som var osäker när den sparades tolkas om, och bara den", () => {
  const changed: RecipeRow = { status: "clear", original: "2 ägg", item: "ankägg", amount: 3, unit: "st" };
  const skipped: RecipeRow = { status: "skipped", original: "2 dl ris" };
  const { ingredients } = readAgain({ ingredients: [{ status: "unsure", original: "1 mogen avokado" }, { status: "unsure", original: "obegripligt 5 x" }, changed, skipped] });
  expect(ingredients).toEqual([
    { status: "clear", original: "1 mogen avokado", item: "avokado", amount: 1, unit: "st" },
    { status: "unsure", original: "obegripligt 5 x" },
    changed,
    skipped,
  ]);
});
