import type { AnyRecipe } from "./saved-recipes";

/** From the starter pack, which all households share, and without a heart from this one. Only suggested when the others are too few. */
export const isReserve = ({ householdId, hearts }: Pick<AnyRecipe, "householdId" | "hearts">) => householdId === null && hearts.length === 0;
