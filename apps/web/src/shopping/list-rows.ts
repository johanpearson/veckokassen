import { inShopOrder, ownItem, type OwnWare, ownWare, type Quantity, type ShoppingItem, withOwn } from "@veckokassen/domain";
import type { byPlace, ItemToBuy } from "./by-place";
import type { OwnItem } from "./own-item";

/** When a ware is in several places, it is shown in the first of them. What is left to buy says more than what is bought already. */
const places = ["list", "basket", "home"] as const;
export type Place = (typeof places)[number];

/** A ware as the list shows it, from the recipes, from what the household has written, or from both. A press changes only what is in the row. */
export interface ListRow extends ItemToBuy {
  /** What the week's recipes need. undefined when none of it is in this row. */
  readonly recipe: ShoppingItem | undefined;
  readonly own: readonly OwnItem[];
  /** What the household has written that cannot be added to the recipes for certain. */
  readonly apart: readonly Quantity[];
  /** Nobody has said how much. */
  readonly isWithoutAmount: boolean;
}

interface Part {
  readonly name: string;
  readonly place: Place;
  readonly recipe?: ShoppingItem;
  readonly own?: { readonly item: OwnItem; readonly ware: OwnWare };
}

function partsOf({ toBuy, atHome }: ReturnType<typeof byPlace>, items: readonly OwnItem[]): readonly Part[] {
  return [
    ...toBuy.map(({ item, isChecked }): Part => ({ name: item.name, place: isChecked ? "basket" : "list", recipe: item })),
    ...atHome.map((item): Part => ({ name: item.name, place: "home", recipe: item })),
    ...items.map((item): Part => {
      const ware = ownWare(item.text);
      return { name: ware.product.name, place: item.place ?? "list", own: { item, ware } };
    }),
  ];
}

function rowOf(parts: readonly Part[], place: Place): ListRow | undefined {
  const recipe = parts.find((part) => part.recipe)?.recipe;
  const own = parts.flatMap((part) => part.own ?? []);
  const wares = own.map(({ ware }) => ware);
  const shared = { isChecked: place === "basket", recipe, own: own.map(({ item }) => item) };
  if (recipe) return { ...shared, ...withOwn(recipe, wares), isWithoutAmount: false };
  const [first] = wares;
  return first && { ...shared, item: ownItem(first.product, wares), apart: [], isWithoutAmount: wares.every(({ quantity }) => !quantity) };
}

/** One row for each ware, in the order of the shop. */
export function listRows(fromRecipes: ReturnType<typeof byPlace>, items: readonly OwnItem[]) {
  const parts = partsOf(fromRecipes, items);
  const rowsIn = (place: Place) => {
    const isIn = (name: string) => places.find((each) => parts.some((part) => part.name === name && part.place === each)) === place;
    const names = [...new Set(parts.map(({ name }) => name))].filter(isIn);
    return names.flatMap((name) => rowOf(parts.filter((part) => part.name === name && part.place === place), place) ?? []);
  };
  const inOrder = (rows: readonly ListRow[]) => rows.toSorted((a, b) => inShopOrder(a.item, b.item));
  return { toBuy: inOrder([...rowsIn("list"), ...rowsIn("basket")]), atHome: inOrder(rowsIn("home")) };
}
