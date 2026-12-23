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

export interface ImportedIngredient {
  /** The row as it is written on the page. */
  original: string;
  /** Without this, item, amount and unit are null, and the row may contain anything. */
  confident: boolean;
  item: string | null;
  amount: number | null;
  unit: string | null;
  /** Comments on the row that were not understood. */
  notes: string[];
}

export type ImportError = "invalidLink" | "noRecipe" | "pageUnreachable" | "serverUnreachable";

const errors: Readonly<Record<number, ImportError>> = { 400: "invalidLink", 422: "noRecipe", 502: "pageUnreachable" };

/** The function itself gives up after 10 seconds. */
export async function importRecipe(url: string): Promise<ImportedRecipe | ImportError> {
  const result = await orAfter(20, undefined, supabase.functions.invoke<ImportedRecipe>("importera-recept", { body: { url } }));
  return result?.data ?? errors[result?.response?.status ?? 0] ?? "serverUnreachable";
}
