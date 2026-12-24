export interface TriedRecipe {
  readonly id: string;
  readonly title: string;
  /** The recipe's own source, not ReceptAPI. */
  readonly url: string;
  /** null when the recipe does not say. */
  readonly minutes: number | null;
  readonly servings: number | null;
  readonly tags: readonly string[];
  /** Exactly as they came, since ReceptAPI does not allow us to remove its marking. */
  readonly rows: readonly string[];
}

interface Listed {
  readonly slugs: readonly string[];
  readonly total: number;
}

// The answers are described in https://receptapi.se/openapi.json. Each function throws when an answer looks different.

export function readList(answer: unknown): Listed {
  const { data, meta } = record(answer);
  return { slugs: list(data).map((found) => text(record(found).slug)), total: number(record(meta).total) };
}

export function readRecipe(answer: unknown): TriedRecipe {
  const { slug, title, source, total_minutes, servings, tags, ingredients } = record(record(answer).data);
  const rows = list(ingredients).map(record).toSorted((a, b) => number(a.position) - number(b.position));
  return {
    id: text(slug),
    title: text(title),
    url: text(record(source).url),
    minutes: numberOrNull(total_minutes),
    servings: numberOrNull(servings),
    tags: list(tags).map(text),
    rows: rows.map((row) => text(row.raw_text)),
  };
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null;

function record(value: unknown) {
  if (!isRecord(value)) throw new TypeError("not an object");
  return value;
}

function list(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) throw new TypeError("not a list");
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new TypeError("not text");
  return value;
}

const numberOrNull = (value: unknown) => (value === null || value === undefined ? null : number(value));

function number(value: unknown): number {
  if (typeof value !== "number") throw new TypeError("not a number");
  return value;
}
