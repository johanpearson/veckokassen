import type { Unit } from "@veckokassen/domain";
import { orAfter, supabase } from "../account/supabase";

/** The answer from the function importera-recept. null when the page does not say. */
export interface ImportedRecipe {
  title: string | null;
  minutes: number | null;
  servings: number | null;
  /** The page itself, also when the link led on to another address. */
  url: string;
  ingredients: ImportedIngredient[];
}

/** original is the row as it is written on the page. A row that is not confident may contain anything. */
export type ImportedIngredient =
  | { confident: true; original: string; item: string; amount: number | null; unit: Unit | null }
  | { confident: false; original: string };

export type ImportError = "signedOut" | "noHousehold" | "invalidLink" | "noRecipe" | "pageUnreachable" | "serverUnreachable";

const errors: Readonly<Record<number, ImportError>> = { 400: "invalidLink", 401: "signedOut", 403: "noHousehold", 422: "noRecipe", 502: "pageUnreachable" };

/** The function itself gives up after 10 seconds. */
export async function importRecipe(url: string): Promise<ImportedRecipe | ImportError> {
  const result = await orAfter(20, undefined, supabase.functions.invoke<ImportedRecipe>("importera-recept", { body: { url } }));
  return result?.data ?? errors[result?.response?.status ?? 0] ?? "serverUnreachable";
}
