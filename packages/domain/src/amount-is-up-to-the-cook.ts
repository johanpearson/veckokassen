import { nameOf } from "./name-of.ts";
import { parseIngredient } from "./ingredient.ts";
import { essentials } from "./ingredient-text.ts";

interface WrittenItem {
  /** The row as it was written. */
  readonly original: string;
  readonly item: string;
}

/** For recipes the household writes: salt never needs an amount, and other things only lack it when the row says so, as in "smör till stekning". */
export function amountIsUpToTheCook({ original, item }: WrittenItem): boolean {
  if (item.trim().split(/ (?:och|eller) /u).every((part) => /(?:salt|peppar|^vatten)$/iu.test(part))) return true;
  const parsed = parseIngredient(original);
  return Boolean(essentials(original)?.toTaste) && parsed.confident && nameOf(parsed) === item.trim();
}
