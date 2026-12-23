import { expect, test } from "vitest";
import { resultOf } from "./result";
import type { CheckedRecipe } from "./sample";

const checked = (check: CheckedRecipe["check"]): CheckedRecipe => ({ id: "1", title: "Gryta", url: null, householdId: null, ingredients: [], check });

test("BR-11-D andelen rätt räknar osäkra rader som inte rätt, och fel utan märkning för sig", () => {
  expect(resultOf([checked({ total: 10, unsure: 1, wrong: ["2 dl ris"] }), checked({ total: 10, unsure: 0, wrong: [] }), checked(undefined)])).toEqual({
    recipes: 3,
    done: 2,
    percent: 90,
    unsure: 1,
    wrong: 1,
    isEnough: false,
  });
});

test.each([
  { total: 20, wrong: 1, percent: 95, isEnough: true },
  { total: 1000, wrong: 51, percent: 94, isEnough: false },
])("BR-11-D $wrong fel av $total är $percent procent, avrundat nedåt", ({ total, wrong, percent, isEnough }) => {
  expect(resultOf([checked({ total, unsure: 0, wrong: Array<string>(wrong).fill("x") })])).toMatchObject({ percent, isEnough });
});

test("BR-11-D utan granskade recept finns ingen andel", () => {
  expect(resultOf([checked(undefined)])).toMatchObject({ percent: undefined, isEnough: false });
});

test("BR-11-D nivån är inte nådd förrän alla recept är granskade", () => {
  expect(resultOf([checked({ total: 10, unsure: 0, wrong: [] }), checked(undefined)])).toMatchObject({ percent: 100, isEnough: false });
});
