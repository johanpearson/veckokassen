import type { ShoppingItem } from "@veckokassen/domain";
import { expect, test } from "vitest";
import { homeTexts } from "../home/home.texts";
import { sumText } from "../recipes/price.texts";

test("BR-7-C summan har ca när något pris i den är uppskattat, annars inte", () => {
  expect(sumText({ toBuy: 1306, estimated: 1 })).toBe("ca 1\u00A0306\u00a0kr");
  expect(sumText({ toBuy: 1306, estimated: 0 })).toBe("1\u00A0306\u00a0kr");
});

test("BR-14-B raden på Hem säger kort hur många varor som är kvar", () => {
  const items = (count: number) => Array.from({ length: count }, (_, index): { item: ShoppingItem; isChecked: boolean } => ({ item: { name: `vara ${index}`, group: "other", quantities: [], hasUnmeasured: false }, isChecked: false }));
  expect([0, 1, 24].map((count) => homeTexts.left(items(count)))).toEqual(["Allt är handlat", "1 vara kvar", "24 varor kvar"]);
});
