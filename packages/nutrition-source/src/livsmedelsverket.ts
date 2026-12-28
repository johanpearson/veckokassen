interface Source {
  readonly fetch: (request: Request) => Promise<Response>;
  /** Between two questions. */
  readonly wait: () => Promise<unknown>;
}

/** In the order that foods.ts has them, with the names and units in their answers. */
const columns = [
  ["Energi (kcal)", "kcal"],
  ["Protein", "g"],
  ["Fett, totalt", "g"],
  ["Kolhydrater, tillgängliga", "g"],
  ["Fiber", "g"],
  ["Avfall (skal etc.)", "%"],
] as const;

/** One line per food. Asks one question at a time and stops at the first answer that is not what we expect, see docs/sources/livsmedelsverket.md. */
export async function fetchFoods(numbers: readonly number[], source: Source): Promise<string> {
  const lines: string[] = [];
  for (const number of numbers) {
    const food = record(await ask(`${number}`, source));
    const values = await ask(`${number}/naringsvarden`, source);
    lines.push([number, text(food.namn).trim().replace(/\s+/gu, " "), text(food.version).slice(0, 10), ...columns.map(([name, unit]) => valueOf(values, { number, name, unit }))].join(" | "));
  }
  return lines.join("\n");
}

async function ask(path: string, { fetch, wait }: Source): Promise<unknown> {
  const headers = { "user-agent": "Veckokassen/1.0 (+https://github.com/johanpearson/veckokassen)" };
  const answer = await fetch(new Request(`https://dataportal.livsmedelsverket.se/livsmedel/api/v1/livsmedel/${path}?sprak=1`, { headers }));
  if (!answer.ok) throw new Error(`${path} answered ${answer.status}`);
  const body: unknown = await answer.json();
  await wait();
  return body;
}

interface Column {
  readonly number: number;
  readonly name: string;
  readonly unit: string;
}

function valueOf(values: unknown, { number, name, unit }: Column): number {
  const found = Array.isArray(values) ? values.map(record).find((each) => each.namn === name) : undefined;
  // The waste is a part of the whole weight, with the peel.
  const expected = { enhet: unit, viktGram: 100, ...(unit !== "%" && { matrisenhet: "100 g ätlig del" }) };
  const isAsExpected = Object.entries(expected).every(([key, value]) => found?.[key] === value);
  if (!isAsExpected || typeof found?.varde !== "number") throw new Error(`Livsmedel ${number} has no ${name} in ${unit} per 100 g`);
  return found.varde;
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null;

function record(value: unknown) {
  if (!isRecord(value)) throw new TypeError("not an object");
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new TypeError("not text");
  return value;
}
