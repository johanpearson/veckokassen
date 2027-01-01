import { expect, test } from "vitest";
import { purchaseIn, shoppingList, type ShoppingRow } from "../src/index.ts";

const priced = (row: ShoppingRow) => shoppingList([row]).map((item) => purchaseIn(item))[0];

test("BR-7-A, BR-6-C priset gäller den avrundade mängden som listan visar", () => {
  const chops = (amount: number) => priced({ item: "lammkotletter", amount, unit: "st" });
  expect(chops(5.5)?.kronor).toBe(chops(6)?.kronor);
  expect(chops(5.5)?.kronor).toBeGreaterThan(chops(5)?.kronor ?? 0);
});

test("BR-6-C det recepten använder räknas fortfarande på den exakta mängden", () => {
  const used = (amount: number) => priced({ item: "lammkotletter", amount, unit: "st" })?.used ?? 0;
  expect(used(5.5)).toBeLessThan(used(6));
});
