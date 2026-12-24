import { expect, test } from "vitest";
import type { Access } from "../_shared/access.ts";
import { tryReceptApi } from "./try-receptapi.ts";

const key = "hemlig-nyckel";

/** Made up, with the same fields as https://receptapi.se/openapi.json. */
const listed = (slug: string) => ({ slug, title: `Rätt ${slug}`, total_minutes: 30, servings: 4, category: "huvudratt", tags: ["vardag"] });
const whole = (slug: string) => ({
  ...listed(slug),
  source: { name: "Exempel", url: `https://www.exempel.se/${slug}` },
  ingredients: [
    { position: 2, raw_text: "Salt" },
    { position: 1, raw_text: "2\u00a0dl ris" },
  ],
});
const answer = (data: unknown, total?: number) => Response.json({ data, meta: { attribution: "Data från ReceptAPI – receptapi.se", total } }, { headers: { "x-ratelimit-remaining": "76" } });

type AnswerTo = (url: URL, call: number) => Response;

interface Trial {
  access?: Access;
  isKeyMissing?: boolean;
  answerTo?: AnswerTo;
}

/** Every search finds as many as it asks for, and all of them are different. */
const generous: AnswerTo = (url, call) => {
  const slug = /\/recipes\/(.+)$/.exec(url.pathname)?.[1];
  return slug ? answer(whole(slug)) : answer(Array.from({ length: Number(url.searchParams.get("limit")) }, (_, index) => listed(`${call}-${index}`)), 120);
};

async function run({ answerTo = generous, access = "member", isKeyMissing = false }: Trial = {}) {
  const asked: Request[] = [];
  const steps: string[] = [];
  const response = await tryReceptApi(new Request("https://projekt.example", { method: "POST" }), {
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

test.each([["signed-out", 401], ["no-household", 403]] as const)("BR-11-A den som är %s får svar %i och inget anrop görs", async (access, status) => {
  const { response, asked } = await run({ access });
  expect(response.status).toBe(status);
  expect(asked).toEqual([]);
});

test("BR-11-A utan nyckel görs inget anrop", async () => {
  const { response, asked } = await run({ isKeyMissing: true });
  expect(response.status).toBe(501);
  expect(asked).toEqual([]);
});

test("BR-11-A högst 20 recept hämtas, ett i taget med paus och med nyckeln", async () => {
  const { response, asked, steps } = await run();
  const result = await response.json();
  expect(result.recipes).toHaveLength(20);
  expect(result).toMatchObject({ calls: 24, remaining: 76, stopped: null });
  expect(asked).toHaveLength(24);
  expect(steps.join(" ")).toBe(Array(24).fill("fetch").join(" pause "));
  for (const request of asked) {
    expect(request.url).toMatch(/^https:\/\/receptapi\.se\/api\/v1\/recipes[?/]/);
    expect(request.headers.get("x-api-key")).toBe(key);
    expect(request.headers.get("user-agent")).toContain("Veckokassen");
    // The key must not follow along to another address.
    expect(request.redirect).toBe("error");
  }
});

test("BR-11-D raderna kommer precis som de var skrivna, i receptets ordning och med källan", async () => {
  const result = await (await run()).response.json();
  expect(result.recipes[0]).toEqual({ id: "1-0", title: "Rätt 1-0", url: "https://www.exempel.se/1-0", minutes: 30, servings: 4, tags: ["vardag"], rows: ["2\u00a0dl ris", "Salt"] });
  expect(result.searches[0]).toEqual({ query: "category=huvudratt&tag=vegetariskt", total: 120 });
});

test("BR-11-A ett recept utan tid och portioner är med ändå", async () => {
  const { response } = await run({ answerTo: (url, call) => (url.search ? generous(url, call) : answer({ ...whole("a"), total_minutes: null, servings: undefined })) });
  expect(await response.json()).toMatchObject({ recipes: Array(20).fill({ minutes: null, servings: null }), stopped: null });
});

test("BR-11-A ett recept som finns i flera sökningar hämtas en gång", async () => {
  const { response, asked } = await run({ answerTo: (url) => (url.search ? answer([listed("samma")], 1) : answer(whole("samma"))) });
  expect((await response.json()).recipes).toHaveLength(1);
  expect(asked).toHaveLength(5);
});

test.each([1, 7])("BR-11-A blir anrop %i stoppat görs inget nytt försök, och det som hann hämtas är med", async (stoppedCall) => {
  const { response, asked } = await run({ answerTo: (url, call) => (call === stoppedCall ? new Response("Vercel Security Checkpoint", { status: 429 }) : generous(url, call)) });
  const result = await response.json();
  expect(asked).toHaveLength(stoppedCall);
  expect(result.stopped).toEqual({ status: 429 });
  // Without this header it is not the daily limit that stopped us.
  expect(result.remaining).toBeNull();
  expect(result.recipes).toHaveLength(Math.max(0, stoppedCall - 5));
});

test("BR-11-A ett svar som inte går att nå eller förstå stoppar också", async () => {
  const broken: AnswerTo[] = [
    () => { throw new TypeError("network"); },
    () => new Response("<html>"),
    () => answer("inte en lista"),
    // The total is missing.
    (url) => (url.search ? answer([listed("a")]) : answer(whole("a"))),
    (url, call) => (call < 5 ? generous(url, call) : answer({ ...whole("x"), ingredients: null })),
  ];
  for (const answerTo of broken) {
    const { response } = await run({ answerTo });
    expect((await response.json()).stopped).toEqual({ status: null });
  }
});

test("BR-11-A nyckeln finns aldrig i svaret till appen", async () => {
  expect(await (await run()).response.text()).not.toContain(key);
  expect(await (await run({ answerTo: () => { throw new Error(key); } })).response.text()).not.toContain(key);
});
