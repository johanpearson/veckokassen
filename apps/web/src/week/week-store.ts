import type { AnyRecipe, SavedRecipe } from "../recipes/saved-recipes";
import { byPlace } from "../shopping/by-place";
import type { ListStore } from "../shopping/list-stores";
import { listPrices } from "../shopping/store-choice";
import { itemsFor } from "./week-items";
import { dishesIn } from "./week-lunchboxes";
import type { LoadedWeek } from "./week-recipes";

export type PricedWeek = Pick<LoadedWeek, "recipeIds" | "dishes" | "plan" | "atHome" | "stores" | "withoutStore">;

/** What the shopping list says for the week: its store, what is on it, and what it costs there. */
export function weekList({ recipeIds, dishes, plan, atHome, stores, withoutStore }: PricedWeek, recipes: readonly SavedRecipe[]) {
  const { items } = itemsFor({ recipes, dishes: dishesIn({ recipeIds, dishes }, recipes), plan });
  const wholeWeek = byPlace({ items, earlier: [] }, { checked: {}, atHome }).toBuy.map(({ item }) => item);
  const { choice, cost, prices } = listPrices(wholeWeek, { stores, withoutStore });
  return { store: choice?.store, cost, wholeWeek, prices };
}

interface Shown {
  /** Also those that the household leaves out, since one can be in the week already. */
  readonly recipes: readonly SavedRecipe[];
  /** What an empty week is shown with. */
  readonly suggestion?: { readonly storeId: string | undefined } | undefined;
}

/** The store whose prices the recipes are shown with. undefined when no store has a price, and then they are those in withoutStore and our own estimates. */
export function storeIn(week: PricedWeek, { recipes, suggestion }: Shown): ListStore | undefined {
  const chosen = week.stores.find(({ isForWeek }) => isForWeek);
  if (chosen) return chosen;
  return week.recipeIds.length > 0 ? weekList(week, recipes).store : week.stores.find(({ storeId }) => storeId === suggestion?.storeId);
}

interface EmptyWeek {
  readonly week: PricedWeek;
  readonly recipes: readonly AnyRecipe[];
  /** The ids for the week when it is planned at the prices of one store. */
  readonly planIn: (store: ListStore) => readonly string[];
}

/** Where to shop for a week that has no recipes yet: where the list is cheapest when the week is planned for that store. */
export function storeForEmpty({ week, recipes, planIn }: EmptyWeek): ListStore | undefined {
  const lists = week.stores.filter(({ prices, correctedPrices = {} }) => prices.length > 0 || Object.keys(correctedPrices).length > 0).map((store) => weekList({ ...week, recipeIds: planIn(store) }, recipes));
  return lists.toSorted((a, b) => a.cost.toBuy - b.cost.toBuy)[0]?.store;
}
