import { signedInAccount } from "../account/supabase";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";

// GitHub Pages gives all of an owner's projects the same storage, so the name must be ours alone.
const storageKey = "veckokassen-swapped-out";

interface Saved {
  readonly account: string | undefined;
  /** The ids of the recipes in each week. */
  readonly weeks: Readonly<Record<string, readonly string[]>>;
}

export const forgetSwappedOut = () => localStorage.removeItem(storageKey);

/** Empty for everyone but the account that saved it. */
function savedWeeks(): Saved["weeks"] {
  const saved: Saved | null = JSON.parse(localStorage.getItem(storageKey) ?? "null");
  return saved?.account === signedInAccount() ? (saved?.weeks ?? {}) : {};
}

/** The recipes that somebody has changed from in the week, so that they are not suggested again. */
// shortcut: only this phone knows, save them in the database if the family misses it on the others.
export const swappedOut = ({ name }: Pick<Week, "name">): readonly string[] => savedWeeks()[name] ?? [];

interface Change {
  readonly week: Pick<Week, "name">;
  readonly recipe: Pick<SavedRecipe, "id">;
  readonly isSwappedOut: boolean;
}

export function saveSwappedOut({ week, recipe, isSwappedOut }: Change) {
  const others = swappedOut(week).filter((id) => id !== recipe.id);
  // Only two weeks can be opened, this one and the next.
  const weeks = Object.fromEntries(Object.entries({ ...savedWeeks(), [week.name]: isSwappedOut ? [...others, recipe.id] : others }).sort().slice(-2));
  try {
    localStorage.setItem(storageKey, JSON.stringify({ account: signedInAccount(), weeks } satisfies Saved));
  } catch {
    // shortcut: with a full storage the recipe can be suggested again, tell the person if it ever happens.
  }
}
