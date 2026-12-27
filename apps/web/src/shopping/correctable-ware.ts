import { purchaseIn, purchaseOf, type Quantity, type ShoppingItem, type StorePurchase } from "@veckokassen/domain";
import type { ListStore } from "./list-stores";

export interface CorrectableWare {
  readonly name: string;
  readonly pack: Quantity;
  /** Our own, for one package. */
  readonly estimate: number;
  /** What the household has paid before, for one package. */
  readonly paid: number | undefined;
}

const own: ReadonlySet<StorePurchase["kind"] | undefined> = new Set(["estimated", "corrected"]);

/** undefined when the store has a price, or when nobody knows what a package is. A wrong price from the store is most often the wrong product, and that is put right under Koppla varorna. */
export function correctableWare(item: ShoppingItem, store: ListStore): CorrectableWare | undefined {
  const estimate = own.has(purchaseIn(item, store)?.kind) && purchaseOf(item);
  return estimate ? { name: item.name, pack: estimate.pack, estimate: estimate.kronor / estimate.packs, paid: store.correctedPrices?.[item.name] } : undefined;
}
