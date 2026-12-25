import { isFromReceptApi } from "./receptapi";
import { ReceptApiLink } from "./ReceptApiLink";
import type { SavedRecipe } from "./saved-recipes";

/** Where recipes are shown. Nothing when none of them is from ReceptAPI. */
export const ReceptApiLinkFor = ({ recipes }: { recipes: readonly SavedRecipe[] }) =>
  recipes.some(isFromReceptApi) && <ReceptApiLink />;
