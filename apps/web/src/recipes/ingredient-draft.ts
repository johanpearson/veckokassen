import { amountIsUpToTheCook, parseIngredient, type Unit } from "@veckokassen/domain";

/** One row while it is being corrected. The texts are what the fields show. */
export interface IngredientDraft {
  readonly original: string;
  /** Shows the fields. */
  readonly isOpen: boolean;
  readonly isSkipped: boolean;
  /** Looks like a heading above other rows. */
  readonly isHeading?: boolean;
  /** The recipe itself says that the amount is up to the cook. */
  readonly mayLackAmount: boolean;
  /** The household writes the recipe itself, so it can be asked for amounts. */
  readonly isOwn?: boolean;
  readonly item: string;
  readonly amount: string;
  readonly unit: Unit | "";
}

/** A row in the database, see supabase/migrations. */
export type SavedRow =
  | { status: "clear"; original: string; item: string; amount: number | null; unit: Unit | null }
  | { status: "skipped"; original: string };

/** The first thing to fill in before the row can be saved. */
export function whatIsMissing(draft: IngredientDraft): "item" | "amount" | "badAmount" | "unit" | undefined {
  if (draft.isSkipped) return undefined;
  if (!draft.item.trim()) return "item";
  if (!draft.amount.trim()) return canLackAmount(draft) ? undefined : "amount";
  if (!numberIn(draft.amount)) return "badAmount";
  return draft.unit ? undefined : "unit";
}

/** Call it when nothing is missing. */
export function savedRow({ original, isSkipped, item, amount, unit }: IngredientDraft): SavedRow {
  if (isSkipped) return { original, status: "skipped" };
  const value = numberIn(amount);
  return { original, status: "clear", item: item.trim(), amount: value, unit: (value && unit) || null };
}

/** On a site, salt and oil never need an amount. */
function canLackAmount({ original, mayLackAmount, isOwn, item }: IngredientDraft): boolean {
  if (isOwn) return amountIsUpToTheCook({ original, item });
  const parsed = parseIngredient(item);
  const mayHaveHadOne = /\p{N}/u.test(original);
  return mayLackAmount || (!mayHaveHadOne && parsed.confident && !parsed.quantity);
}

/** null for "1.000", which could be a thousand. */
export const numberIn = (written: string) => (/^\d{1,5}(?:,\d{1,3}|\.\d{1,2})?$/.test(written.trim()) ? Number(written.replace(",", ".")) : 0) || null;
