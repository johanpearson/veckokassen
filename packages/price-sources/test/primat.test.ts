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
const butter = { product_id: "77", gtin: "0123", name: "Smör Normalsaltat", brand: "Exempel", amount: 500, unit: "g", available: true, prices: { regular: 55, effective: 50 } };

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
  const hit = { id: "77", gtin: "0123", name: "Smör Normalsaltat", brand: "Exempel", amount: 500, unit: "g", isForSale: true };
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
