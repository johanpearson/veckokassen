import { expect, test } from "vitest";
import { receptApi, Refused, UsedUp } from "../src/index.ts";

const key = "hemlig-nyckel";

/** Made up, with the same fields as https://receptapi.se/openapi.json. */
const listed = { slug: "exempelgryta", title: "Exempelgryta", total_minutes: 30, servings: 4, category: "huvudratt", tags: ["vardag"] };
const whole = {
  ...listed,
  allergens: ["mjolk", "kraftdjur", "blotdjur"],
  source: { name: "Exempel", url: "https://www.exempel.se/gryta" },
  ingredients: [
    { position: 1, raw_text: "Salt" },
    { position: 0, raw_text: "2\u00a0dl ris – kokt" },
  ],
};

async function ask<T>(answer: () => Response, question: (source: ReturnType<typeof receptApi>) => Promise<T>) {
  const asked: Request[] = [];
  const source = receptApi({ key, fetch: async (request) => (asked.push(request), answer()) });
  return { result: await question(source), asked };
}
const search = (...data: unknown[]) => ask(() => Response.json({ data }), (source) => source.search(["ingredient", "lax"]));
const recipe = (changes: object = {}) => ask(() => Response.json({ data: { ...whole, ...changes } }), (source) => source.recipe("exempelgryta"));

test("BR-11-A en mattyp söks bland huvudrätter, med nyckeln och utan något om hushållet", async () => {
  const { result, asked } = await search(listed);
  expect(result).toEqual(["exempelgryta"]);
  const [request] = asked;
  const { origin, pathname, searchParams } = new URL(request?.url ?? "");
  expect([origin, pathname, ...searchParams]).toEqual(["https://receptapi.se", "/api/v1/recipes", ["category", "huvudratt"], ["ingredient", "lax"], ["limit", "100"]]);
  expect(request?.headers.get("x-api-key")).toBe(key);
  expect(request?.headers.get("user-agent")).toContain("Veckokassen");
  // The key must not follow along to another address.
  expect(request?.redirect).toBe("error");
});

test.each([
  ["saknar tid", { total_minutes: null }],
  ["saknar portioner", { servings: undefined }],
  ["är godis", { tags: ["julkola"] }],
  ["är en efterrätt", { title: "Cupcakes med lax" }],
  ["inte går att läsa", { slug: 5 }],
])("BR-11-A ett recept som %s hämtas aldrig", async (_, changes) => {
  expect((await search({ ...listed, ...changes }, { ...listed, slug: "annat" })).result).toEqual(["annat"]);
});

test("BR-11-A söta pannkakor hämtas aldrig", async () => {
  const desserts = ["Pannkakor med blåbär", "Pannkakor med keso och jordgubbar", "Plättar med hjortron", "Tunna plättar med sylt och grädde", "Bananpannkakor", "Äppelpannkaka", "Pannkaka med äpple och kanel", "American pancakes med sirap", "Crêpes med choklad", "Crepes med Nutella", "Pannkakor med hallon"];
  expect((await search(...desserts.map((title, index) => ({ ...listed, title, slug: `${index}` })))).result).toEqual([]);
});

test("BR-11-A en middag tas inte för något sött", async () => {
  const dinners = [
    "Köttbullar med glaserade morötter", "Glasserad fläskfilé", "Pannkakor", "Laxtartar", "Kyckling med banan", "Pannkakor med svamp", "Rågpannkakor med syltad rödlök",
    "Fläskpannkaka med äpple och lingonsylt", "Pannkaka med bacon och äpple", "Pannkaka med skinka och äpple", "Pannkaka med korv och äpple", "Pannkaka med kyckling och äpple", "Potatispannkakor med lingonsylt",
  ].map((title, index) => ({ ...listed, title, slug: `${index}` }));
  expect((await search(...dinners)).result).toHaveLength(dinners.length);
});

test("BR-11-D raderna kommer precis som de skrevs och i receptets ordning, där den första har plats 0, BR-11-C med receptets egen källa", async () => {
  const { result, asked } = await recipe();
  expect(result).toEqual({ slug: "exempelgryta", title: "Exempelgryta", url: "https://www.exempel.se/gryta", minutes: 30, servings: 4, allergens: ["mjölk", "skaldjur"], rows: ["2\u00a0dl ris – kokt", "Salt"] });
  expect(asked.map(({ url }) => url)).toEqual(["https://receptapi.se/api/v1/recipes/exempelgryta"]);
});

test.each([
  ["en länk som inte är säker att visa", { source: { url: "javascript:alert(1)" } }],
  ["ingen källa", { source: null }],
  ["en allergen som appen inte känner till", { allergens: ["ny"] }],
  ["inga uppgifter om allergener", { allergens: undefined }],
  ["en rad utan text", { ingredients: [{ position: 0 }] }],
  ["en rad utan plats", { ingredients: [{ position: null, raw_text: "Salt" }, { position: 1, raw_text: "Peppar" }] }],
  ["en tid som inte är ett helt antal minuter", { total_minutes: 0 }],
  ["fler minuter än databasen tar emot", { total_minutes: 100_000 }],
  ["fler portioner än databasen tar emot", { servings: 1000 }],
  ["en längre länk än databasen tar emot", { source: { url: `https://www.exempel.se/${"a".repeat(2000)}` } }],
])("SYN-3-A, BR-11-C ett recept med %s används inte", async (_, changes) => {
  expect((await recipe(changes)).result).toBeUndefined();
});

test.each([404, 410])("BR-11-A ett recept som är borttaget (%i) hoppas över", async (status) => {
  expect((await ask(() => new Response(null, { status }), (source) => source.recipe("borta"))).result).toBeUndefined();
});

test("BR-11-A dagens gräns är inget nekande, men robotspärren är det", async () => {
  const asking = (headers: Record<string, string>) => ask(() => new Response(null, { status: 429, headers }), (source) => source.search(["ingredient", "lax"]));
  await expect(asking({ "x-ratelimit-remaining": "0" })).rejects.toBeInstanceOf(UsedUp);
  await expect(asking({})).rejects.toEqual(new Refused(429));
});

test.each([400, 401, 403])("BR-11-A svar %i är ett nekande", async (status) => {
  await expect(ask(() => new Response(null, { status }), (source) => source.recipe("a"))).rejects.toEqual(new Refused(status));
});

test.each([
  ["ett fel hos ReceptAPI", () => new Response(null, { status: 503 })],
  ["en webbsida", () => new Response("<html>")],
  ["fel form", () => Response.json({ data: "inte en lista" })],
])("BR-11-A %s är ett fel men inget nekande", async (_, answer) => {
  const failure = await ask(answer, (source) => source.search(["ingredient", "lax"])).catch((error: unknown) => error);
  expect(failure).toBeInstanceOf(Error);
  expect(failure).not.toBeInstanceOf(Refused);
});

const removed = (answer: () => Response, offset = 0) => ask(answer, (source) => source.removed({ since: "2026-12-18", offset }));
const removedRows = (count: number) => Array.from({ length: count }, (_, index) => ({ slug: `borta-${index}`, title: null, reason: "rights", removed_at: "2026-12-19T00:00:00Z" }));

test("BR-11-A listan över borttagna recept hämtas från en viss tidpunkt, med så många som möjligt åt gången", async () => {
  const { result, asked } = await removed(() => Response.json({ data: removedRows(2), meta: { total: 1002 } }), 1000);
  expect(result).toEqual({ slugs: ["borta-0", "borta-1"], isLast: true });
  const { pathname, searchParams } = new URL(asked[0]?.url ?? "");
  expect([pathname, ...searchParams]).toEqual(["/api/v1/recipes/removed", ["since", "2026-12-18T00:00:00Z"], ["limit", "1000"], ["offset", "1000"]]);
});

test.each([
  ["en tom lista", 0, 0, true],
  ["en full sida utan antal", 1000, undefined, false],
  ["en kort sida utan antal", 3, undefined, true],
  ["färre än vi bad om, fast det finns fler", 100, 250, false],
])("BR-11-A %s är den sista bara när inget finns kvar", async (_, count, total, isLast) => {
  expect((await removed(() => Response.json({ data: removedRows(count), meta: { total } }))).result.isLast).toBe(isLast);
});

test.each([400, 422])("BR-11-A svar %i på listan över borttagna är vårt fel, och stänger inte källan", async (status) => {
  const failure = await removed(() => new Response(null, { status })).catch((error: unknown) => error);
  expect(failure).toBeInstanceOf(Error);
  expect(failure).not.toBeInstanceOf(Refused);
});

test.each([401, 403, 429])("BR-11-A svar %i på listan över borttagna är ett nekande", async (status) => {
  await expect(removed(() => new Response(null, { status }))).rejects.toEqual(new Refused(status));
});

// Otherwise a recipe could stay although it has been removed, and nobody would know.
test.each([
  ["ingen lista", () => Response.json({ data: {} })],
  ["en rad utan namn", () => Response.json({ data: [{ slug: "borta" }, { id: 5 }] })],
  ["ett antal som inte går att läsa", () => Response.json({ data: [], meta: { total: "2" } })],
  ["svaret 404", () => new Response(null, { status: 404 })],
  ["svaret 503", () => new Response(null, { status: 503 })],
])("BR-11-A %s är ett fel, inte att inget är borttaget", async (_, answer) => {
  await expect(removed(answer)).rejects.toThrow();
});
