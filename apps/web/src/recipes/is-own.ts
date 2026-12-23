import type { SavedRecipe } from "./saved-recipes";

/** Written by the household. */
export const isOwn = ({ url, householdId }: Pick<SavedRecipe, "url" | "householdId">) => url === null && householdId !== null;
