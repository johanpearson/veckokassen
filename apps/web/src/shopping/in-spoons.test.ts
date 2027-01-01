import { purchaseIn, shoppingList, type ShoppingRow } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { type ListRow, listRows } from "./list-rows";
import type { OwnItem } from "./own-item";
import { shoppingTexts } from "./shopping.texts";

const fond = (amount: number | null, unit: ShoppingRow["unit"] = "tsk"): ShoppingRow => ({ item: "hummerfond", amount, unit });
const rowsFor = (rows: readonly ShoppingRow[], own: readonly OwnItem[] = []) => listRows({ toBuy: shoppingList(rows).map((item) => ({ item, isChecked: false })), atHome: [] }, own).toBuy;
const shown = (row: ListRow) => {
  const purchase = purchaseIn(row.item);
  return [shoppingTexts.rowQuantity(row, purchase), shoppingTexts.spoonText(row, purchase)];
};

test.each([
  ["står under namnet, uppåt till närmaste halva", [fond(1.35)], ["", "Receptet behöver 1,5 tsk"]],
  ["en exakt halva är kvar, även när den är en summa", [fond(0.1), fond(0.2), fond(0.2)], ["", "Receptet behöver 0,5 tsk"]],
  ["krm", [fond(1, "krm")], ["", "Receptet behöver 1 krm"]],
  ["lite till utan mängd", [fond(1), fond(null, null)], ["", "Receptet behöver 1 tsk och lite till"]],
  ["vikt står kvar efter namnet, och inget försvinner", [fond(1, "msk"), fond(20, "g")], ["20 g", "Receptet behöver också 1 msk"]],
  ["volym står kvar efter namnet", [fond(2, "dl")], ["2 dl", ""]],
] as const)("BR-7-A, BR-7-B små mått: %s", (_, rows, expected) => {
  expect(rowsFor(rows).map(shown)).toEqual([expected]);
});

test("BR-7-A små mått av en vara med känd förpackning visas som förpackningar", () => {
  expect(rowsFor([{ item: "smör", amount: 2, unit: "msk" }]).map(shown)).toEqual([["500 g", ""]]);
});

test("BR-7-B det hushållet själv har skrivit visas som förut, även ihop med receptets", () => {
  const own: OwnItem = { id: "1", text: "2 tsk hummerfond", place: null, markedOn: null };
  expect(rowsFor([], [own]).map(shown)).toEqual([["2 tsk", ""]]);
  expect(rowsFor([fond(1)], [own]).map(shown)).toEqual([["3 tsk", ""]]);
});
