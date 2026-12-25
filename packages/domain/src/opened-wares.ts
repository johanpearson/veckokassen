import { freshWares } from "./fresh-wares.ts";
import { packsUsed } from "./packs-used.ts";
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
    return purchase ? [{ name: item.name, ...packsUsed(purchase) }] : [];
  });

/** Less than this is a rounding error, as in purchaseOf. */
const nothing = 1e-6;

const restOf = (packs: number) => Math.max(0, Math.ceil(packs - nothing) - packs);

/** The part of a package that is left of each ware when the dishes are made. */
function leftAfter(dishes: readonly FreshNeeds[]): ReadonlyMap<string, number> {
  const used = new Map<string, number>();
  for (const { name, packs } of dishes.flat()) used.set(name, (used.get(name) ?? 0) + packs);
  return new Map([...used].map(([name, packs]) => [name, restOf(packs)]));
}

/** Only decides between dishes that use as much. */
const restMatters = 1e-3;

/** What a dish uses of the packages that the others open, in kronor. A little less when it leaves some of the same ware. */
export function reuseAfter(dishes: readonly FreshNeeds[]): (needs: FreshNeeds) => number {
  const left = leftAfter(dishes);
  const reused = ({ name, packs, price }: Need) => {
    const open = left.get(name) ?? 0;
    const rest = packs > open ? restOf(packs - open) : open - packs;
    return open > nothing ? (Math.min(packs, open) - rest * restMatters) * price : 0;
  };
  return (needs) => needs.reduce((sum, need) => sum + reused(need), 0);
}

/** The fresh wares that the dish uses the rest of, when the others are made before it. */
export function usedUp(dish: DishToBuy, before: readonly DishToBuy[]): readonly string[] {
  const left = leftAfter(before.map(freshNeeds));
  return freshNeeds(dish).filter(({ name, packs }) => (left.get(name) ?? 0) > nothing && packs >= (left.get(name) ?? 0) - nothing).map(({ name }) => name);
}
