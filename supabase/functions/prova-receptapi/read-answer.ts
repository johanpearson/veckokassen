export interface TriedRecipe {
  readonly id: string;
  readonly title: string;
  /** The recipe's own source, not ReceptAPI. */
  readonly url: string;
  readonly minutes: number;
  readonly tags: readonly string[];
  /** Exactly as they came, since ReceptAPI does not allow us to remove its marking. */
  readonly rows: readonly string[];
}

interface Listed {
  readonly slugs: readonly string[];
  readonly total: number;
}

// The answers are described in https://receptapi.se/openapi.json. Each function throws when an answer looks different.

export function readList({ data, meta }: ReturnType<typeof Object>): Listed {
  return { slugs: list(data).map(({ slug }) => text(slug)), total: Number(meta.total) };
}

export function readRecipe({ data }: ReturnType<typeof Object>): TriedRecipe {
  const rows = list(data.ingredients).toSorted((a, b) => a.position - b.position);
  return {
    id: text(data.slug),
    title: text(data.title),
    url: text(data.source.url),
    minutes: Number(data.total_minutes),
    tags: list(data.tags).map(text),
    rows: rows.map((row) => text(row.raw_text)),
  };
}

function list(value: unknown): ReturnType<typeof Object>[] {
  if (!Array.isArray(value)) throw new TypeError("not a list");
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new TypeError("not text");
  return value;
}
