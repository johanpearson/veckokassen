import { expect, test } from "vitest";
import { type StoreProduct, suggestedProduct } from "../src/index.ts";

const product = (name: string, changes: Partial<StoreProduct> = {}): StoreProduct => ({ id: name, gtin: null, name, brand: null, amount: 500, unit: "g", isForSale: true, ...changes });

test("BR-6 den första träffen som har alla ord i varans namn föreslås", () => {
  const right = product("Smör Normalsaltat");
  expect(suggestedProduct("smör", [product("Smörgåsrån"), right, product("Smör Osaltat")])).toBe(right);
  expect(suggestedProduct("krossade tomater", [product("Tomater Krossade Eko")])?.name).toBe("Tomater Krossade Eko");
  expect(suggestedProduct("crème fraiche", [product("Creme Fraiche 34%")])?.name).toBe("Creme Fraiche 34%");
});

test("BR-6 en osäker träff föreslås inte", () => {
  expect(suggestedProduct("smör", [])).toBeUndefined();
  expect(suggestedProduct("gurka", [product("Gurkmix")])).toBeUndefined();
  expect(suggestedProduct("krossade tomater", [product("Tomater Hela")])).toBeUndefined();
  expect(suggestedProduct("smör", [product("Smör", { amount: null }), product("Smör", { unit: null }), product("Smör", { isForSale: false })])).toBeUndefined();
});
