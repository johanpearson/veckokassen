import { expect, test } from "vitest";
import { runJob } from "../src/run-job.ts";

async function run(fetch: () => Promise<Response>) {
  const asked: (readonly [string, string | null])[] = [];
  const outcome = await runJob(
    { job: "prices", query: "?only=waiting", url: "https://example.supabase.co", key: "hemlig" },
    async (question) => {
      asked.push([`${question.method} ${question.url}`, question.headers.get("apikey")]);
      return fetch();
    },
  );
  return { asked, ...outcome };
}
const noPrices = { saved: 0, failed: 0, waiting: 0, rows: 0 };

test("BR-24-A jobbet frågar sin funktion, och raden är samma överallt", async () => {
  const { asked, line, isFailed, log } = await run(async () => Response.json(noPrices));
  expect(asked).toEqual([["POST https://example.supabase.co/functions/v1/hamta-priser?only=waiting", "hemlig"]]);
  expect(line).toBe("✅ Inga priser att hämta: ingen butik stod på tur.");
  expect(isFailed).toBe(false);
  expect(log).toBe(line);
});

test("BR-24-C ett oväntat svar står i loggen, på en rad som GitHub inte kan tolka som ett kommando", async () => {
  const { line, isFailed, log } = await run(async () => new Response("::set-output name=x::y\n::error::z", { status: 404 }));
  expect(isFailed).toBe(true);
  expect(log).toBe(`Svaret: "::set-output name=x::y\\n::error::z"\n::error::${line}`);
});

test("BR-24-C ett känt fel är rött i loggen, utan det råa svaret", async () => {
  const { line, log } = await run(async () => Response.json({ problem: "busy" }, { status: 502 }));
  expect(log).toBe(`::error::${line}`);
});

test("BR-24-C svarar inte Supabase säger raden det", async () => {
  const { line, isFailed } = await run(async () => {
    throw new TypeError("fetch failed");
  });
  expect(line).toBe("❌ Det är oklart om priserna hämtades: Supabase svarade inte. Gör så här: kör jobbet igen. Blir det rött då också, se i Supabase om projektet är pausat.");
  expect(isFailed).toBe(true);
});

async function search(answers: readonly { readonly left: number; readonly problem?: string }[]) {
  let calls = 0;
  const { line } = await runJob({ job: "search", query: "", url: "https://example.supabase.co", key: "hemlig" }, async () => Response.json(answers[calls++] ?? { left: 99 }));
  return { calls, line };
}

test("BR-24-A sökningen frågar tills inget är kvar, och ger ett enda resultat", async () => {
  expect(await search([{ left: 20 }, { left: 10 }, { left: 0 }])).toEqual({ calls: 3, line: "✅ Alla varor är sökta: ingen sökning är kvar." });
});

test("BR-24-A sökningen slutar när Primat inte tar fler frågor, och senast efter 25 omgångar", async () => {
  expect((await search([{ left: 20 }, { left: 15, problem: "usedUp" }, { left: 0 }])).calls).toBe(2);
  expect((await search([])).calls).toBe(25);
});
