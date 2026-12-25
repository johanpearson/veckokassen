/** What a shop calls something that it sells. */
export interface StoreProduct {
  /** The chain's own, so another chain can have the same for something else. */
  readonly id: string;
  /** The barcode, the same in every shop. null for what the shop has none for, such as loose fruit. */
  readonly gtin: string | null;
  readonly name: string;
  readonly brand: string | null;
  readonly amount: number | null;
  readonly unit: string | null;
  /** The shop has it, with a price. */
  readonly isForSale: boolean;
}

const wordsIn = (text: string): readonly string[] => text.toLowerCase().replaceAll(/[éè]/g, "e").match(/\p{L}+/gu) ?? [];

/** Certain when every word of ours stands by itself in the shop's name, and both the size and a price are known. */
function isCertain(ware: string, { name, amount, unit, isForSale }: StoreProduct): boolean {
  const words = wordsIn(name);
  return isForSale && amount !== null && unit !== null && wordsIn(ware).every((word) => words.includes(word));
}

/** The best match first in products. undefined when none is certain, since a wrong product gives a wrong price. */
export const suggestedProduct = (ware: string, products: readonly StoreProduct[]) => products.find((product) => isCertain(ware, product));
