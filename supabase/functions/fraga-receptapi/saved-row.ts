import { nameOf, parseIngredient } from "@veckokassen/domain";

/** A row in the database, see supabase/migrations. */
export function savedRow(original: string) {
  const parsed = parseIngredient(original);
  if (!parsed.confident) return { original, status: "unsure" } as const;
  return { original, status: "clear", item: nameOf(parsed), amount: parsed.quantity?.amount ?? null, unit: parsed.quantity?.unit ?? null } as const;
}
