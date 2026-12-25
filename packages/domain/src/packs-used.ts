import type { Purchase } from "./purchase.ts";

/** The price of one package, and how many the recipes use, which is seldom a whole number. */
export function packsUsed({ packs, kronor, used }: Purchase): { readonly price: number; readonly packs: number } {
  const price = kronor / packs;
  return { price, packs: used / price };
}
