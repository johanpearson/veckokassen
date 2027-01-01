import { noticesResult } from "./notices.ts";
import { pricesResult } from "./prices.ts";
import { removedResult } from "./removed.ts";
import type { Result } from "./result.ts";
import { hasMoreToSearch, searchResult } from "./search.ts";

export interface Job {
  /** In supabase/functions. */
  readonly function: string;
  /** The title when nobody knows what happened. Some of it can be done. */
  readonly unclear: string;
  /** Whether to ask again, when the function only does a part at a time. */
  readonly goesOn?: (answer: unknown) => boolean;
  readonly resultOf: (answer: unknown) => Result | undefined;
}

export const jobs: Readonly<Record<"prices" | "notices" | "search" | "removed", Job>> = {
  prices: { function: "hamta-priser", unclear: "Det är oklart om priserna hämtades", resultOf: pricesResult },
  notices: { function: "skicka-notiser", unclear: "Det är oklart om notiserna skickades", resultOf: noticesResult },
  search: { function: "sok-varor", unclear: "Det är oklart hur sökningen gick", goesOn: hasMoreToSearch, resultOf: searchResult },
  removed: { function: "radera-borttagna-recept", unclear: "Det är oklart om borttagna recept raderades", resultOf: removedResult },
};
