import { expect, test } from "vitest";
import { commonDishes, foodShares, type RecipeTag } from "../src/index.ts";

const dish = (...tags: RecipeTag[]) => ({ tags });

test("BR-20-B fördelningen räknar nöt, fläsk och annat kött som kött, och blir 100 procent tillsammans", () => {
  const dishes = [dish("fisk"), dish("vego", "enkel"), dish("vego"), dish("vego"), dish("kyckling"), dish("nöt"), dish("fläsk"), dish("annat")];
  expect(foodShares(dishes)).toEqual({
    shares: [
      { group: "fisk", percent: 13 },
      { group: "vego", percent: 37 },
      { group: "kyckling", percent: 13 },
      { group: "kött", percent: 37 },
    ],
    unsure: 0,
  });
});

test("BR-20-B en rätt med två mattyper delas mellan dem, men nöt och fläsk är samma", () => {
  expect(foodShares([dish("fisk", "kyckling"), dish("nöt", "fläsk")]).shares.map(({ percent }) => percent)).toEqual([25, 0, 25, 50]);
});

test("BR-20-B en rätt med osäker mattyp räknas för sig och inte i fördelningen", () => {
  const { shares, unsure } = foodShares([dish("fisk"), dish("enkel"), dish()]);
  expect(shares.map(({ percent }) => percent)).toEqual([100, 0, 0, 0]);
  expect(unsure).toBe(2);
});

test("BR-20-B utan någon känd mattyp finns ingen fördelning", () => {
  expect(foodShares([])).toEqual({ shares: [], unsure: 0 });
  expect(foodShares([dish("enkel")])).toEqual({ shares: [], unsure: 1 });
});

const named = (...titles: string[]) => titles.map((title) => ({ title }));

test("BR-20-B de tre vanligaste rätterna kommer i ordning, och lika vanliga efter namn", () => {
  const dishes = named("Soppa", "Paj", "Ärtsoppa", "Paj", "Ärtsoppa", "Soppa", "Lax", "Lax", "Lax", "Gröt");
  expect(commonDishes(dishes)).toEqual([
    { dish: { title: "Lax" }, times: 3 },
    { dish: { title: "Paj" }, times: 2 },
    { dish: { title: "Soppa" }, times: 2 },
  ]);
});

test("BR-20-B en rätt som ni har haft en enda gång är inte vanlig", () => {
  expect(commonDishes(named("Lax", "Paj"))).toEqual([]);
});

test("BR-20-B ett recept som är borttaget räknas ihop med samma rätt, och den första visas", () => {
  const [first, removed] = [{ title: "Lax", tags: ["fisk"] }, { title: "Lax", tags: [] }];
  expect(commonDishes([first, removed])).toEqual([{ dish: first, times: 2 }]);
});
