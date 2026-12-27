import type { Quantity } from "./added-quantities.ts";
import { readAmount } from "./ingredient-amount.ts";
import { unitFor } from "./ingredient-words.ts";
import type { Product } from "./products.ts";
import { productOf } from "./shopping-list.ts";

/** What someone has written on the list. */
export interface OwnWare {
  readonly product: Product;
  readonly quantity: Quantity | undefined;
}

/** Reads "2 kaffe" and "mjölk 2 l". Keeps every word of the name, unlike for a recipe, since "2 små mjölk" is what the household wants. Without a certain amount the whole text is the name. */
export function ownWare(text: string): OwnWare {
  const written = text.trim().toLowerCase().replace(/\s+/gu, " ");
  const [, before, after, lastWord] = /^(\D+) (\d\S* (\p{L}+))$/u.exec(written) ?? [];
  const asWritten = { product: productOf(written, null), quantity: undefined };
  const amount = readAmount(unitFor(lastWord) ? `${after} ${before}` : written);
  if (amount.kind !== "found") return asWritten;
  const [first, ...others] = amount.rest.split(" ");
  const unit = unitFor(first);
  const name = unit ? others.join(" ") : amount.rest;
  // "7up" is a name, but "500g" is an amount.
  const isApart = unit !== undefined || written.endsWith(` ${name}`);
  if (!isApart || !/^\p{L}/u.test(name)) return asWritten;
  return { product: productOf(name, unit ?? null), quantity: { amount: amount.value, unit: unit ?? "st" } };
}
