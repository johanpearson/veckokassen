import { expect, test } from "vitest";
import { fetchFoods } from "../src/livsmedelsverket.ts";

const nutrient = (namn: string, enhet: string, varde: number) => ({ namn, enhet, varde, viktGram: 100, matrisenhet: "100 g ätlig del" });
/** Made up, with the same fields as https://dataportal.livsmedelsverket.se/livsmedel/swagger/index.html. */
const values = [
  nutrient("Energi (kJ)", "kJ", 335),
  nutrient("Energi (kcal)", "kcal", 80),
  nutrient("Protein", "g", 2.5),
  nutrient("Fett, totalt", "g", 0.1),
  nutrient("Kolhydrater, tillgängliga", "g", 16),
  nutrient("Fiber", "g", 2),
  { ...nutrient("Avfall (skal etc.)", "%", 20), matrisenhet: "100 g totalvikt" },
];

function source({ answers = values, status = 200 }: { answers?: readonly object[]; status?: number } = {}) {
  const log: string[] = [];
  return {
    log,
    fetch: async (request: Request) => {
      log.push(request.url.split("/api/v1/")[1] ?? "", request.headers.get("user-agent") ?? "");
      const body = request.url.includes("naringsvarden") ? answers : { nummer: 7, namn: "Exempelrot  rå ", version: "2026-06-29T00:18:24.893" };
      return Response.json(body, { status });
    },
    wait: async () => void log.push("wait"),
  };
}

test("BR-4-A importen hämtar ett livsmedel åt gången med paus och skriver en rad för varje", async () => {
  const from = source();
  expect(await fetchFoods([7], from)).toBe("7 | Exempelrot rå | 2026-06-29 | 80 | 2.5 | 0.1 | 16 | 2 | 20");
  const agent = "Veckokassen/1.0 (+https://github.com/johanpearson/veckokassen)";
  expect(from.log).toEqual(["livsmedel/7?sprak=1", agent, "wait", "livsmedel/7/naringsvarden?sprak=1", agent, "wait"]);
});

test("BR-4-A importen slutar vid första nekandet", async () => {
  const from = source({ status: 403 });
  await expect(fetchFoods([7, 8], from)).rejects.toThrow("403");
  expect(from.log).toHaveLength(2);
});

test.each([
  ["ett värde saknas", values.slice(0, -2)],
  ["ett värde har en annan enhet", values.map((each) => ({ ...each, enhet: "mg" }))],
  ["värdet gäller inte 100 g ätlig del", values.map((each) => ({ ...each, viktGram: 50 }))],
  ["värdet gäller vikten med skal", values.map((each) => ({ ...each, matrisenhet: "100 g totalvikt" }))],
])("BR-4-A importen stoppar i stället för att gissa när %s", async (_name, answers) => {
  await expect(fetchFoods([7], source({ answers }))).rejects.toThrow("Livsmedel 7");
});
