import { expect, test } from "vitest";
import type { jobs } from "../src/jobs.ts";
import { runJob } from "../src/run-job.ts";

async function line(job: keyof typeof jobs, status: number, answer: unknown) {
  const response = new Response(typeof answer === "string" ? answer : JSON.stringify(answer), { status });
  return (await runJob({ job, query: "", url: "https://example.supabase.co", key: "hemlig" }, async () => response)).line;
}

test.each<[string, number, object, string]>([
  ["allt är sparat", 200, { saved: 2, failed: 0, waiting: 0, rows: 860 }, "✅ Priser hämtade: 2 butiker sparade, ingen väntar."],
  ["en butik", 200, { saved: 1, failed: 0, waiting: 0, rows: 9 }, "✅ Priser hämtade: 1 butik sparad, ingen väntar."],
  ["ingen butik var på tur", 200, { saved: 0, failed: 0, waiting: 0, rows: 0 }, "✅ Inga priser att hämta: ingen butik stod på tur."],
  ["dagens rader är slut", 200, { saved: 3, failed: 0, waiting: 2, rows: 1900, problem: "usedUp" }, "⏸️ Prishämtningen fortsätter en annan dag: dagens rader hos Primat är slut. 3 butiker sparade, 2 väntar på kampanjer. Du behöver inte göra något."],
  ["raderna tog slut men ingen butik väntar", 200, { saved: 3, failed: 0, waiting: 0, rows: 1900, problem: "usedUp" }, "⏸️ Prishämtningen fortsätter en annan dag: dagens rader hos Primat är slut. 3 butiker sparade. Du behöver inte göra något."],
  ["raderna var slut från början", 200, { problem: "usedUp" }, "⏸️ Prishämtningen fortsätter en annan dag: dagens rader hos Primat är slut. Du behöver inte göra något."],
  ["en butik svarade inte", 502, { saved: 1, failed: 1, waiting: 1, rows: 400, problem: "failed" }, "❌ Alla priser kom inte med: det gick fel för 1 butik. 1 butik sparad, 1 väntar på kampanjer. Gör så här: kör jobbet igen. Blir det rött då också, be Claude titta."],
  ["något annat gick fel", 502, { problem: "failed" }, "❌ Priserna hämtades inte: något gick fel på vägen. Gör så här: kör jobbet igen. Blir det rött då också, be Claude titta."],
  ["nyckeln saknas", 502, { problem: "noKey" }, "❌ Priserna hämtades inte: nyckeln till Primat saknas. Gör så här: lägg in PRIMAT_API_KEY i Supabase, se steg 9 i docs/SETUP.md."],
  ["Primat har sagt nej", 502, { saved: 1, failed: 0, waiting: 1, rows: 5, problem: "refused" }, "❌ Alla priser kom inte med: Primat har sagt nej. 1 butik sparad, 1 väntar på kampanjer. Gör så här: kör inte jobbet igen. Följ steg 9 i docs/SETUP.md."],
  ["Primat har sagt nej efter att en butik krånglat", 502, { saved: 1, failed: 1, waiting: 0, rows: 5, problem: "refused" }, "❌ Alla priser kom inte med: Primat har sagt nej. 1 butik sparad. Gör så här: kör inte jobbet igen. Följ steg 9 i docs/SETUP.md."],
  ["någon annan frågar just nu", 502, { problem: "busy" }, "❌ Priserna hämtades inte: någon annan frågade Primat samtidigt. Gör så här: kör jobbet igen om en stund."],
])("BR-24-B priserna: %s", async (_, status, answer, text) => {
  expect(await line("prices", status, answer)).toBe(text);
});

test.each<[string, number, object, string]>([
  ["en mobil fick en, och en gammal adress är borta", 200, { sent: 1, removed: 1, failed: 0 }, "✅ Notiser skickade: 1 mobil fick en notis. 1 gammal adress togs bort."],
  ["flera mobiler", 200, { sent: 3, removed: 2, failed: 0 }, "✅ Notiser skickade: 3 mobiler fick en notis. 2 gamla adresser togs bort."],
  ["inget var nytt", 200, { sent: 0, removed: 0, failed: 0 }, "✅ Inga notiser skickade: ingen mobil fick något nytt."],
  ["bara en gammal adress", 200, { sent: 0, removed: 1, failed: 0 }, "✅ Inga notiser skickade: ingen mobil fick något nytt. 1 gammal adress togs bort."],
  ["det gick fel för en mobil", 502, { sent: 2, removed: 0, failed: 1, problem: "failed" }, "❌ Notiserna gick inte hela vägen: det gick fel för 1 mobil. 2 mobiler fick en notis. Gör så här: vänta till nästa gång. Blir det rött då också, be Claude titta."],
  ["nyckeln saknas", 502, { problem: "noKey" }, "❌ Notiserna skickades inte: nyckeln för notiser saknas. Gör så här: lägg in PUSH_KEY i Supabase, se steg 10 i docs/SETUP.md."],
])("BR-24-B notiserna: %s", async (_, status, answer, text) => {
  expect(await line("notices", status, answer)).toBe(text);
});

test.each<[string, number, unknown, string]>([
  ["ett problem som vi inte känner till", 502, { problem: "constructor" }, "oväntat svar (502)"],
  ["ett svar utan siffror", 200, {}, "oväntat svar (200)"],
  ["en siffra som inte är en siffra", 200, { saved: "två", failed: 0, waiting: 0 }, "oväntat svar (200)"],
  ["en sida i stället för JSON", 404, "<html>", "oväntat svar (404)"],
  ["siffror men fel status", 500, { saved: 1, failed: 0, waiting: 0 }, "oväntat svar (500)"],
])("BR-24-C %s är ett fel, aldrig klart", async (_, status, answer, reason) => {
  expect(await line("prices", status, answer)).toBe(`❌ Det är oklart om priserna hämtades: ${reason}. Gör så här: be Claude titta. Hela svaret står i loggen.`);
});
