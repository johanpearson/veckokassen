import { estimatedWares } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { Access } from "../_shared/access.ts";
import type { Database } from "../_shared/primat-database.ts";
import { askPrimat } from "./ask-primat.ts";

const key = "hemlig-nyckel";
const butter = { product_id: "77", gtin: "0123", name: "Smör", brand: null, amount: 500, unit: "g", available: true, prices: { effective: 50 } };
const todo = [
  { household_id: "a", ware: "smör", chain: "ica", store_id: "2", left_to_search: 12 },
  { household_id: "a", ware: "smör", chain: "lidl", store_id: "3", left_to_search: 12 },
] as const;
type AnswerTo = (url: URL, call: number) => Response;
const working: AnswerTo = ({ pathname }) =>
  Response.json(pathname.endsWith("/products") ? { data: [butter] } : { stores: [{ chain: "ica", store_id: "2", name: "ICA Exempel", tier: "full", km: 1 }] });

interface Run {
  access?: Access;
  isKeyMissing?: boolean;
  body?: unknown;
  claim?: Awaited<ReturnType<Database["claim"]>>;
  left?: Awaited<ReturnType<Database["waresToSearch"]>>;
  answerTo?: AnswerTo;
}

/** steps has everything that was done, in order. */
async function run({ answerTo = working, access = "member", isKeyMissing = false, claim = "free", left = todo, body = { wares: true } }: Run = {}) {
  const steps: string[] = [];
  let calls = 0;
  const response = await askPrimat(new Request("https://projekt.example", { method: "POST", body: JSON.stringify(body) }), {
    accessOf: async () => access,
    key: isKeyMissing ? undefined : key,
    fetch: async (request) => {
      steps.push("fetch");
      return answerTo(new URL(request.url), (calls += 1));
    },
    pause: async () => void steps.push("pause"),
    databaseFor: () => ({
      claim: async (rows) => (steps.push(`claim ${rows}`), claim),
      release: async (refusedStatus) => void steps.push(refusedStatus === undefined ? "release" : `refused ${refusedStatus}`),
      ingredientsToSearch: async () => [],
      waresToSearch: async (wares) => (expect(wares).toEqual(estimatedWares), left),
      saveSearch: async ({ ware, chain, store_id }, hits, certain) => void steps.push(`save ${ware} ${chain}:${store_id} ${hits.length}${certain ? ` certain ${certain.id}` : ""}`),
    }),
  });
  return { response, steps };
}
const search = async (options: Run = {}) => {
  const { response, steps } = await run(options);
  return { answer: await response.json(), steps };
};

test.each([["signed-out", 401], ["no-household", 403]] as const)("BR-6 den som är %s får svar %i och inget görs", async (access, status) => {
  const { response, steps } = await run({ access });
  expect(response.status).toBe(status);
  expect(steps).toEqual([]);
});

test.each([[{ place: " " }], [{ place: 5 }], [{ place: "x".repeat(101) }], [null], [[]], [{}]])("BR-6 frågan %j går inte att använda", async (body) => {
  const { response, steps } = await run({ body });
  expect(response.status).toBe(400);
  expect(steps).toEqual([]);
});

test("BR-6 utan nyckel görs inget anrop", async () => {
  expect(await search({ isKeyMissing: true })).toEqual({ answer: { problem: "noKey" }, steps: [] });
});

test("BR-6 butikerna på en ort hämtas utan att det kostar rader", async () => {
  const { answer, steps } = await search({ body: { place: " Exempelstad " } });
  expect(answer).toEqual({ stores: [{ chain: "ica", storeId: "2", name: "ICA Exempel", isWhole: true, km: 1 }] });
  expect(steps).toEqual(["claim 0", "fetch", "release"]);
});

test("BR-6 en ort som inte finns går att rätta", async () => {
  expect(await search({ body: { place: "Xyz" }, answerTo: () => new Response(null, { status: 404 }) })).toEqual({ answer: { problem: "unknownPlace" }, steps: ["claim 0", "fetch", "release"] });
});

test("BR-6 varje sökning sparas för sig, med paus, och raderna räknas innan de hämtas", async () => {
  const { answer, steps } = await search();
  expect(answer).toEqual({ left: 10 });
  // The database decides in which stores the app may link it.
  expect(steps).toEqual(["claim 16", "pause", "fetch", "save smör ica:2 1 certain 77", "pause", "fetch", "save smör lidl:3 1 certain 77", "release"]);
});

test("BR-6 är allt sökt görs inget anrop", async () => {
  expect(await search({ left: [] })).toEqual({ answer: { left: 0 }, steps: [] });
});

test.each(["off", "refused", "busy", "usedUp"] as const)("BR-6, BR-21-B säger databasen %s görs inget anrop", async (claim) => {
  expect(await search({ claim })).toEqual({ answer: { left: 12, problem: claim }, steps: ["claim 16"] });
  expect(await search({ claim, body: { place: "Exempelstad" } })).toEqual({ answer: { problem: claim }, steps: ["claim 0"] });
});

test("BR-10-B nekas vi görs inget nytt försök, och det som hann hämtas är sparat", async () => {
  const { answer, steps } = await search({ answerTo: (url, call) => (call === 2 ? new Response(null, { status: 429 }) : working(url, call)) });
  expect(answer).toEqual({ left: 11, problem: "refused" });
  expect(steps.slice(-3)).toEqual(["pause", "fetch", "refused 429"]);
});

test("BR-10-B ett svar som inte går att läsa stoppar bara den butiken, och är inget nekande", async () => {
  const [ica, lidl] = todo;
  const { answer, steps } = await search({ left: [ica, lidl, { ...ica, ware: "ägg" }, { ...lidl, ware: "ägg" }], answerTo: (url, call) => (call === 1 ? new Response("<html>") : working(url, call)) });
  expect(answer).toEqual({ left: 10 });
  expect(steps).toEqual(["claim 32", "pause", "fetch", "pause", "fetch", "save smör lidl:3 1 certain 77", "pause", "fetch", "save ägg lidl:3 1", "release"]);
});

test("BR-10-B går inget svar att läsa säger appen till i stället för att fråga igen", async () => {
  expect((await search({ answerTo: () => new Response("<html>") })).answer).toEqual({ left: 12, problem: "failed" });
});

test("BR-6 nyckeln finns aldrig i svaret till appen", async () => {
  const { response } = await run({ answerTo: () => { throw new Error(key); } });
  expect(await response.text()).not.toContain(key);
});
