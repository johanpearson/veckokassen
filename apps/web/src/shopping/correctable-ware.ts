import { purchaseIn, purchaseOf, type Quantity, type ShoppingItem, type StorePurchase } from "@veckokassen/domain";
import type { PriceSource } from "./list-stores";

export interface CorrectableWare {
  readonly name: string;
  readonly pack: Quantity;
  /** Our own, for one package. */
  readonly estimate: number;
  /** What the household has paid before, for one package. */
  readonly paid: number | undefined;
  /** It was corrected without a store. */
  readonly holdsInAllStores: boolean;
}

const own: ReadonlySet<StorePurchase["kind"] | undefined> = new Set(["estimated", "corrected"]);

/** undefined when the store has a price, or when nobody knows what a package is. A wrong price from the store is most often the wrong product, and that is put right in ChooseProductSheet. */
export function correctableWare(item: ShoppingItem, source: PriceSource): CorrectableWare | undefined {
  const estimate = own.has(purchaseIn(item, source)?.kind) && purchaseOf(item);
  if (!estimate) return undefined;
  const inStore = source.correctedPrices?.[item.name];
  const paid = inStore ?? source.householdPrices?.[item.name];
  return { name: item.name, pack: estimate.pack, estimate: estimate.kronor / estimate.packs, paid, holdsInAllStores: paid !== undefined && inStore === undefined };
}
