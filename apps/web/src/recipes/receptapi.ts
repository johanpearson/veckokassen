import type { SavedRecipe } from "./saved-recipes";

/** Why there are no new recipes, or not as many as there could be. */
export type ReceptApiProblem = "noKey" | "refused" | "busy" | "usedUp" | "nothing" | "failed";

type Origin = Pick<SavedRecipe, "receptapiSlug">;
export const isFromReceptApi = ({ receptapiSlug }: Origin) => receptapiSlug !== null;

const newForMs = 7 * 24 * 60 * 60 * 1000;
/** From ReceptAPI in the last week. After that it is a recipe like the others. */
export const isNew = (recipe: Origin & Pick<SavedRecipe, "addedAt">, now: number) => isFromReceptApi(recipe) && now - Date.parse(recipe.addedAt) < newForMs;
