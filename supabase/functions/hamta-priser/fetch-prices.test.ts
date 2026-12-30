import { expect, test } from "vitest";
import { type Database, fetchPrices, type StoreToPrice } from "./fetch-prices.ts";

const key = "hemlig-nyckel";
const shelf = "Mejeri > Smör";
const product = (id: string, more = {}) => ({ id, gtin: `0${id}`, name: "Smör", brand: null, amount: 500, unit: "g", isForSale: true, ...more });
const ica: StoreToPrice = { chain: "ica", store_id: "1", is_waiting: true, links: [{ ware: "smör", isReviewed: true, isWatched: false, product: product("7") }] };
const lidl: StoreToPrice = { chain: "lidl", store_id: "3", is_waiting: true, links: [{ ware: "smör", isReviewed: true, isWatched: false, product: product("5", { gtin: null, category: "Kyla" }) }] };

/** Made up, with the same fields as https://primat.nu/api/v3/openapi.json. */
const found = (id: string, category: string, more = {}) => ({ product_id: id, gtin: `0${id}`, name: "Smör", brand: null, category, amount: 500, unit: "g", prices: { regular: 55, effective: 55 }, ...more });
const campaign = (more: { product_id: string; name: string; category?: string }) => ({ gtin: null, brand: null, category: shelf, amount: 500, unit: "g", price: 40, effective_price: 40, offer_price: 40, ...more });

interface Question {
  readonly path: string;
  /** Such as "ica:1". */
  readonly store: string;
  readonly limit: number;
  readonly cursor: string | null;
  /** The lookups. */
  readonly body: { readonly lookups: readonly object[] } | undefined;
}
type AnswerTo = (question: Question, call: number) => Response;
const working: AnswerTo = ({ path, store }) => {
  if (path === "batch") return Response.json({ data: [{ results: store === "ica:1" ? [found("7", shelf)] : [] }] });
  return Response.json({ data: store === "ica:1" ? [campaign({ product_id: "8", name: "Smör Osaltat" }), campaign({ product_id: "9", name: "Kakor Smör", category: "Kakor" })] : [campaign({ product_id: "6", name: "Smör Rullat", category: "Kyla" })], next_cursor: null });
};

interface Run {
  claim?: Awaited<ReturnType<Database["claim"]>>;
  stores?: readonly StoreToPrice[];
  isOnlyWaiting?: boolean;
  isKeyMissing?: boolean;
  isSavingBroken?: boolean;
  answerTo?: AnswerTo;
}

/** steps has everything that was done, in order. saved has the id, the wares and then the shelfWares of each price. */
async function run({ claim = { status: "free", rows: 1900 }, stores = [ica, lidl], isOnlyWaiting = false, isKeyMissing = false, isSavingBroken = false, answerTo = working }: Run = {}) {
  const steps: string[] = [];
  const saved: Record<string, unknown> = {};
  let calls = 0;
  const response = await fetchPrices({
    isOnlyWaiting,
    key: isKeyMissing ? undefined : key,
    fetch: async (request) => {
      const { pathname, searchParams } = new URL(request.url);
      const body = request.method === "POST" ? await request.json() : undefined;
      const question = { path: pathname.replace("/api/v3/", ""), store: body ? String(body.stores) : (searchParams.get("stores") ?? ""), limit: Number(searchParams.get("limit")), cursor: searchParams.get("cursor"), body };
      steps.push(`${question.path} ${question.store}`);
      return answerTo(question, (calls += 1));
    },
    pause: async () => void steps.push("pause"),
    database: {
      claim: async () => claim,
      release: async ({ rowsLeft, refusedStatus }) => void steps.push(`release ${rowsLeft}${refusedStatus ? ` refused ${refusedStatus}` : ""}`),
      storesToPrice: async () => stores,
      save: async ({ chain, store_id }, { prices, isComplete }) => {
        steps.push(`save ${chain}:${store_id} complete: ${isComplete}`);
        if (isSavingBroken && chain === "ica") throw new Error("the database answered 503");
        saved[chain] = prices.map(({ id, wares, shelfWares }) => [id, wares, ...shelfWares]);
      },
    },
  });
  return { answer: { status: response.status, ...(await response.json()) }, steps, saved };
}

test("BR-6-B varje butik hämtas för sig med paus: först det som är kopplat i alla butiker, sedan kampanjerna", async () => {
  const { answer, steps, saved } = await run();
  expect(steps).toEqual(["pause", "batch ica:1", "pause", "batch lidl:3", "pause", "prices ica:1", "save ica:1 complete: true", "pause", "prices lidl:3", "save lidl:3 complete: true", "release 1896"]);
  // Only the campaigns that are certain for a ware are saved.
  expect(saved).toEqual({ ica: [["8", ["smör"]], ["7", []]], lidl: [["6", ["smör"]]] });
  // The answer ends up in a public log, so it has no prices, stores or wares.
  expect(answer).toEqual({ status: 200, saved: 2, failed: 0, waiting: 0, rows: 4 });
});

test("BR-6-B en extra dag hämtas bara kampanjerna i de butiker som saknar dem", async () => {
  const { answer, steps } = await run({ isOnlyWaiting: true, stores: [ica, { ...lidl, is_waiting: false }] });
  expect(steps).toEqual(["pause", "batch ica:1", "pause", "prices ica:1", "save ica:1 complete: true", "release 1897"]);
  expect(answer).toEqual({ status: 200, saved: 1, failed: 0, waiting: 0, rows: 3 });
});

test("BR-6-B en extra dag tas en butik i taget, så att de andras uppslagningar inte tar dess rader", async () => {
  const { steps } = await run({ isOnlyWaiting: true });
  expect(steps.filter((step) => step !== "pause")).toEqual(["batch ica:1", "prices ica:1", "save ica:1 complete: true", "batch lidl:3", "prices lidl:3", "save lidl:3 complete: true", "release 1896"]);
});

test("BR-6-B en extra dag gäller hyllan från en färdig butik i kedjan, utan att den slås upp igen", async () => {
  const ready: StoreToPrice = { ...ica, is_waiting: false, links: [{ ware: "smör", isReviewed: true, isWatched: false, product: product("7", { category: shelf }) }] };
  const { steps, saved } = await run({ isOnlyWaiting: true, stores: [{ ...ica, store_id: "2", links: [] }, ready], answerTo: () => Response.json({ data: [campaign({ product_id: "8", name: "Smör Osaltat" })] }) });
  expect(steps).toEqual(["pause", "prices ica:2", "save ica:2 complete: true", "release 1899"]);
  expect(saved).toEqual({ ica: [["8", ["smör"]]] });
});

test("BR-6 en butik där ingen hylla är känd blir färdig, så att den inte väntar för alltid", async () => {
  const { answer } = await run({ stores: [ica, { ...ica, store_id: "2", links: [] }], answerTo: () => Response.json({ data: [] }) });
  expect(answer).toEqual({ status: 200, saved: 2, failed: 0, waiting: 0, rows: 0 });
});

test("BR-6-B misslyckas en färdig butik för hand väntar den inte, eftersom kampanjerna från förra gången gäller", async () => {
  const { answer } = await run({ stores: [{ ...ica, is_waiting: false }], answerTo: () => new Response(null, { status: 503 }) });
  expect(answer).toEqual({ status: 502, saved: 0, failed: 1, waiting: 0, rows: 1, problem: "failed" });
});

test("BR-10-B tar raderna slut är jobbet ändå rött om en butik är trasig", async () => {
  const answerTo: AnswerTo = ({ store, limit }) => (store === "ica:1" ? new Response(null, { status: 503 }) : Response.json({ data: Array.from({ length: limit }, () => campaign({ product_id: "6", name: "Smör" })), next_cursor: "mer" }));
  const { answer } = await run({ claim: { status: "free", rows: 251 }, answerTo });
  expect(answer).toMatchObject({ status: 502, failed: 1, problem: "failed" });
});

test("BR-6 en extra dag när alla butiker är färdiga kostar inget anrop", async () => {
  const { answer, steps } = await run({ isOnlyWaiting: true, stores: [{ ...ica, is_waiting: false }] });
  expect(steps).toEqual(["release 1900"]);
  expect(answer).toEqual({ status: 200, saved: 0, failed: 0, waiting: 0, rows: 0 });
});

test("BR-6-B en vanlig dag och för hand hämtas även de färdiga butikerna", async () => {
  const { steps } = await run({ stores: [{ ...ica, is_waiting: false }] });
  expect(steps).toContain("save ica:1 complete: true");
});

test("BR-6-B en kopplad vara som har kampanj sparas en gång", async () => {
  const { saved } = await run({ stores: [ica], answerTo: ({ path }) => Response.json(path === "batch" ? { data: [{ results: [found("7", shelf, { prices: { regular: 55, effective: 40, offer: { price: 40 } } })] }] } : { data: [campaign({ product_id: "7", name: "Smör" })] }) });
  expect(saved).toEqual({ ica: [["7", ["smör"]]] });
});

test("BR-6-B hyllan från en butik gäller i kedjans andra butiker, även när varan inte finns där", async () => {
  const other: StoreToPrice = { chain: "ica", store_id: "2", is_waiting: true, links: [] };
  const { steps, saved } = await run({ stores: [ica, other], answerTo: ({ path, store }) => (path === "batch" ? working({ path, store, limit: 0, cursor: null, body: undefined }, 0) : Response.json({ data: [campaign({ product_id: "8", name: "Smör Osaltat" })] })) });
  expect(steps).not.toContain("batch ica:2");
  expect(saved).toEqual({ ica: [["8", ["smör"]]] });
});

test("BR-6 en butik utan godkända varor kostar inget anrop", async () => {
  expect(await run({ stores: [{ ...ica, links: [] }], isKeyMissing: true })).toEqual({ answer: { status: 200, saved: 0, failed: 0, waiting: 0, rows: 0 }, steps: ["release 1900"], saved: {} });
});

test("BR-6 många varor delas upp, och samma vara slås bara upp en gång", async () => {
  const links = Array.from({ length: 101 }, (_, index) => ({ ware: `vara ${index}`, isReviewed: true, isWatched: false, product: product(String(index)) }));
  const lookups: number[] = [];
  await run({ stores: [{ ...ica, links: [...links, { ware: "annat namn", isReviewed: true, isWatched: false, product: product("0") }] }], answerTo: ({ body }) => (lookups.push(body?.lookups.length ?? 0), Response.json({ data: [] })) });
  expect(lookups).toEqual([100, 1]);
});

test("BR-6 kampanjerna hämtas sida för sida, och aldrig fler rader än det som är kvar", async () => {
  const asked: unknown[] = [];
  const answerTo: AnswerTo = (question, call) => {
    if (question.path === "batch") return working(question, call);
    asked.push([question.limit, question.cursor]);
    return Response.json({ data: Array.from({ length: question.limit }, () => campaign({ product_id: "8", name: "Smör Osaltat" })), next_cursor: "mer" });
  };
  const { answer, steps, saved } = await run({ claim: { status: "free", rows: 251 }, answerTo });
  expect(asked).toEqual([[200, null], [50, "mer"]]);
  // What is already paid for is saved. The rest comes on another day, so the job is not red.
  expect(saved).toEqual({ ica: [["8", ["smör"]], ["7", []]], lidl: [] });
  expect(answer).toEqual({ status: 200, saved: 2, failed: 0, waiting: 2, rows: 251, problem: "usedUp" });
  expect(steps.slice(-3)).toEqual(["save ica:1 complete: false", "save lidl:3 complete: false", "release 0"]);
});

test("BR-6 en uppslagning som inte ryms i dagens rader görs inte", async () => {
  const { answer, steps } = await run({ claim: { status: "free", rows: 0 } });
  expect(answer).toEqual({ status: 200, saved: 0, failed: 0, waiting: 2, rows: 0, problem: "usedUp" });
  expect(steps).toEqual(["release 0"]);
});

test.each([
  ["svarar 503", () => new Response(null, { status: 503 })],
  ["svarar med en webbsida", () => new Response("<html>")],
  ["inte finns längre", () => Response.json({ data: [], unknown_stores: ["ica:1"] })],
  ["bryter nätet", () => { throw new TypeError(key); }],
])("V4 BR-10-B en butik som %s stoppar inte de andra, och jobbet blir rött", async (_, broken) => {
  const { answer, saved } = await run({ answerTo: (question, call) => (question.store === "ica:1" ? broken() : working(question, call)) });
  expect(saved).toEqual({ lidl: [["6", ["smör"]]] });
  // The key is never in the answer.
  expect(answer).toEqual({ status: 502, saved: 1, failed: 1, waiting: 1, rows: 2, problem: "failed" });
});

test("BR-10-B går bara kampanjerna inte att hämta sparas butikens andra priser", async () => {
  const { answer, saved } = await run({ answerTo: (question, call) => (question.path === "prices" && question.store === "ica:1" ? new Response(null, { status: 503 }) : working(question, call)) });
  expect(saved).toEqual({ ica: [["7", []]], lidl: [["6", ["smör"]]] });
  // Primat can have counted all the rows that we asked for.
  expect(answer).toEqual({ status: 502, saved: 2, failed: 1, waiting: 1, rows: 202, problem: "failed" });
});

test("BR-10-B går en butik inte att spara sparas de andra", async () => {
  const { answer, saved } = await run({ isSavingBroken: true });
  expect(Object.keys(saved)).toEqual(["lidl"]);
  expect(answer).toEqual({ status: 502, saved: 1, failed: 1, waiting: 1, rows: 4, problem: "failed" });
});

test("BR-10-B nekas vi görs inget nytt försök, men det som hann hämtas sparas", async () => {
  const { answer, steps, saved } = await run({ answerTo: (question, call) => (call === 2 ? new Response(null, { status: 429 }) : working(question, call)) });
  expect(steps).toEqual(["pause", "batch ica:1", "pause", "batch lidl:3", "save ica:1 complete: false", "release 1898 refused 429"]);
  expect(saved).toEqual({ ica: [["7", []]] });
  expect(answer).toEqual({ status: 502, saved: 1, failed: 0, waiting: 2, rows: 2, problem: "refused" });
});

test.each(["refused", "busy"] as const)("BR-10-B säger databasen %s görs inget anrop, och jobbet blir rött", async (status) => {
  expect(await run({ claim: { status } })).toEqual({ answer: { status: 502, problem: status }, steps: [], saved: {} });
});

test("BR-6 är dagens rader redan slut görs inget anrop, men jobbet blir inte rött", async () => {
  expect(await run({ claim: { status: "usedUp" } })).toEqual({ answer: { status: 200, problem: "usedUp" }, steps: [], saved: {} });
});

test("BR-6 utan nyckel görs inget anrop, och jobbet blir rött", async () => {
  expect(await run({ isKeyMissing: true })).toEqual({ answer: { status: 502, problem: "noKey" }, steps: ["release 1900"], saved: {} });
});

test("BR-6-B en kampanj som bara gäller online används inte för ett annat märke", async () => {
  const online = { ...campaign({ product_id: "8", name: "Smör Osaltat" }), offer_label: "2 för 30. Gäller endast online" };
  const { saved } = await run({ stores: [ica], answerTo: (question, call) => (question.path === "batch" ? working(question, call) : Response.json({ data: [online] })) });
  expect(saved).toEqual({ ica: [["7", []]] });
});

/** The app has linked biscuits to butter, so their shelf is wrong. */
const biscuits = { ware: "smör", isReviewed: false, isWatched: false, product: product("9", { name: "Kakor Smör", category: "Kakor" }) };
const onlyOffers: AnswerTo = (question, call) => (question.path === "batch" ? Response.json({ data: [] }) : working({ ...question, store: "ica:1" }, call));

test("BR-6-F det som appen har kopplat får kampanjer på andra märken, tills hushållet har godkänt något i kedjan", async () => {
  const automatic = { ...ica, links: [{ ware: "smör", isReviewed: false, isWatched: false, product: product("7", { category: shelf }) }] };
  expect((await run({ stores: [automatic], answerTo: onlyOffers })).saved).toEqual({ ica: [["8", ["smör"]]] });
  const reviewed = { ...ica, store_id: "2", links: [{ ware: "smör", isReviewed: true, isWatched: false, product: product("7", { category: shelf }) }] };
  expect((await run({ stores: [{ ...ica, links: [biscuits] }, reviewed], answerTo: onlyOffers })).saved).toEqual({ ica: [["8", ["smör"]]] });
});

test("BR-6-F, BR-18-A det som appen har kopplat ger kampanjer på andra märken även i Lidl", async () => {
  const automatic = { ...lidl, links: [{ ware: "smör", isReviewed: false, isWatched: true, product: product("7", { category: shelf }) }] };
  const answerTo: AnswerTo = ({ path }) => Response.json({ data: path === "batch" ? [] : [campaign({ product_id: "8", name: "Smör Osaltat" })] });
  expect((await run({ stores: [automatic], answerTo })).saved).toEqual({ lidl: [["8", ["smör"], "smör"]] });
});

test("BR-18-C på det bevakades hylla sparas alla kampanjer, vad de än heter och utan fler rader, men de ger inget pris på listan", async () => {
  const stores = [{ ...ica, links: ica.links.map((link) => ({ ...link, isWatched: true })) }];
  const products = [campaign({ product_id: "8", name: "Smör Osaltat" }), campaign({ product_id: "10", name: "Bregott" }), campaign({ product_id: "9", name: "Kakor Smör", category: "Kakor" })];
  const answerTo: AnswerTo = (question, call) => (question.path === "batch" ? working(question, call) : Response.json({ data: products }));
  const watched = await run({ stores, answerTo });
  expect(watched.saved).toEqual({ ica: [["8", ["smör"], "smör"], ["10", [], "smör"], ["7", []]] });
  const unwatched = await run({ stores: [ica], answerTo });
  expect(unwatched.saved).toEqual({ ica: [["8", ["smör"]], ["7", []]] });
  expect(watched.answer).toEqual(unwatched.answer);
});

test("BR-18-C bevakas varan i en annan butik i kedjan räknas hyllan även här", async () => {
  const other: StoreToPrice = { ...ica, store_id: "2", links: [{ ware: "smör", isReviewed: false, isWatched: true, product: product("7", { category: shelf }) }] };
  const { saved } = await run({ stores: [other, ica], answerTo: (question, call) => (question.path === "batch" ? working(question, call) : Response.json({ data: question.store === "ica:1" ? [campaign({ product_id: "10", name: "Bregott" })] : [] })) });
  expect(saved).toEqual({ ica: [["10", [], "smör"], ["7", []]] });
});
