import { estimatedWares } from "@veckokassen/domain";
import { answerOf, supabase } from "../account/supabase";

/** For the whole app, never whose. */
export interface ApiUsage {
  /** The latest fetch of prices. pricesAt is null before the first one. */
  readonly primat: { readonly pricesAt: string | null; readonly priceRows: number; readonly refusedStatus: number | null };
  /** Today's. */
  readonly receptApi: { readonly calls: number; readonly refusedStatus: number | null };
  readonly storesWaiting: number;
  readonly searchesLeft: number;
}

export const askForUsage = () => answerOf<ApiUsage | null>(supabase.rpc("api_usage", { wares: estimatedWares }));
