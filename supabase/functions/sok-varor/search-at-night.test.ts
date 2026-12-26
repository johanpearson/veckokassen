import { estimatedWares } from "@veckokassen/domain";
import { expect, test } from "vitest";
import type { Database } from "../_shared/primat-database.ts";
import { searchAtNight } from "./search-at-night.ts";

const todo = [{ household_id: "a", ware: "smör", chain: "ica", store_id: "2", left_to_search: 12 }] as const;

interface Run {
  claim?: Awaited<ReturnType<Database["claim"]>>;
  left?: Awaited<ReturnType<Database["waresToSearch"]>>;
  isKeyMissing?: boolean;
  status?: number;
  /** Those that the wares were asked for with. */
  asked?: unknown[];
}

/** steps has everything that was done, in order. */
async function run({ claim = "free", left = todo, isKeyMissing = false, status = 200, asked = [] }: Run = {}) {
  const steps: string[] = [];
  const response = await searchAtNight({
    key: isKeyMissing ? undefined : "hemlig-nyckel",
    fetch: async () => (steps.push("fetch"), Response.json({ data: [] }, { status })),
    pause: async () => void steps.push("pause"),
    database: {
      claim: async (rows) => (steps.push(`claim ${rows}`), claim),
      release: async (refusedStatus) => void steps.push(refusedStatus === undefined ? "release" : `refused ${refusedStatus}`),
      ingredientsToSearch: async () => [
        { household_id: "a", ingredients: [{ item: "Drakfrukt", amount: 300, unit: "g" }, { item: "salt och flingsalt", amount: null, unit: null }, { item: "gula lökar", amount: 2, unit: "st" }] },
        { household_id: "b", ingredients: [{ item: "vatten", amount: 1, unit: "l" }] },
        { household_id: "c", ingredients: [{ item: "smör", amount: 50, unit: "g" }, { item: "smör eller margarin", amount: 1, unit: "msk" }] },
      ],
      waresToSearch: async (...question) => (asked.push(question), left),
      saveSearch: async ({ household_id, ware }) => void steps.push(`save ${household_id} ${ware}`),
    },
  });
  return { status: response.status, answer: await response.json(), steps };
}

test("BR-6 nattens jobb söker det som är kvar och säger hur mycket som återstår", async () => {
  expect(await run()).toEqual({ status: 200, answer: { left: 11 }, steps: ["claim 8", "pause", "fetch", "save a smör", "release"] });
});

test("BR-6 när inget är kvar görs inget anrop, inte heller utan nyckel", async () => {
  expect(await run({ left: [], isKeyMissing: true })).toEqual({ status: 200, answer: { left: 0 }, steps: [] });
});

test.each(["usedUp", "busy"] as const)("BR-6 säger databasen %s fortsätter jobbet nästa natt, och det är inget fel", async (claim) => {
  expect(await run({ claim })).toEqual({ status: 200, answer: { left: 12, problem: claim }, steps: ["claim 8"] });
});

test("BR-10-B efter ett nekande görs inget nytt försök, och jobbet blir rött", async () => {
  expect(await run({ status: 403 })).toEqual({ status: 502, answer: { left: 12, problem: "refused" }, steps: ["claim 8", "pause", "fetch", "refused 403"] });
  expect(await run({ claim: "refused" })).toEqual({ status: 502, answer: { left: 12, problem: "refused" }, steps: ["claim 8"] });
});

test("BR-6 svarar ingen butik, eller saknas nyckeln, blir jobbet rött", async () => {
  expect((await run({ status: 503 })).answer).toEqual({ left: 12, problem: "failed" });
  expect(await run({ isKeyMissing: true })).toEqual({ status: 502, answer: { left: 12, problem: "noKey" }, steps: [] });
});

test.each([false, true])("BR-6-B varje hushålls recept söks först, med namnen som listan kan ha, och sedan prislistan (utan nyckel: %s)", async (isKeyMissing) => {
  const asked: unknown[] = [];
  await run({ asked, isKeyMissing });
  expect(asked).toEqual([[estimatedWares, { a: ["drakfrukt", "flingsalt", "salt", "gul lök"], b: [], c: ["smör", "smör eller margarin"] }]]);
});

test("BR-10-B vill butiken inte söka på ett namn från ett recept söks det inte igen, och de andra varorna får sin tur", async () => {
  const [butter] = todo;
  const odd = { ...butter, ware: "drakfrukt" };
  expect(await run({ left: [odd, odd], status: 422 })).toEqual({ status: 200, answer: { left: 10 }, steps: ["claim 16", "pause", "fetch", "save a drakfrukt", "pause", "fetch", "save a drakfrukt", "release"] });
  expect((await run({ status: 422 })).answer).toEqual({ left: 12, problem: "failed" });
});
