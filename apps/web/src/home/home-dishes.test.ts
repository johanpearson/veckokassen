import { expect, test } from "vitest";
import type { DishOnPhone } from "../shopping/phone-list";
import { dishesOf } from "./home-dishes";
import { withMove } from "./with-move";

const dish = (id: string, day?: number | null): DishOnPhone => ({ id, day, title: id, minutes: 20, servings: 2, url: null, householdId: null, receptapiSlug: null, statedAllergies: [], addedAt: "2026-12-01T00:00:00Z", ingredients: [], tags: [] });
const daysOf = (dishes: readonly DishOnPhone[]) => dishes.map(({ id, day }) => [id, day]);

test("BR-15-B en lista som mobilen sparade innan rätterna hade dagar visas i samma ordning som förut", () => {
  const eight = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => dish(id));
  expect(daysOf(dishesOf({ dishes: eight }))).toEqual([["a", 1], ["b", 2], ["c", 3], ["d", 4], ["e", 5], ["f", 6], ["g", 7], ["h", null]]);
  expect(daysOf(dishesOf({ dishes: [dish("a", 5), dish("b", null)] }))).toEqual([["a", 5], ["b", null]]);
});

test("BR-15-B en flyttad rätt byter dag med den som låg där, även när den inte hade någon", () => {
  const dishes = dishesOf({ dishes: [dish("a", 1), dish("b", 3), dish("c", null)] });
  expect(daysOf(withMove(dishes, { recipeId: "a", day: 3 }))).toEqual([["a", 3], ["b", 1], ["c", null]]);
  expect(daysOf(withMove(dishes, { recipeId: "a", day: 2 }))).toEqual([["a", 2], ["b", 3], ["c", null]]);
  expect(daysOf(withMove(dishes, { recipeId: "c", day: 1 }))).toEqual([["a", null], ["b", 3], ["c", 1]]);
});
