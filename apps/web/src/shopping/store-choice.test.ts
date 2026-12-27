import type { ProductPrice, ShoppingItem } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { ListStore } from "./list-stores";
import { listPrices, storeChoice } from "./store-choice";

const items: readonly ShoppingItem[] = [{ name: "smör", group: "dairy", quantities: [{ amount: 500, unit: "g" }], hasUnmeasured: false }];
const facts: ProductPrice = { amount: 500, unit: "g", price: null, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
const storeWith = (name: string, price: number | undefined, isForWeek = false): ListStore => ({ chain: "ica", storeId: name, name, hasCard: false, isForWeek, prices: price ? [{ ...facts, ware: "smör", price }] : [] });
const namesIn = (...stores: ListStore[]) => {
  const choice = storeChoice(items, stores);
  return choice && [choice.store.name, ...choice.others.map(({ store }) => store.name)];
};

test("BR-6-A den billigaste butiken föreslås, med de andra som jämförelse", () => {
  expect(namesIn(storeWith("a", 50), storeWith("b", 40), storeWith("c", 45))).toEqual(["b", "c", "a"]);
});

test("BR-6-A hushållets val för veckan gäller före den billigaste, även utan hämtade priser", () => {
  expect(namesIn(storeWith("a", 50, true), storeWith("b", 40))).toEqual(["a", "b"]);
  expect(namesIn(storeWith("a", undefined), storeWith("b", undefined, true))).toEqual(["b", "a"]);
});

test("BR-6-C utan ett enda hämtat pris, utan butiker eller med en tom lista föreslås ingen butik", () => {
  expect(namesIn(storeWith("a", undefined), storeWith("b", undefined))).toBeUndefined();
  expect(namesIn()).toBeUndefined();
  expect(storeChoice(items)).toBeUndefined();
  expect(storeChoice([], [storeWith("a", 50, true)])).toBeUndefined();
});

test("BR-6-A har hushållet rättat ett pris skiljer sig butikerna åt, även utan ett enda hämtat", () => {
  expect(namesIn(storeWith("a", undefined), { ...storeWith("b", undefined), correctedPrices: { smör: 50 } })).toEqual(["b", "a"]);
});

test("BR-6-C ett pris utan butik räknas in i summan, och skiljer inte butikerna åt", () => {
  const householdPrices = { smör: 40 };
  const withoutStore = { hasCard: false, prices: [], householdPrices };
  expect(listPrices(items, { withoutStore })).toMatchObject({ choice: undefined, cost: { toBuy: 40, corrected: 1, estimated: 0 }, prices: { store: withoutStore } });
  const stores = [storeWith("a", undefined), storeWith("b", undefined)].map((store) => ({ ...store, householdPrices }));
  expect(listPrices(items, { stores, withoutStore })).toMatchObject({ choice: undefined, cost: { toBuy: 40 } });
});
