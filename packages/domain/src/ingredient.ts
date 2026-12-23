import { readAmount } from "./ingredient-amount";
import { type Items, readItems } from "./ingredient-items";
import { type Essentials, essentials } from "./ingredient-text";
import { isNoteWord } from "./ingredient-preparation";
import { pantry, sizes, type Unit, unitFor } from "./ingredient-words";

interface Quantity {
  readonly amount: number;
  readonly unit: Unit;
}

interface Understood extends Items {
  /** Comments that were not understood, as in "gärna jordnötter". Look for allergies here too. */
  readonly notes: readonly string[];
  /** null when the recipe leaves it to the cook, as in "salt efter smak". */
  readonly quantity: Quantity | null;
}

export type ParsedIngredient =
  | ({ readonly confident: true; readonly original: string } & Understood)
  /** Not understood. It may contain anything, also something a person is allergic to. */
  | { readonly confident: false; readonly original: string };

/** Reads one ingredient row in Swedish. Any part that is not understood makes the whole row unsure. */
export function parseIngredient(original: string): ParsedIngredient {
  const essential = essentials(original);
  const understood = essential && understand(essential);
  return understood ? { confident: true, original, ...understood } : { confident: false, original };
}

function understand({ row, toTaste, notes }: Essentials): Understood | undefined {
  const amount = readAmount(row);
  if (amount.kind === "unclear") return undefined;
  const read = amount.kind === "found" ? withAmount(amount) : withoutAmount({ row, toTaste });
  return read && { ...read, notes };
}

function withoutAmount({ row, toTaste }: Omit<Essentials, "notes">): Omit<Understood, "notes"> | undefined {
  const found = readItems(row, { packed: false });
  const amountIsOptional = toTaste || found?.items.every((item) => pantry.has(item));
  return found && amountIsOptional ? { ...found, quantity: null } : undefined;
}

function withAmount({ value, rest }: { readonly value: number; readonly rest: string }): Omit<Understood, "notes"> | undefined {
  const { unit, name } = measured(rest);
  const found = readItems(name, { packed: unit === "burk" || unit === "förpackning" });
  // One amount for two things does not say how much of each.
  const oneAmount = found?.pick === "one" || found?.items.length === 1;
  return found && oneAmount ? { ...found, quantity: { amount: value, unit } } : undefined;
}

/** The unit after the amount. Without one, the row counts pieces: "2 stora ägg". */
function measured(rest: string): { readonly unit: Unit; readonly name: string } {
  const words = withoutSize(rest.split(" "));
  const unit = unitFor(words[0]?.replace(/\.$/u, ""));
  if (unit) return { unit, name: (unit === "st" ? withoutSize(words.slice(1)) : words.slice(1)).join(" ") };
  if (!/^vitlöksklyft(?:a|or)$/u.test(words.at(-1) ?? "")) return { unit: "st", name: words.join(" ") };
  return { unit: "klyfta", name: [...words.slice(0, -1).filter((word) => !isNoteWord(word)), "vitlök"].join(" ") };
}

const withoutSize = (words: readonly string[]) => words.slice(words.findIndex((word) => !sizes.has(word)));
