import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import type { Purchase } from "./purchase.ts";
import type { Price } from "./read-prices.ts";
import { roughPrice } from "./rough-prices.ts";
import type { ShoppingItem } from "./shopping-list.ts";
import { usualGrams } from "./usual-weights.ts";
import { wholeQuantities } from "./whole-quantities.ts";

/** Near enough to plan and sum with, at the price of the same kind of ware. The household cannot correct it, since the package is not the ware's own. undefined when a recipe gives no amount, or when the kind is not known. An own ware without an amount is one package. */
export function roughPurchaseOf(item: ShoppingItem): (Purchase & { readonly kind: "estimated" }) | undefined {
  const price = item.quantities.length > 0 ? roughPrice(item.name) : undefined;
  if (!price) return undefined;
  const packsOf = (quantities: readonly Quantity[]) => (item.isAnyPack ? 1 : quantities.map((quantity) => packsFor(inBaseUnit(quantity), price, item.isOwn)).reduce((sum, packs) => sum + packs, 0));
  const packs = Math.ceil(Number(packsOf(wholeQuantities(item)).toFixed(6)));
  return packs > 0 ? { packs, pack: price.pack, kronor: packs * price.kronor, used: packsOf(item.quantities) * price.kronor, kind: "estimated", isRough: true } : undefined;
}

/** "2 kaffe" is two packages, but "24 blöjor" are pieces in one. Nobody counts the pieces of a drink or what is in a can. */
const mostPacks = 3;
const isPacks = ({ amount, unit }: Quantity, packsPer: Price["packsPer"]) => unit === "st" && (amount <= mostPacks || packsPer.has("ml") || packsPer.has("burk"));

/** A can, a pot or the like is one package. So is a weight of something that is only sold by the piece. */
function packsFor(quantity: Quantity, { packsPer }: Price, isOwn?: boolean): number {
  const exact = packsPer.get(quantity.unit);
  if (exact) return quantity.amount * exact;
  if (isOwn && isPacks(quantity, packsPer)) return quantity.amount;
  const grams = usualGrams(quantity);
  if (grams === undefined) return quantity.amount;
  // About the same for something liquid.
  const perGram = packsPer.get("g") ?? packsPer.get("ml");
  return perGram ? grams * perGram : 1;
}
