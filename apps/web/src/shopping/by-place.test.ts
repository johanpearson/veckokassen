import type { ShoppingItem } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { byPlace } from "./by-place";
import { itemsLeft } from "./items-left";
import { shoppingTexts } from "./shopping.texts";

const rice = (amount: number): ShoppingItem => ({ name: "ris", group: "pantry", quantities: [{ amount, unit: "kg" }], hasUnmeasured: false });
const list = { items: [rice(3)], itemsFromDay: [[rice(3)], [rice(2)], [rice(1)], []] };
const isChecked = (firstDay: number, bought: number) => byPlace(itemsLeft(list, firstDay), { checked: { ris: shoppingTexts.quantity(rice(bought)) } }).toBuy.map((each) => each.isChecked);

test("BR-7-A, BR-15-C det som är köpt till hela veckan är fortfarande köpt när en dag har passerat", () => {
  expect(isChecked(1, 3)).toEqual([true]);
  expect(isChecked(3, 3)).toEqual([true]);
  expect(isChecked(3, 2)).toEqual([true]);
  expect(isChecked(3, 1)).toEqual([true]);
  expect(byPlace(itemsLeft(list, 2), { checked: {}, atHome: { ris: shoppingTexts.quantity(rice(3)) } }).toBuy).toEqual([]);
});

test("BR-7-A det som är köpt till de sista dagarna räcker inte till fler, och en annan mängd räknas inte", () => {
  expect(isChecked(1, 1)).toEqual([false]);
  expect(isChecked(3, 4)).toEqual([false]);
});

test("BR-7 en lista som mobilen sparade innan rätterna hade dagar visas hel", () => {
  expect(itemsLeft({ items: [rice(3)] }, 3)).toEqual({ items: [rice(3)], earlier: [] });
  expect(itemsLeft(list, 4).items).toEqual([]);
});
