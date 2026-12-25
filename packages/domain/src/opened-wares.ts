import { freshWares } from "./fresh-wares.ts";
import { purchaseOf } from "./purchase.ts";
import { itemsIn, type RecipeToBuy } from "./recipe-cost.ts";

export interface DishToBuy {
  readonly recipe: RecipeToBuy;
  readonly portions: number;
}

/** What a dish needs of a fresh ware. */
interface Need {
  readonly name: string;
  /** Not whole packages. */
  readonly packs: number;
  /** In kronor, for one package. */
  readonly price: number;
}
export type FreshNeeds = readonly Need[];

/** Without those where the amount is not certain. */
export const freshNeeds = ({ recipe, portions }: DishToBuy): FreshNeeds =>
  itemsIn(recipe, portions).flatMap((item) => {
    const purchase = freshWares.has(item.name) && !item.hasUnmeasured ? purchaseOf(item) : undefined;
    if (!purchase) return [];
    const price = purchase.kronor / purchase.packs;
    return [{ name: item.name, packs: purchase.used / price, price }];
  });

/** Less than this is a rounding error, as in purchaseOf. */
const nothing = 1e-6;

/** The part of a package that is left of each ware when the dishes are made. */
function leftAfter(dishes: readonly FreshNeeds[]): ReadonlyMap<string, number> {
  const used = new Map<string, number>();
  for (const { name, packs } of dishes.flat()) used.set(name, (used.get(name) ?? 0) + packs);
  return new Map([...used].map(([name, packs]) => [name, Math.max(0, Math.ceil(packs - nothing) - packs)]));
}

/** What a dish uses of the packages that the others open, in kronor. */
export function reuseAfter(dishes: readonly FreshNeeds[]): (needs: FreshNeeds) => number {
  const left = leftAfter(dishes);
  return (needs) => needs.reduce((sum, { name, packs, price }) => sum + Math.min(packs, left.get(name) ?? 0) * price, 0);
}

/** The fresh wares that the dish uses the rest of, when the others are made before it. */
export function usedUp(dish: DishToBuy, before: readonly DishToBuy[]): readonly string[] {
  const left = leftAfter(before.map(freshNeeds));
  return freshNeeds(dish).filter(({ name, packs }) => (left.get(name) ?? 0) > nothing && packs >= (left.get(name) ?? 0) - nothing).map(({ name }) => name);
}
