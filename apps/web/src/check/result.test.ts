import { expect, test } from "vitest";
import { resultOf } from "./result";
import type { CheckedRecipe } from "./sample";

const unsureRows = (count: number) => Array.from({ length: count }, () => ({ status: "unsure" as const, original: "en rejäl näve bladpersilja" }));
const checked = (check: CheckedRecipe["check"]): CheckedRecipe => ({ id: "1", title: "Gryta", url: null, householdId: null, ingredients: unsureRows(check?.unsure ?? 0), check });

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

test("BR-11-D ett recept där tolken nu förstår fler rader räknas först när det är granskat igen", () => {
  const understoodSince = { ...checked({ total: 10, unsure: 9, wrong: [] }), ingredients: unsureRows(1) };
  expect(resultOf([understoodSince, checked({ total: 10, unsure: 0, wrong: [] })])).toMatchObject({ recipes: 2, done: 1, percent: 100, unsure: 0, isEnough: false });
});
