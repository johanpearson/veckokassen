import { readAmount } from "./ingredient-amount.ts";
import { type Items, readItems } from "./ingredient-items.ts";
import { isNoteWord } from "./ingredient-preparation.ts";
import { type Essentials, essentials } from "./ingredient-text.ts";
import { isFineWithoutAmount } from "./ingredient-without-amount.ts";
import { sizes, type Unit, unitFor } from "./ingredient-words.ts";

interface Quantity {
  readonly amount: number;
  readonly unit: Unit;
}

export interface Understood extends Items {
  /** Comments that were not understood, as in "gärna jordnötter". Look for allergies here too. */
  readonly notes: readonly string[];
  /** null when the recipe leaves it to the cook, as in "salt efter smak". */
  readonly quantity: Quantity | null;
}

/** undefined when any part of the row is not understood. */
export function readRow(original: string): Understood | undefined {
  const essential = essentials(original);
  const understood = essential && understand(essential);
  // "smör, 100 g" and "dill (en kruka)" have an amount, just not where we look for it.
  const isInNotes = understood?.notes.some((note) => note.split(" ").some(unitFor));
  const hasLostAmount = !understood?.quantity && (isInNotes || /\d/.test(original));
  return hasLostAmount ? undefined : understood;
}

function understand({ notes, ...essential }: Essentials): Understood | undefined {
  const amount = readAmount(essential.row);
  if (amount.kind === "unclear") return undefined;
  const read = amount.kind === "found" ? withAmount(amount) : withoutAmount(essential);
  return read && { ...read, notes };
}

function withoutAmount({ row, toTaste, startsAsHeading }: Omit<Essentials, "notes">): Omit<Understood, "notes"> | undefined {
  const found = readItems(row, null);
  if (!found) return undefined;
  return toTaste || isFineWithoutAmount({ items: found.items, startsAsHeading }) ? { ...found, quantity: null } : undefined;
}

function withAmount({ value, rest }: { readonly value: number; readonly rest: string }): Omit<Understood, "notes"> | undefined {
  const { unit, name } = measured(rest);
  const found = readItems(name, unit);
  // One amount for two things does not say how much of each.
  const oneAmount = found?.pick === "one" || found?.items.length === 1;
  return found && oneAmount ? { ...found, quantity: { amount: value, unit } } : undefined;
}

/** The unit after the amount. Without one, the row counts pieces: "2 stora ägg". */
function measured(rest: string): { readonly unit: Unit; readonly name: string } {
  const words = withoutSize(rest.split(" "));
  const unit = unitFor(words[0]?.replace(/\.$/u, ""));
  const named = unit ? words.slice(1) : words;
  if (unit && unit !== "st") return { unit, name: named.join(" ") };
  const pieces = withoutSize(named);
  const isCloves = /^vitlöksklyft(?:a|or)$/u.test(pieces.filter((word) => !isNoteWord(word)).join(" "));
  return isCloves ? { unit: "klyfta", name: "vitlök" } : { unit: "st", name: pieces.join(" ") };
}

const withoutSize = (words: readonly string[]) => words.slice(words.findIndex((word) => !sizes.has(word)));
