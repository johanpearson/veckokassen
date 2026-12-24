import type { Chain } from "./chains";
import type { Product, StoreTrial } from "./try-primat";

export interface ChainTrial extends StoreTrial {
  readonly chain: Chain;
}

export interface Match {
  readonly ware: string;
  /** The names of what the search gave. */
  readonly hits: readonly string[];
  /** undefined when no hit is certain. */
  readonly product: Product | undefined;
}

const wordsIn = (text: string): readonly string[] => text.toLowerCase().replaceAll(/[éè]/g, "e").match(/\p{L}+/gu) ?? [];

/** Certain when every word of ours stands by itself in the name, the store has it, and both the size and a price are known. */
function isCertain(ware: string, { name, amount, unit, isAvailable, prices }: Product): boolean {
  const words = wordsIn(name);
  const isKnown = [amount, unit, prices.effective].every((value) => value !== null);
  return isAvailable && isKnown && wordsIn(ware).every((word) => words.includes(word));
}

export const matchesIn = ({ found }: Pick<StoreTrial, "found">): Match[] =>
  found.map(({ ware, products }) => ({ ware, hits: products.map(({ name }) => name), product: products.find((product) => isCertain(ware, product)) }));
