import { expect, test } from "vitest";
import { type LunchboxDish, lunchboxesIn, maxLunchboxes } from "@veckokassen/domain";

const suitable = (dish: Omit<LunchboxDish, "isSuitable">) => ({ ...dish, isSuitable: true });
const unsuitable = (dish: Omit<LunchboxDish, "isSuitable">) => ({ ...dish, isSuitable: false });
const placed = (...[wanted, dishes]: Parameters<typeof lunchboxesIn>) => {
  const { inDish, withoutDish } = lunchboxesIn(wanted, dishes);
  return { ...Object.fromEntries(inDish), withoutDish };
};

test.each([
  ["lådorna kommer från veckans första rätt som passar", 4, [unsuitable({ id: "lax" }), suitable({ id: "chili" }), suitable({ id: "gryta" })], { chili: 4, withoutDish: 0 }],
  ["utan en rätt som passar saknar alla en rätt", 4, [unsuitable({ id: "lax" })], { withoutDish: 4 }],
  ["utan rätter saknar alla en rätt", 2, [], { withoutDish: 2 }],
  ["utan matlådor får ingen rätt några, inte ens den man valde förut", 0, [suitable({ id: "chili", chosen: 3 })], { withoutDish: 0 }],
  ["man kan välja en rätt som inte är märkt", 4, [unsuitable({ id: "lax", chosen: 4 }), suitable({ id: "chili" })], { lax: 4, withoutDish: 0 }],
  ["den föreslagna rätten har det som är kvar", 4, [suitable({ id: "chili" }), unsuitable({ id: "lax", chosen: 1 })], { chili: 3, lax: 1, withoutDish: 0 }],
  ["det man tar bort från en rätt går till nästa som passar", 4, [suitable({ id: "chili", chosen: 3 }), suitable({ id: "gryta" })], { chili: 3, gryta: 1, withoutDish: 0 }],
  ["en rätt som man har satt till 0 föreslås inte", 4, [suitable({ id: "chili", chosen: 0 }), suitable({ id: "gryta" })], { gryta: 4, withoutDish: 0 }],
  ["det som ingen rätt tar emot räknas", 4, [suitable({ id: "chili", chosen: 3 }), unsuitable({ id: "lax" })], { chili: 3, withoutDish: 1 }],
  ["blir matlådorna färre får de första rätterna behålla sina", 3, [suitable({ id: "chili", chosen: 2 }), suitable({ id: "gryta", chosen: 2 })], { chili: 2, gryta: 1, withoutDish: 0 }],
] as const)("BR-3-A %s", (_name, wanted, dishes, expected) => {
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
