import { expect, test } from "vitest";
import { type Database, removeRecipes } from "./remove-recipes.ts";

const key = "hemlig-nyckel";

interface Run {
  claim?: Awaited<ReturnType<Database["claim"]>>;
  isKeyMissing?: boolean;
  /** Made up. We have not seen how a real one looks, see readRemoved. */
  answer?: () => Response;
}

/** steps has everything that was done, in order. */
async function run({ claim = { status: "free", since: "2026-12-18" }, isKeyMissing = false, answer = () => Response.json({ data: [{ slug: "a" }, { slug: "b" }] }) }: Run = {}) {
  const steps: string[] = [];
  const response = await removeRecipes({
    key: isKeyMissing ? undefined : key,
    fetch: async ({ url }) => (steps.push(url), answer()),
    database: {
      claim: async () => claim,
      release: async ({ refusedStatus, isUsedUp }) => void steps.push(refusedStatus ? `refused ${refusedStatus}` : isUsedUp ? "used up" : "release"),
      remove: async (slugs) => (steps.push(`remove ${slugs}`), 3),
    },
  });
  return { status: response.status, answer: await response.json(), steps };
}
const visit = "https://receptapi.se/api/v1/recipes/removed?since=2026-12-18";

test("BR-11-A det som ReceptAPI har tagit bort raderas, och svaret säger bara hur många", async () => {
  expect(await run()).toEqual({ status: 200, answer: { removed: 3 }, steps: [visit, "remove a,b"] });
});

test("BR-11-A är inget borttaget är jobbet ändå klart", async () => {
  expect((await run({ answer: () => Response.json({ data: [] }) })).steps).toEqual([visit, "remove "]);
});

test("BR-11-A har det inte gått en vecka görs inget, och det är inget fel", async () => {
  expect(await run({ claim: { status: "done" }, isKeyMissing: true })).toEqual({ status: 200, answer: {}, steps: [] });
});

test.each(["refused", "busy", "usedUp"] as const)("BR-11-A säger databasen %s görs inget anrop, och jobbet blir rött", async (status) => {
  expect(await run({ claim: { status } })).toEqual({ status: 502, answer: { problem: status }, steps: [] });
});

test("BR-11-A utan nyckel görs inget anrop, och jobbet blir rött", async () => {
  expect(await run({ isKeyMissing: true })).toEqual({ status: 502, answer: { problem: "noKey" }, steps: ["release"] });
});

test.each([
  ["nekas vi", () => new Response(null, { status: 429 }), "refused", "refused 429"],
  ["är dagens gräns nådd", () => new Response(null, { status: 429, headers: { "x-ratelimit-remaining": "0" } }), "usedUp", "used up"],
  ["svarar inte ReceptAPI", () => new Response(null, { status: 503 }), "failed", "release"],
  ["går svaret inte att läsa", () => Response.json({ data: [{}] }), "failed", "release"],
  ["bryts nätet", () => { throw new TypeError(key); }, "failed", "release"],
] as const)("BR-11-A %s raderas inget, och jobbet blir rött", async (_, answer, problem, last) => {
  // The key is never in the answer.
  expect(await run({ answer })).toEqual({ status: 502, answer: { problem }, steps: [visit, last] });
});
