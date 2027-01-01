import type { Quantity } from "./added-quantities.ts";
import type { Unit } from "./ingredient-words.ts";
import type { ShoppingItem } from "./shopping-list.ts";

const inWholeOnes = new Set<Unit>(["st", "burk", "förpackning", "kruka", "knippe", "klyfta", "skiva", "kvist", "stjälk", "bit"]);

/** What the list shows, and what the price is for. Nobody can buy 3.38 stock cubes. What the household wrote stays as written. */
export const wholeQuantities = ({ quantities, isOwn }: Pick<ShoppingItem, "quantities" | "isOwn">): readonly Quantity[] =>
  isOwn ? quantities : quantities.map(({ amount, unit }) => ({ amount: inWholeOnes.has(unit) ? Math.ceil(amount) : amount, unit }));
