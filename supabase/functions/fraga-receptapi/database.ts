import type { OnlineRecipe } from "@veckokassen/recipe-sources";
import { callDatabase } from "../_shared/call-database.ts";
import { type Release, releaseFor } from "../_shared/release.ts";
import type { savedRow } from "./saved-row.ts";

/** What save_receptapi_recipe takes. */
export interface RecipeToSave extends Pick<OnlineRecipe, "slug" | "title" | "minutes" | "servings" | "allergens"> {
  readonly source_url: string;
  readonly ingredients: readonly ReturnType<typeof savedRow>[];
}

export interface Database {
  /** Only "free" allows a visit to ReceptAPI. */
  claim(calls: number): Promise<"free" | "off" | "refused" | "busy" | "usedUp">;
  readonly release: Release;
  /** The recipes that the household has from ReceptAPI already. */
  knownSlugs(): Promise<readonly string[]>;
  /** false when the household has the recipe already, for example from a link. */
  save(recipe: RecipeToSave): Promise<boolean>;
}

export function databaseFor(request: Request, supabaseUrl: string | undefined): Database {
  const call = (path: string, body?: object) => callDatabase({ request, supabaseUrl }, path, body);
  return {
    claim: (calls) => call("rpc/claim_receptapi", { calls }),
    release: releaseFor({ request, supabaseUrl }),
    knownSlugs: async () => {
      const recipes: readonly { slug: string }[] = await call("recipes?select=slug:receptapi_slug&receptapi_slug=not.is.null");
      return recipes.map(({ slug }) => slug);
    },
    save: (recipe) => call("rpc/save_receptapi_recipe", recipe),
  };
}
