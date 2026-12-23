import type { Items } from "./ingredient-items.ts";

/** One text for the items: "smör eller margarin". */
export const nameOf = ({ items, pick }: Items) => items.join(pick === "one" ? " eller " : " och ");
