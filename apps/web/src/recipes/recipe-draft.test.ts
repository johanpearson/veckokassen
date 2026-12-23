import { expect, test } from "vitest";
import { draftOf } from "./draft-of";
import type { ImportedRecipe } from "./import-recipe";
import { whatIsLeft } from "./recipe-draft";

const recipe: ImportedRecipe = {
  title: "Gryta", minutes: 25, servings: 4, url: "https://exempel.se/",
  ingredients: [
    { confident: true, original: "2 dl ris", item: "ris", amount: 2, unit: "dl" },
    { confident: false, original: "kycklingfilé" },
    { confident: false, original: "lite av varje" },
  ],
};
const draft = draftOf(recipe);
const skipAll = draft.ingredients.map((row) => ({ ...row, isSkipped: true }));

test("BR-11-D säger vad som är kvar innan receptet går att spara", () => {
  expect(whatIsLeft(draft)).toEqual({ title: false, minutes: false, servings: false, rows: 2, everyRowSkipped: false });
  expect(whatIsLeft(draftOf({ ...recipe, title: null, minutes: null, servings: null }))).toMatchObject({ title: true, minutes: true, servings: true });
  expect(whatIsLeft({ ...draft, ingredients: skipAll })).toMatchObject({ rows: 0, everyRowSkipped: true });
  expect(whatIsLeft({ ...draft, ingredients: draft.ingredients.slice(0, 1) })).toBeUndefined();
});

test.each(["0", "-5", "2,5", "en timme", "123456"])("BR-11-D tiden %s går inte att spara", (minutes) => {
  expect(whatIsLeft({ ...draft, minutes })).toMatchObject({ minutes: true });
});

test("BR-11-D fler än 999 portioner går inte att spara", () => {
  expect(whatIsLeft({ ...draft, servings: "1000" })).toMatchObject({ servings: true });
});
