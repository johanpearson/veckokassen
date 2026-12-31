import type { Quantity } from "./added-quantities.ts";
import { unitFor } from "./ingredient-words.ts";

/** Something that the household has at home and wants to use up. */
export interface WareToUseUp {
  readonly name: string;
  /** undefined when the household has not said how much, or when the app cannot read it. */
  readonly quantity?: Quantity | undefined;
}

/** Reads what writtenToUseUp has written. */
export function wareToUseUp(text: string): WareToUseUp {
  const [, amount, word, name] = /^(\d+(?:\.\d+)?) (\S+) (.+)$/u.exec(text) ?? [];
  const unit = unitFor(word);
  return name && unit ? { name, quantity: { amount: Number(amount), unit } } : { name: text };
}

/** For the planner, from what is saved. */
export function toUseUp(written: readonly string[]): { readonly useUp: readonly string[]; readonly stock: readonly WareToUseUp[] } {
  const stock = written.map(wareToUseUp);
  return { useUp: stock.map(({ name }) => name), stock };
}
