import { orAfter, supabase } from "../account/supabase";

export interface TriedRecipe {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly minutes: number | null;
  readonly servings: number | null;
  readonly tags: readonly string[];
  /** The ingredients, as written. */
  readonly rows: readonly string[];
}

/** The answer from the function prova-receptapi. */
export interface Trial {
  readonly searches: readonly { readonly query: string; readonly total: number }[];
  readonly recipes: readonly TriedRecipe[];
  readonly calls: number;
  /** null when the last answer did not say. */
  readonly remaining: number | null;
  /** Set when a call failed. Without a status there was no answer that we could read. */
  readonly stopped: { readonly status: number | null } | null;
}

export type TrialError = "signedOut" | "noHousehold" | "noKey" | "failed";

const errors: Readonly<Record<number, TrialError>> = { 401: "signedOut", 403: "noHousehold", 501: "noKey" };

/** The function itself gives up after 60 seconds. */
export async function tryReceptApi(): Promise<Trial | TrialError> {
  const result = await orAfter(75, undefined, supabase.functions.invoke<Trial>("prova-receptapi"));
  return result?.data ?? errors[result?.response?.status ?? 0] ?? "failed";
}
