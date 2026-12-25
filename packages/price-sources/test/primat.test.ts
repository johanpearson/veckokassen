import { expect, test } from "vitest";
import { primat, Refused } from "../src/index.ts";

const key = "hemlig-nyckel";

/** Made up, with the same fields as https://primat.nu/api/v3/openapi.json. */
const place = {
  stores: [
    { chain: "willys", store_id: "9", name: "Willys Exempel", tier: "full", km: 0.4 },
    { chain: "ica", store_id: "1", name: "ICA Närmast", tier: "offers_only", km: 0.6 },
    { chain: "ica", store_id: "2", name: "ICA Exempel", tier: "full", km: 1.2 },
    { chain: "coop", store_id: "4", name: "Coop Exempel", tier: null, km: 1.5 },
    { chain: "lidl", store_id: "3", name: "Lidl Exempel", tier: "offers_only", km: 2 },
    { chain: "citygross", store_id: "5", name: "City Gross Exempel", tier: "full", km: 7.25 },
  ],
};
const butter = { product_id: "77", gtin: "0123", name: "Smör Normalsaltat", brand: "Exempel", category: "Mejeri > Smör", amount: 500, unit: "g", available: true, prices: { regular: 55, effective: 50 } };

async function ask<T>(answer: () => Response, question: (source: ReturnType<typeof primat>) => Promise<T>) {
  const asked: Request[] = [];
  const source = primat({ key, fetch: async (request) => (asked.push(request), answer()) });
  return { result: await question(source), asked };
}

test("BR-6 butikerna på orten hittas, även två från samma kedja, men bara i de fyra kedjorna", async () => {
  const { result, asked } = await ask(() => Response.json(place), (source) => source.storesNear("Exempelstad"));
  expect(result).toEqual([
    { chain: "ica", storeId: "1", name: "ICA Närmast", isWhole: false, km: 0.6 },
    { chain: "ica", storeId: "2", name: "ICA Exempel", isWhole: true, km: 1.2 },
    { chain: "coop", storeId: "4", name: "Coop Exempel", isWhole: false, km: 1.5 },
    { chain: "lidl", storeId: "3", name: "Lidl Exempel", isWhole: false, km: 2 },
    { chain: "citygross", storeId: "5", name: "City Gross Exempel", isWhole: true, km: 7.25 },
  ]);
  expect(asked.map(({ url }) => url)).toEqual(["https://primat.nu/api/v3/stores/resolve?place=Exempelstad"]);
});

test("BR-6 en ort som inte finns är inte ett nekande", async () => {
  expect((await ask(() => new Response(null, { status: 404 }), (source) => source.storesNear("Xyz"))).result).toBeUndefined();
});

test("BR-6 en vara söks i en butik med högst åtta rader, och bara med det som behövs för att känna igen varan", async () => {
  const { result, asked } = await ask(
    () => Response.json({ data: [butter, { ...butter, gtin: null, brand: null, amount: null, unit: null, prices: { effective: null } }, { ...butter, available: false }] }),
    (source) => source.search({ ware: "smör", chain: "ica", storeId: "2" }),
  );
  const hit = { id: "77", gtin: "0123", name: "Smör Normalsaltat", brand: "Exempel", amount: 500, unit: "g", category: "Mejeri > Smör", isForSale: true };
  expect(result).toEqual([hit, { ...hit, gtin: null, brand: null, amount: null, unit: null, isForSale: false }, { ...hit, isForSale: false }]);
  const [request] = asked;
  const { pathname, searchParams } = new URL(request?.url ?? "");
  expect([pathname, ...searchParams]).toEqual(["/api/v3/products", ["q", "smör"], ["stores", "ica:2"], ["limit", "8"]]);
  expect(request?.headers.get("authorization")).toBe(`Bearer ${key}`);
  expect(request?.headers.get("user-agent")).toContain("Veckokassen");
  // The key must not follow along to another address.
  expect(request?.redirect).toBe("error");
});

test.each([401, 402, 403, 429, 451])("BR-10-B svar %i är ett nekande", async (status) => {
  const search = ask(() => new Response(null, { status }), (source) => source.search({ ware: "smör", chain: "ica", storeId: "2" }));
  await expect(search).rejects.toEqual(new Refused(status));
});

test.each([
  ["en fråga som Primat inte förstår", () => new Response(null, { status: 400 })],
  ["en butik som inte finns längre", () => new Response(null, { status: 404 })],
  ["ett fel hos Primat", () => new Response(null, { status: 503 })],
  ["en webbsida", () => new Response("<html>")],
  ["fel form", () => Response.json({ data: "inte en lista" })],
])("BR-10-B %s är ett fel men inget nekande", async (_, answer) => {
  const failure = await ask(answer, (source) => source.search({ ware: "smör", chain: "ica", storeId: "2" })).catch((error: unknown) => error);
  expect(failure).toBeInstanceOf(Error);
  expect(failure).not.toBeInstanceOf(Refused);
});

test("BR-10-B en vara eller butik som inte går att läsa hoppas över", async () => {
  const products = await ask(() => Response.json({ data: [{ ...butter, amount: "1" }, { ...butter, prices: null }, butter] }), (source) => source.search({ ware: "smör", chain: "ica", storeId: "2" }));
  expect(products.result).toHaveLength(1);
  const [, near, ...others] = place.stores;
  expect((await ask(() => Response.json({ stores: [{ ...near, km: null }, ...others] }), (source) => source.storesNear("Exempelstad"))).result).toHaveLength(4);
});

const inIca = { chain: "ica", storeId: "2" } as const;
const noPrice = { price: null, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: null, normalPrice: null, offerLabel: null, offerEndsOn: null };
const known = { id: "77", gtin: "0123", name: "Smör Normalsaltat", brand: "Exempel", category: "Mejeri > Smör", amount: 500, unit: "g" };

test("BR-6 kopplade varor slås upp på streckkod, eller på kedjans eget nummer när streckkod saknas", async () => {
  const prices = {
    regular: 55, member: 45, multiprice: { price: 40, quantity: 2 }, member_multiprice: { price: 35, quantity: 3 }, effective: 35,
    offer: { price: 40, normal_price: 60, label: "2 för 80 kr", valid_until: "2026-12-27T22:59:59Z" },
  };
  const { result, asked } = await ask(
    () => Response.json({ data: [{ count: 1, results: [{ ...butter, prices }] }, { count: 0, results: [] }, { count: 1, results: [{ ...butter, product_id: "78", gtin: null, prices: { regular: 9, multiprice: null, offer: null, effective: 9 } }] }] }),
    (source) => source.pricesOf(inIca, [{ id: "77", gtin: "0123" }, { id: "x", gtin: "0999" }, { id: "78", gtin: null }]),
  );
  expect(result).toEqual({
    rows: 2,
    prices: [
      { ...known, price: 55, memberPrice: 45, multiPrice: 40, multiCount: 2, memberMultiPrice: 35, memberMultiCount: 3, offerPrice: 40, normalPrice: 60, offerLabel: "2 för 80 kr", offerEndsOn: "2026-12-27" },
      { ...known, ...noPrice, id: "78", gtin: null, price: 9 },
    ],
  });
  const [request] = asked;
  expect([request?.method, request?.url]).toEqual(["POST", "https://primat.nu/api/v3/batch"]);
  expect(await request?.json()).toEqual({ lookups: [{ gtin: "0123" }, { gtin: "0999" }, { chain: "ica", product_id: "78" }], stores: ["ica:2"] });
});

test("BR-6-B butikens kampanjer hämtas en sida i taget, med lika många fält som de andra priserna", async () => {
  const row = {
    ...known, id: undefined, product_id: "77", price: 40, member_price: 38, multi_price: 35, multi_count: 2, member_multi_price: 30, member_multi_count: 4,
    effective_price: 30, offer_price: 40, offer_normal_price: 60, offer_label: "Veckans vara", offer_valid_until: null,
  };
  const { result, asked } = await ask(() => Response.json({ data: [row, { ...row, effective_price: null }, { ...row, name: 5 }], next_cursor: "abc" }), (source) => source.offers(inIca, { limit: 150, cursor: "förra" }));
  // Every row counts, also those that we can't use.
  expect(result).toEqual({
    rows: 3,
    prices: [{ ...known, price: 40, memberPrice: 38, multiPrice: 35, multiCount: 2, memberMultiPrice: 30, memberMultiCount: 4, offerPrice: 40, normalPrice: 60, offerLabel: "Veckans vara", offerEndsOn: null }],
    next: "abc",
  });
  const { pathname, searchParams } = new URL(asked[0]?.url ?? "");
  expect([pathname, ...searchParams]).toEqual(["/api/v3/prices", ["stores", "ica:2"], ["offers", "1"], ["limit", "150"], ["cursor", "förra"]]);
  const last = await ask(() => Response.json({ data: [], next_cursor: null }), (source) => source.offers(inIca, { limit: 200 }));
  expect(last.result).toEqual({ rows: 0, prices: [], next: undefined });
  expect(new URL(last.asked[0]?.url ?? "").searchParams.has("cursor")).toBe(false);
});

test("BR-10-B en butik som Primat inte känner till är ett fel, inte en butik utan priser", async () => {
  const answer = () => Response.json({ data: [], unknown_stores: ["ica:2"] });
  await expect(ask(answer, (source) => source.pricesOf(inIca, [known]))).rejects.toThrow("no such store");
  await expect(ask(answer, (source) => source.offers(inIca, { limit: 200 }))).rejects.toThrow("no such store");
});
