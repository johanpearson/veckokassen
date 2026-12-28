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

test("BR-7-C besparingen är skillnaden mot den näst billigaste, och finns bara när den visade butiken är billigast", () => {
  const savedIn = (...stores: ListStore[]) => storeChoice(items, stores)?.saved;
  expect(savedIn(storeWith("a", 50), storeWith("b", 40), storeWith("c", 45))).toBe(5);
  expect(savedIn(storeWith("a", 50, true), storeWith("b", 40))).toBeUndefined();
  expect(savedIn(storeWith("a", 40), storeWith("b", 40))).toBeUndefined();
  expect(savedIn(storeWith("a", 40))).toBeUndefined();
});

test("BR-7-C utan säkra summor, eller när butikerna saknar pris på olika varor, finns ingen besparing", () => {
  // Our own estimate is all that b has.
  expect(storeChoice(items, [storeWith("a", 5), storeWith("b", undefined)])?.saved).toBeUndefined();
  const exotic: ShoppingItem = { name: "drakfrukt", group: "other", quantities: [{ amount: 400, unit: "g" }], hasUnmeasured: false };
  const withExotic = (store: ListStore): ListStore => ({ ...store, prices: [...store.prices, { ...facts, ware: "drakfrukt", amount: 400, price: 30 }] });
  // Without its price in b, the sums are not for the same wares.
  expect(storeChoice([...items, exotic], [withExotic(storeWith("a", 40)), storeWith("b", 50)])?.saved).toBeUndefined();
  expect(storeChoice([...items, exotic], [storeWith("a", 40), storeWith("b", 50)])?.saved).toBe(10);
});
