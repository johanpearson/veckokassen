import { expect, test } from "vitest";
import { type LunchboxDish, lunchboxesIn, maxLunchboxes } from "@veckokassen/domain";

const suitable = (dish: Omit<LunchboxDish, "isSuitable">) => ({ ...dish, isSuitable: true });
const unsuitable = (dish: Omit<LunchboxDish, "isSuitable">) => ({ ...dish, isSuitable: false });
const placed = (...[wanted, dishes]: Parameters<typeof lunchboxesIn>) => {
  const { inDish, withoutDish } = lunchboxesIn(wanted, dishes);
  return { ...Object.fromEntries(inDish), withoutDish };
};

test.each([
  ["utan matlådor får ingen rätt några, inte ens den man valde förut", 0, [suitable({ id: "chili", chosen: 3 })], { withoutDish: 0 }],
  ["man kan välja en rätt som inte är märkt", 4, [unsuitable({ id: "lax", chosen: 4 }), suitable({ id: "chili" })], { lax: 4, withoutDish: 0 }],
  ["blir matlådorna färre får de första rätterna behålla sina", 3, [suitable({ id: "chili", chosen: 2 }), suitable({ id: "gryta", chosen: 2 })], { chili: 2, gryta: 1, withoutDish: 0 }],
] as const)("BR-3-A %s", (_name, wanted, dishes, expected) => {
  expect(placed(wanted, dishes)).toEqual(expected);
});

const sevenDishes = [unsuitable({ id: "lax" }), suitable({ id: "chili" }), unsuitable({ id: "pasta" }), unsuitable({ id: "soppa" }), suitable({ id: "gryta" }), unsuitable({ id: "sallad" }), unsuitable({ id: "pizza" })];

test.each([
  ["fyra lådor går till de två märkta och sedan till de två första andra", 4, sevenDishes, { chili: 1, gryta: 1, lax: 1, pasta: 1, withoutDish: 0 }],
  ["bland de märkta går den första i veckan före", 1, sevenDishes, { chili: 1, withoutDish: 0 }],
  ["finns lådor kvar börjar en ny omgång med de märkta", 5, [unsuitable({ id: "lax" }), suitable({ id: "chili" }), suitable({ id: "gryta" })], { lax: 1, chili: 2, gryta: 2, withoutDish: 0 }],
  ["en ensam rätt får alla, även om den inte är märkt", 4, [unsuitable({ id: "lax" })], { lax: 4, withoutDish: 0 }],
  ["det någon har valt ändras inte, och resten sprids på de andra", 6, [suitable({ id: "chili", chosen: 1 }), unsuitable({ id: "lax" }), suitable({ id: "gryta" })], { chili: 1, lax: 2, gryta: 3, withoutDish: 0 }],
  ["en rätt som man har satt till 0 får inga", 4, [suitable({ id: "chili", chosen: 0 }), suitable({ id: "gryta" })], { gryta: 4, withoutDish: 0 }],
  ["har någon valt för alla räknas de som saknar rätt", 4, [suitable({ id: "chili", chosen: 3 }), unsuitable({ id: "lax", chosen: 0 })], { chili: 3, withoutDish: 1 }],
  ["utan rätter saknar alla en rätt", 2, [], { withoutDish: 2 }],
] as const)("BR-3-B %s", (_name, wanted, dishes, expected) => {
  expect(placed(wanted, dishes)).toEqual(expected);
});

test.each([
  ["alla, när appen har föreslagit resten", [suitable({ id: "chili" }), unsuitable({ id: "lax" })], "lax", 4],
  ["det som andra rätter inte har fått", [suitable({ id: "chili", chosen: 3 }), unsuitable({ id: "lax" })], "lax", 1],
  ["sina egna också", [suitable({ id: "chili", chosen: 3 }), unsuitable({ id: "lax", chosen: 1 })], "chili", 3],
  ["inga när matlådorna har blivit färre", [suitable({ id: "chili", chosen: 5 }), unsuitable({ id: "lax" })], "lax", 0],
  ["de lådor den redan visar när matlådorna har blivit färre", [suitable({ id: "chili", chosen: 3 }), suitable({ id: "gryta", chosen: 3 })], "chili", 3],
] as const)("BR-3-A en rätt kan få %s", (_name, dishes, id, expected) => {
  expect(maxLunchboxes({ wanted: 4, dishes, id })).toBe(expected);
});
