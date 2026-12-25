import type { PlannableRecipe, SuggestionRequest } from "./candidates.ts";
import { lunchboxesIn } from "./lunchboxes.ts";
import { packsUsed } from "./packs-used.ts";
import { purchaseOf } from "./purchase.ts";
import { freshWares } from "./fresh-wares.ts";
import { itemsIn } from "./recipe-cost.ts";

/** What a recipe needs of one ware. */
interface Need {
  /** The place of the ware in the list of all wares. Much faster than its name, and the planner compares very many weeks. */
  readonly ware: number;
  /** Not whole packages, since another recipe can use the rest. */
  readonly packs: number;
  /** The same for a fresh ware with a certain amount, or else 0. */
  readonly freshPacks: number;
}

interface Ware {
  readonly name: string;
  /** For one package. */
  readonly price: number;
}

function wareNumbers() {
  const numbers = new Map<string, number>();
  const prices: number[] = [];
  const numberOf = ({ name, price }: Ware) => {
    const number = numbers.get(name) ?? numbers.size;
    numbers.set(name, number);
    prices[number] = price;
    return number;
  };
  return { prices, numberOf };
}

/** Not one more for a rounding error, as in purchaseOf. */
const wholePacks = (packs: number) => Math.ceil(packs - 1e-6);

export interface WeekKronor {
  /** For whole packages, without the wares that have no price. A package that two recipes share is counted once. */
  readonly kronor: number;
  /** What the rest of the fresh wares in the opened packages is worth. */
  readonly freshLeft: number;
  /** No recipe in the week is good as a lunch box, so the lunch boxes are not in the sum. */
  readonly lacksLunchboxDish: boolean;
}

/** Counts what weeks of these recipes cost. Reads the rows only once. */
export function weekKronor(recipes: readonly PlannableRecipe[], { portions, lunchboxes }: Pick<SuggestionRequest, "portions" | "lunchboxes">): (week: readonly PlannableRecipe[]) => WeekKronor {
  const { prices, numberOf } = wareNumbers();
  const needsOf = (recipe: PlannableRecipe, count: number): readonly Need[] =>
    itemsIn(recipe, count).flatMap((item) => {
      const purchase = purchaseOf(item);
      if (!purchase) return [];
      const { price, packs: used } = packsUsed(purchase);
      return [{ ware: numberOf({ name: item.name, price }), packs: used, freshPacks: freshWares.has(item.name) && !item.hasUnmeasured ? used : 0 }];
    });
  const dishes = new Map(recipes.map((recipe) => [recipe, { id: recipe.id, isSuitable: recipe.tags.includes("matlåda"), needs: needsOf(recipe, portions), withLunchboxes: needsOf(recipe, portions + lunchboxes) }]));

  const packs = new Float64Array(prices.length);
  const fresh = new Float64Array(prices.length);

  return (week) => {
    // A suggested week is saved by id, and then the first suitable dish gets the lunch boxes.
    const chosen = week.flatMap((recipe) => dishes.get(recipe) ?? []).sort((a, b) => (a.id < b.id ? -1 : 1));
    const { inDish, withoutDish } = lunchboxesIn(lunchboxes, chosen);
    packs.fill(0);
    fresh.fill(0);
    let kronor = 0;
    for (const { id, needs, withLunchboxes } of chosen) {
      for (const { ware, packs: more, freshPacks } of inDish.has(id) ? withLunchboxes : needs) {
        const before = packs[ware] ?? 0;
        packs[ware] = before + more;
        fresh[ware] = (fresh[ware] ?? 0) + freshPacks;
        kronor += (wholePacks(before + more) - wholePacks(before)) * (prices[ware] ?? 0);
      }
    }
    const freshLeft = fresh.reduce((sum, used, ware) => sum + Math.max(0, wholePacks(used) - used) * (prices[ware] ?? 0), 0);
    return { kronor, freshLeft, lacksLunchboxDish: withoutDish > 0 };
  };
}
