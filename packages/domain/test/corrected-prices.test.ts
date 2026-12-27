import { expect, test } from "vitest";
import { cheapestFirst, costIn, type ProductPrice, purchaseIn, shoppingList, type StoreWithPrices, type Unit } from "../src/index.ts";
import { weekKronor } from "../src/week-kronor.ts";

/** Made up. Our own estimates are 500 g for 60 kr and 1 l for 15 kr. */
const itemsOf = (...rows: readonly (readonly [item: string, amount: number, unit: Unit])[]) => shoppingList(rows.map(([item, amount, unit]) => ({ item, amount, unit })));
const fetched: ProductPrice = { amount: 500, unit: "g", price: 55, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null };
const store = (correctedPrices: StoreWithPrices["correctedPrices"], facts?: Partial<ProductPrice>): StoreWithPrices => ({ hasCard: false, prices: facts ? [{ ...fetched, ...facts, ware: "smör" }] : [], correctedPrices });
const buyButter = (grams: number, from: StoreWithPrices) => itemsOf(["smör", grams, "g"]).map((item) => purchaseIn(item, from))[0];

test("BR-6-C hushållets rättade pris går före det uppskattade och märks som eget", () => {
  expect(buyButter(500, store({ smör: 49.9 }))).toMatchObject({ kind: "corrected", packs: 1, pack: { amount: 500, unit: "g" }, kronor: 49.9 });
});

test("BR-6-C det rättade priset gäller en förpackning och räknas om efter antalet på listan", () => {
  expect(buyButter(750, store({ smör: 50 }))).toMatchObject({ kind: "corrected", packs: 2, kronor: 100, used: 75 });
});

test.each([
  ["butikens pris", {}, { kind: "fetched", kronor: 55 }],
  ["en kampanj", { offerPrice: 52, normalPrice: 55 }, { kind: "offer", kronor: 52 }],
])("BR-6-B %s går före det rättade, även när det rättade är lägre", (_name, facts, expected) => {
  expect(buyButter(500, store({ smör: 10 }, facts))).toMatchObject(expected);
});

test("BR-6-D ett hämtat pris som hushållet inte kan få ger det rättade", () => {
  expect(buyButter(500, store({ smör: 49 }, { price: null, memberPrice: 40 }))).toMatchObject({ kind: "corrected", kronor: 49 });
});

test("BR-6-C ett rättat pris gäller bara sin vara, och ger inget pris där mängden är okänd", () => {
  expect(buyButter(500, store({ mjölk: 10 }))).toMatchObject({ kind: "estimated", kronor: 60 });
  expect(shoppingList([{ item: "smör", amount: null, unit: null }]).map((item) => purchaseIn(item, store({ smör: 10 })))).toEqual([undefined]);
});

test("BR-6-A rättade priser räknas för sig, och inte som uppskattade när skillnaden bedöms", () => {
  const list = itemsOf(["smör", 500, "g"], ["mjölk", 1, "l"]);
  expect(costIn(list, store({ smör: 50 }))).toEqual({ toBuy: 65, used: 65, withoutPrice: 0, estimated: 1, corrected: 1, fetched: 0 });
  expect(cheapestFirst(list, [store({ smör: 50 }), store({})]).map(({ isUncertain }) => isUncertain)).toEqual([false, true]);
});

test("BR-5-B veckans summa i förslagen räknar med det rättade priset, som listan", () => {
  const recipe = { id: "a", tags: [], minutes: 20, isSaved: false, isNew: false, isReserve: false, weeksAgo: undefined, statedAllergies: [], servings: 2, ingredients: [{ status: "clear", original: "750 g smör", item: "smör", amount: 750, unit: "g" }] } as const;
  const kronor = (from: StoreWithPrices) => weekKronor([recipe], { portions: 2, lunchboxes: 0, store: from })([recipe]).kronor;
  expect(kronor(store({ smör: 50 }))).toBe(100);
  expect(kronor(store({ smör: 50 }, {}))).toBe(110);
});

const paidAnywhere: StoreWithPrices = { hasCard: false, prices: [], householdPrices: { smör: 40 } };

test("BR-6-C ett pris som hushållet har rättat utan butik går före det uppskattade", () => {
  expect(buyButter(750, paidAnywhere)).toMatchObject({ kind: "corrected", packs: 2, kronor: 80, used: 60 });
});

test("BR-6-C butikens pris, och det som hushållet har rättat i butiken, går före det utan butik", () => {
  const { householdPrices } = paidAnywhere;
  expect(buyButter(500, { ...store({ smör: 50 }), householdPrices })).toMatchObject({ kind: "corrected", kronor: 50 });
  expect(buyButter(500, { ...store({}, {}), householdPrices })).toMatchObject({ kind: "fetched", kronor: 55 });
  expect(buyButter(500, { ...store({}), householdPrices })).toMatchObject({ kind: "corrected", kronor: 40 });
});
