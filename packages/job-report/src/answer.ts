const fieldsOf = (answer: unknown): ReadonlyMap<string, unknown> => new Map(Object.entries(answer ?? {}));

/** undefined when one of them is missing. */
export function countsIn<Name extends string>(answer: unknown, ...names: readonly Name[]): Readonly<Record<Name, number>> | undefined {
  const fields = fieldsOf(answer);
  const counts = names.map((name) => [name, fields.get(name)] as const);
  return counts.every(([, count]) => Number.isInteger(count)) ? (Object.fromEntries(counts) as Record<Name, number>) : undefined;
}

/** Why the function could not do everything. undefined when it did. */
export const problemIn = (answer: unknown) => fieldsOf(answer).get("problem");
