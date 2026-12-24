import { expect, test } from "vitest";
import { checkOf } from "./check-of";
import { rowsToCheck } from "./rows-to-check";
import type { CheckedRecipe } from "./sample";

const recipe = (originals: string[], wrong: string[] = []): CheckedRecipe => ({
  id: "1",
  title: "Gryta",
  url: null,
  householdId: null,
  ingredients: originals.map((original) => ({ status: "unsure", original })),
  check: { total: originals.length, unsure: 0, wrong },
});

test("BR-11-D en rad som står två gånger i receptet markeras var för sig", () => {
  const rows = rowsToCheck(recipe(["1 dl ris", "1 dl ris"])).map((row, index) => ({ ...row, isWrong: index === 0 }));
  expect(checkOf(rows)).toEqual({ total: 2, unsure: 0, wrong: ["1 dl ris"] });
});

test("BR-11-D en rad som var fel men har blivit osäker räknas bara som osäker", () => {
  const rows = rowsToCheck(recipe(["en rejäl näve bladpersilja", "1 dl ris"], ["en rejäl näve bladpersilja"]));
  expect(checkOf(rows)).toEqual({ total: 2, unsure: 1, wrong: [] });
});

test("BR-11-D bara så många lika rader som var fel är markerade när man kommer tillbaka", () => {
  expect(rowsToCheck(recipe(["1 dl ris", "1 dl ris"], ["1 dl ris"])).map(({ isWrong }) => isWrong)).toEqual([true, false]);
});

test("BR-11-D en underrubrik räknas som rätt, men går att markera som fel", () => {
  const rows = rowsToCheck(recipe(["salt", "Tomatsalsa", "4 tomater"]));
  expect(rows[1]).toMatchObject({ isHeading: true, interpretation: { item: "Tomatsalsa" } });
  expect(checkOf(rows)).toEqual({ total: 3, unsure: 0, wrong: [] });
  const marked = { total: 3, unsure: 0, wrong: ["Tomatsalsa"] };
  expect(checkOf(rowsToCheck({ ...recipe(["salt", "Tomatsalsa", "4 tomater"]), check: marked }))).toEqual(marked);
});
