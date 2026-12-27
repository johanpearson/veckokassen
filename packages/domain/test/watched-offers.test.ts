import { expect, test } from "vitest";
import { shelvesOf, watchedOffers, type WatchedPrice } from "../src/index.ts";

/** Made up. The ordinary price is 60 kr. */
const coffee = (offerPrice: number, more: Partial<WatchedPrice> = {}): WatchedPrice => ({
  ware: "kaffe",
  name: "Mellanrost",
  brand: "Exempel",
  amount: 450,
  unit: "g",
  price: 60,
  memberPrice: null,
  multiPrice: null,
  multiCount: null,
  memberMultiPrice: null,
  memberMultiCount: null,
  offerPrice,
  normalPrice: 60,
  offerLabel: null,
  ...more,
});
const without = { hasCard: false };

test("BR-18-A varje bevakad vara visas en gång i butiken, med det lägsta kampanjpriset", () => {
  const offers = watchedOffers([coffee(49), coffee(45, { name: "Mörkrost" }), coffee(20, { ware: "blöjor", name: "Blöjor" })], without);
  expect(offers.map(({ ware, product, kronor, terms }) => [ware, product.name, kronor, terms.count])).toEqual([["kaffe", "Mörkrost", 45, 1], ["blöjor", "Blöjor", 20, 1]]);
});

test("BR-18-A en kampanj som kräver kort räknas bara där hushållet har kort", () => {
  const products = [coffee(39, { memberPrice: 39 }), coffee(39, { offerLabel: "Medlemspris" })];
  for (const product of products) {
    expect(watchedOffers([product], without)).toEqual([]);
    expect(watchedOffers([product], { hasCard: true })).toMatchObject([{ kronor: 39, terms: { needsCard: true } }]);
  }
});

test("BR-18-A ett flerköp säger vad alla kostar tillsammans", () => {
  expect(watchedOffers([coffee(44.5, { offerLabel: "2 för 89 kr" })], without)).toMatchObject([{ kronor: 89, terms: { count: 2, needsCard: false } }]);
});

test("BR-18-A det som inte är billigare än vanligt, eller som kräver något vi inte vet, är inte nedsatt", () => {
  expect(watchedOffers([coffee(60), coffee(65), coffee(30, { offerLabel: "Gäller endast online" })], without)).toEqual([]);
});

test("BR-18-A saknas ordinarie pris räknas butikens kampanj ändå", () => {
  expect(watchedOffers([coffee(49, { price: 49, normalPrice: null })], without)).toMatchObject([{ kronor: 49 }]);
});

test("BR-18-C allt på samma hylla räknas, vad det än heter", () => {
  const shelves = [{ ware: "kaffe", category: "Dryck > Kaffe" }, { ware: "te", category: "Dryck > Te" }];
  expect(shelvesOf({ category: "Dryck > Kaffe" }, shelves)).toEqual(["kaffe"]);
  expect(shelvesOf({ category: null }, shelves)).toEqual([]);
});
