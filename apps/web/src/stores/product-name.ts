import type { StoreProduct } from "@veckokassen/domain";

/** With a space around each word, so that "Sol" is not in "Solrosfrön". */
const wordsOf = (text: string) => ` ${text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/** What to look for on the shelf. Stores often have the brand in the name already. */
export function productName({ name, brand }: Pick<StoreProduct, "name" | "brand">): string {
  const isInName = wordsOf(name).includes(wordsOf(brand ?? ""));
  return brand && !isInName ? `${name}, ${brand}` : name;
}
