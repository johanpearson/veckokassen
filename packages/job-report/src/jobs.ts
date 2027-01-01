import { noticesResult } from "./notices.ts";
import { pricesResult } from "./prices.ts";
import type { Result } from "./result.ts";

interface Job {
  /** In supabase/functions. */
  readonly function: string;
  /** The title when nobody knows what happened. Some of it can be done. */
  readonly unclear: string;
  readonly resultOf: (answer: unknown) => Result | undefined;
}

export const jobs = {
  prices: { function: "hamta-priser", unclear: "Det är oklart om priserna hämtades", resultOf: pricesResult },
  notices: { function: "skicka-notiser", unclear: "Det är oklart om notiserna skickades", resultOf: noticesResult },
} satisfies Record<string, Job>;
