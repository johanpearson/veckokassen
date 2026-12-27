import { canAddOwn, inShopOrder, ownItem, type OwnWare, ownWare, type ShoppingItem, withOwn } from "@veckokassen/domain";
import type { byPlace, ItemToBuy } from "./by-place";
import type { OwnItem } from "./own-item";

/** When the household has written the same ware several times, it is shown in the first of these. What is left to buy says more than what is bought already. */
const places = ["list", "basket", "home"] as const;
export type Place = (typeof places)[number];

/** A ware as the list shows it, from the recipes, from what the household has written, or from both. A press changes only what is in the row. */
export interface ListRow extends ItemToBuy {
  /** The same ware can have two rows, one for the recipes and one that is the household's own. */
  readonly key: string;
  /** What the week's recipes need. undefined when none of it is in this row. */
  readonly recipe: ShoppingItem | undefined;
  readonly own: readonly OwnItem[];
}

interface Own {
  readonly item: OwnItem;
  readonly ware: OwnWare;
  readonly place: Place;
}
interface Placed {
  readonly place: Place;
  readonly row: ListRow;
}

const itemsOf = (own: readonly Own[]) => own.map(({ item }) => item);
const waresOf = (own: readonly Own[]) => own.map(({ ware }) => ware);

/** Also what the household has written, when the amount can be added. */
function recipeRow(recipe: ShoppingItem, place: Place, own: readonly Own[]): Placed {
  const added = own.filter((each) => each.place === place && each.ware.product.name === recipe.name && canAddOwn(recipe, each.ware));
  return { place, row: { key: recipe.name, item: withOwn(recipe, waresOf(added)), isChecked: place === "basket", recipe, own: itemsOf(added) } };
}

const ownRow = (product: OwnWare["product"], { place, own }: { readonly place: Place; readonly own: readonly Own[] }): ListRow => ({
  key: `own ${product.name}`,
  item: ownItem(product, waresOf(own)),
  isChecked: place === "basket",
  recipe: undefined,
  own: itemsOf(own),
});

/** For something that the household has just written. */
export function newRow(item: OwnItem): ListRow {
  const ware = ownWare(item.text);
  return ownRow(ware.product, { place: "list", own: [{ item, ware, place: "list" }] });
}

/** One row for each ware. */
function ownRows(own: readonly Own[]): readonly Placed[] {
  const products = new Map(own.map(({ ware: { product } }) => [product.name, product]));
  return [...products.values()].flatMap((product) => {
    const same = own.filter(({ ware }) => ware.product.name === product.name);
    const place = places.find((each) => same.some((one) => one.place === each)) ?? "list";
    const shown = same.filter((one) => one.place === place);
    return { place, row: ownRow(product, { place, own: shown }) };
  });
}

/** In the order of the shop. */
export function listRows({ toBuy, atHome }: ReturnType<typeof byPlace>, items: readonly OwnItem[]) {
  const own = items.map((item): Own => ({ item, ware: ownWare(item.text), place: item.place ?? "list" }));
  const fromRecipes = [...toBuy.map(({ item, isChecked }) => recipeRow(item, isChecked ? "basket" : "list", own)), ...atHome.map((item) => recipeRow(item, "home", own))];
  const added = new Set(fromRecipes.flatMap(({ row }) => row.own));
  const all = [...fromRecipes, ...ownRows(own.filter(({ item }) => !added.has(item)))].toSorted((a, b) => inShopOrder(a.row.item, b.row.item));
  const rowsIn = (isAtHome: boolean) => all.filter(({ place }) => (place === "home") === isAtHome).map(({ row }) => row);
  return { toBuy: rowsIn(false), atHome: rowsIn(true) };
}
