import { expect, test } from "vitest";
import { costOf, purchaseOf, shoppingList, type ShoppingRow, unitNames } from "../src/index.ts";
import { estimatedPrices } from "../src/prices.ts";
import { productFor } from "../src/products.ts";
import { readPrices } from "../src/read-prices.ts";

/** Made up, so that the tests hold when the real prices are put right. */
const prices = readPrices(`
  potatis | 2 kg | 28 kr | 1 st = 100 g
  mjölk | 1 l | 15 kr
  smör | 500 g | 60 kr | 1 dl = 100 g
  krossade tomater | 1 burk | 10 kr | 400 g = 1 burk
  ägg | 10 st | 35 kr
  gurka | 1 st | 18 kr
`);

/** "2 st gul lök", or only "salt". */
function row(text: string): ShoppingRow {
  const [, amount, word, item = text] = /^([\d.]+) (\S+) (.+)$/u.exec(text) ?? [];
  const unit = unitNames.find((each) => each === word) ?? null;
  if (word && !unit) throw new Error(`Unknown unit: ${text}`);
  return { item, amount: amount ? Number(amount) : null, unit };
}

const listOf = (...rows: string[]) => shoppingList(rows.map(row));
const purchases = (...rows: string[]) => listOf(...rows).map((item) => purchaseOf(item, prices));

test.each([
  ["1,2 kg potatis blir en påse på 2 kg", ["1.2 kg potatis"], 1, 28],
  ["precis en förpackning", ["2 kg potatis"], 1, 28],
  ["lite mer än en förpackning", ["2.01 kg potatis"], 2, 56],
  ["två recept delar en förpackning", ["600 g potatis", "1 kg potatis"], 1, 28],
  ["liter och deciliter", ["12 dl mjölk"], 2, 30],
  ["styck i en förpackning", ["12 st ägg"], 2, 70],
  ["utan avrundningsfel", ["0.1 l mjölk", "0.2 l mjölk", "0.7 l mjölk"], 1, 15],
  ["delar av en burk", ["0.6 burk krossade tomater"], 1, 10],
])("BR-7-A mängden avrundas uppåt till hela förpackningar: %s", (_name, rows, packs, kronor) => {
  expect(purchases(...rows)).toMatchObject([{ packs, kronor }]);
});

test.each([
  ["styck till gram", ["21 st potatis"], 2],
  ["matskedar till gram via deciliter", ["3 msk smör"], 1],
  ["olika mått tillsammans", ["1.5 kg potatis", "6 st potatis"], 2],
  ["gram till burk", ["500 g krossade tomater"], 2],
])("BR-7-A räknar om med värdet som varan har: %s", (_name, rows, packs) => {
  expect(purchases(...rows)).toMatchObject([{ packs }]);
});

test.each([
  ["omräkningen saknas", ["2 dl potatis"]],
  ["omräkningen saknas för en del", ["1 kg potatis", "2 dl potatis"]],
  ["varan saknas", ["2 st drakfrukt"]],
  ["varan har ingen mängd", ["smör"]],
  ["alternativ är inte en känd vara", ["2 msk smör eller margarin"]],
])("BR-6-C gissar inget pris när %s", (_name, rows) => {
  expect(purchases(...rows)).toEqual([undefined]);
});

test("BR-7-B summan är summan av raderna, och varor utan pris räknas för sig, men inte de utan mängd", () => {
  // 28 + 18 kr for whole packages. 28 * 1 / 2 + 18 kr for what the recipes use.
  expect(costOf(listOf("1 kg potatis", "1 st gurka", "2 st drakfrukt", "salt"), prices)).toEqual({ toBuy: 46, used: 32, withoutPrice: 1 });
  expect(costOf([], prices)).toEqual({ toBuy: 0, used: 0, withoutPrice: 0 });
});

test.each([
  ["pris som inte är en siffra", "potatis | 2 kg | gratis"],
  ["okänt mått", "potatis | 2 säckar | 28 kr"],
  ["omräkning till något annat än förpackningen", "potatis | 2 kg | 28 kr | 1 st = 1 dl"],
  ["omräkning av förpackningens eget mått", "potatis | 2 kg | 28 kr | 1 kg = 500 g"],
  ["samma omräkning två gånger", "potatis | 2 kg | 28 kr | 1 st = 100 g, 1 st = 900 g"],
  ["tom förpackning", "potatis | 0 kg | 28 kr"],
])("BR-6-C en felskriven rad i prisfilen stoppar och säger var: %s", (_name, line) => {
  expect(() => readPrices(line)).toThrow(line);
});

test("BR-6-C samma vara två gånger i prisfilen stoppar", () => {
  expect(() => readPrices("gurka | 1 st | 18 kr\ngurka | 1 st | 20 kr")).toThrow("gurka | 1 st | 20 kr");
});

test("BR-6-C varje vara i prisfilen är en känd vara, med det namn som listan har", () => {
  expect([...estimatedPrices.keys()].filter((name) => productFor(name)?.name !== name)).toEqual([]);
});
