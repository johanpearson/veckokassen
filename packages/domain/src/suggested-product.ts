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
  /** The chain's own shelf, such as "Mejeri > Smör". Missing in what was saved before we fetched prices. */
  readonly category?: string | null;
  /** The shop has it, with a price. */
  readonly isForSale: boolean;
}

const wordsIn = (text: string): readonly string[] => text.toLowerCase().replaceAll(/[éè]/g, "e").match(/\p{L}+/gu) ?? [];

/** Without a price and a size it says nothing about what our list costs. */
export const canBePriced = ({ amount, unit, isForSale }: StoreProduct) => isForSale && amount !== null && unit !== null;

/** Certain when every word of ours stands by itself in the shop's name. */
function isCertain(ware: string, product: StoreProduct): boolean {
  const words = wordsIn(product.name);
  return canBePriced(product) && wordsIn(ware).every((word) => words.includes(word));
}

/** The best match first in products. undefined when none is certain, since a wrong product gives a wrong price. */
export const suggestedProduct = (ware: string, products: readonly StoreProduct[]) => products.find((product) => isCertain(ware, product));

export interface WareOnShelf {
  readonly ware: string;
  /** Where the chain has the product that the household has approved for the ware. */
  readonly category: string;
}

/** The wares that a product nobody has reviewed is certain for. The name is not enough, since there are biscuits called "Kakor Smör". */
export const waresOf = (product: StoreProduct, approved: readonly WareOnShelf[]): string[] =>
  approved.filter(({ ware, category }) => category === product.category && isCertain(ware, product)).map(({ ware }) => ware);
