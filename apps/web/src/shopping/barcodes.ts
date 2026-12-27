import { orAfter, supabase } from "../account/supabase";

/** The wares that each code can be for, as they are called on the list. */
export type KnownCodes = Readonly<Record<string, readonly string[]>>;

/** What someone in the household has said that a code is. */
export interface CodeChange {
  readonly code: string;
  readonly ware: string;
}

/** undefined when they cannot be fetched. */
export async function loadCodes(): Promise<KnownCodes | undefined> {
  // Without new tries, for the same reason as in loadMarks.
  const result = await orAfter(15, undefined, supabase.rpc("known_barcodes").retry(false));
  return result?.data ?? undefined;
}
