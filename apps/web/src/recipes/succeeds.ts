import { orAfter } from "../account/supabase";
import { forgetSavedRecipes } from "./saved-recipes";

/** false when the database refused, or did not answer in time. */
export async function succeeds(change: PromiseLike<{ error: unknown }>): Promise<boolean> {
  const result = await orAfter(15, undefined, change);
  // Also after a lost answer, since the change can have been made.
  forgetSavedRecipes();
  return result?.error === null;
}
