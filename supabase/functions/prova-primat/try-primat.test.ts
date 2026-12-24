import { expect, test } from "vitest";
import { estimatedPrices } from "../../../packages/domain/src/prices.ts";
import type { Access } from "../_shared/access.ts";
import { tryPrimat } from "./try-primat.ts";
import { wares } from "./wares.ts";

const key = "hemlig-nyckel";

/** Made up, with the same fields as https://primat.nu/api/v3/openapi.json. */
const stores = [
  { chain: "ica", key: "ica:1", name: "Närmast", tier: "offers_only", selected: false },
  { chain: "ica", key: "ica:2", name: "Exempelbutiken", tier: "full", selected: true },
  { chain: "lidl", key: "lidl:3", name: "Lidl Exempel", tier: "offers_only", selected: false },
];
const found = {
  name: "Lök Gul",
  brand: null,
  amount: 1,
  unit: "kg",
  sold_by_weight: false,
  gtin: "123",
  available: true,
  prices: {
    regular: 15,
    member: 12,
    multiprice: { price: null, quantity: null },
    member_multiprice: { price: 10, quantity: 2 },
    offer: { price: 10, normal_price: 16, label: "2 för 20 kr", valid_until: "2026-12-31T00:00:00Z" },
    effective: 10,
  },
};
const me = { user: { email: "ägaren@exempel.se" }, api_key: { expires_at: null }, plan: { rows_per_day: 2000, rows_returned_today: 20 } };

type AnswerTo = (url: URL, call: number) => Response;
const working: AnswerTo = ({ pathname }) => Response.json({ "/api/v3/stores/resolve": { stores }, "/api/v3/products": { data: [found] }, "/api/v3/me": me }[pathname]);

interface Trial {
  access?: Access;
  isKeyMissing?: boolean;
  body?: string;
  answerTo?: AnswerTo;
}

async function run({ answerTo = working, access = "member", isKeyMissing = false, body = JSON.stringify({ place: " Exempelstad ", chain: "ica" }) }: Trial = {}) {
  const asked: Request[] = [];
  const steps: string[] = [];
  const response = await tryPrimat(new Request("https://projekt.example", { method: "POST", body }), {
    accessOf: async () => access,
    key: isKeyMissing ? undefined : key,
    fetch: async (request) => {
      asked.push(request);
      steps.push("fetch");
      return answerTo(new URL(request.url), asked.length);
    },
    pause: async () => void steps.push("pause"),
  });
  return { response, asked, steps };
}

test("BR-6-B provet gäller 20 olika varor som har ett uppskattat pris", () => {
  expect(new Set(wares).size).toBe(20);
  expect(wares.filter((ware) => !estimatedPrices.has(ware))).toEqual([]);
});

test.each([["signed-out", 401], ["no-household", 403]] as const)("BR-6-B den som är %s får svar %i och inget anrop görs", async (access, status) => {
  const { response, asked } = await run({ access });
  expect(response.status).toBe(status);
  expect(asked).toEqual([]);
});

test("BR-6-B utan nyckel görs inget anrop", async () => {
  const { response, asked } = await run({ isKeyMissing: true });
  expect(response.status).toBe(501);
  expect(asked).toEqual([]);
});

test.each(["inte json", "null", "{}", '{"place":" ","chain":"ica"}', '{"place":"Exempelstad","chain":"annan"}', JSON.stringify({ place: "x".repeat(101), chain: "ica" })])("BR-6-B en fråga utan rimlig ort och kedja nekas: %.40s", async (body) => {
  const { response, asked } = await run({ body });
  expect(response.status).toBe(400);
  expect(asked).toEqual([]);
});

test("BR-6-B varje vara söks en gång i en butik, med paus, med nyckeln och med högst åtta rader", async () => {
  const { response, asked, steps } = await run();
  expect(await response.json()).toMatchObject({ calls: 23, isUsedUp: false, stopped: null, usage: { rowsPerDay: 2000, rowsToday: 20, expires: null } });
  expect(steps.join(" ")).toBe(Array(23).fill("fetch").join(" pause "));
  const urls = asked.map(({ url }) => new URL(url));
  expect(urls[0]?.searchParams.get("place")).toBe("Exempelstad");
  const searches = urls.slice(2, -1);
  expect(searches.map(({ searchParams }) => searchParams.get("q"))).toEqual(wares);
  // Three stores, so at most 480 of the 500 rows that the trial may fetch.
  for (const { searchParams } of searches) expect([searchParams.get("limit"), searchParams.get("stores")]).toEqual(["8", "ica:2"]);
  for (const request of asked) {
    expect(request.url).toMatch(/^https:\/\/primat\.nu\/api\/v3\//);
    expect(request.headers.get("authorization")).toBe(`Bearer ${key}`);
    expect(request.headers.get("user-agent")).toContain("Veckokassen");
    // The key must not follow along to another address.
    expect(request.redirect).toBe("error");
  }
});

test("BR-6-B svaret har butiken och alla slags priser", async () => {
  const { store, found: results } = await (await run()).response.json();
  expect(store).toEqual({ key: "ica:2", name: "Exempelbutiken", isWhole: true });
  expect(results[0]).toEqual({
    ware: wares[0],
    products: [
      {
        name: "Lök Gul",
        brand: null,
        amount: 1,
        unit: "kg",
        isByWeight: false,
        isAvailable: true,
        hasBarcode: true,
        prices: { regular: 15, member: 12, multi: null, memberMulti: { price: 10, quantity: 2 }, effective: 10, offer: { price: 10, normal: 16, label: "2 för 20 kr", hasEnd: true } },
      },
    ],
  });
});

test("BR-6-B den närmaste butiken används när ingen är utvald, även om bara erbjudanden finns", async () => {
  const { store } = await (await run({ body: '{"place":"Exempelstad","chain":"lidl"}' })).response.json();
  expect(store).toEqual({ key: "lidl:3", name: "Lidl Exempel", isWhole: false });
});

test("BR-6-B finns ingen butik i kedjan görs inga sökningar", async () => {
  const { response, asked } = await run({ body: '{"place":"Exempelstad","chain":"citygross"}' });
  expect(await response.json()).toMatchObject({ store: null, found: [], stopped: null });
  expect(asked).toHaveLength(1);
});

test.each([[340, 23], [341, 2]])("BR-6-B har %i rader hämtats i dag görs %i anrop, så att gränsen på 500 rader håller", async (rows, calls) => {
  const { response, asked } = await run({ answerTo: (url, call) => (url.pathname.endsWith("/me") ? Response.json({ ...me, plan: { ...me.plan, rows_returned_today: rows } }) : working(url, call)) });
  expect((await response.json()).isUsedUp).toBe(calls === 2);
  expect(asked).toHaveLength(calls);
});

test("BR-6-B en ort som inte finns ger svar 422", async () => {
  const { response, asked } = await run({ answerTo: () => new Response(null, { status: 404 }) });
  expect(response.status).toBe(422);
  expect(asked).toHaveLength(1);
});

test.each([1, 7, 23])("BR-6-B nekas anrop %i görs inget nytt försök, och det som hann hämtas är med", async (stoppedCall) => {
  const { response, asked } = await run({ answerTo: (url, call) => (call === stoppedCall ? Response.json({ error: { code: "rate_limited" } }, { status: 429 }) : working(url, call)) });
  const result = await response.json();
  expect(asked).toHaveLength(stoppedCall);
  expect(result.stopped).toEqual({ status: 429 });
  expect(result.found).toHaveLength(Math.min(20, Math.max(0, stoppedCall - 3)));
});

test("BR-6-B ett svar som inte går att nå eller förstå stoppar också", async () => {
  const broken: AnswerTo[] = [
    () => { throw new TypeError("network"); },
    () => new Response("<html>"),
    (url, call) => (call === 3 ? Response.json({ data: "inte en lista" }) : working(url, call)),
    (url, call) => (call === 3 ? Response.json({ data: [{ ...found, prices: null }] }) : working(url, call)),
    (url, call) => (call === 3 ? Response.json({ data: [{ ...found, amount: "1" }] }) : working(url, call)),
  ];
  for (const answerTo of broken) expect((await (await run({ answerTo })).response.json()).stopped).toEqual({ status: null });
});

test("BR-6-B varken nyckeln eller ägarens adress finns i svaret till appen", async () => {
  const text = await (await run()).response.text();
  expect(text).not.toContain(key);
  expect(text).not.toContain(me.user.email);
  expect(await (await run({ answerTo: () => { throw new Error(key); } })).response.text()).not.toContain(key);
});
