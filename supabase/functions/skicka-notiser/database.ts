import type { WatchedPrice } from "@veckokassen/domain";
import type { NearbyStore } from "@veckokassen/price-sources";
import { callDatabase } from "../_shared/call-database.ts";
import type { Subscription } from "../_shared/push.ts";

interface Offer extends WatchedPrice {
  /** The person knows about it already. */
  readonly isTold: boolean;
}

export interface StoreWithOffers extends Pick<NearbyStore, "chain" | "name"> {
  readonly hasCard: boolean;
  readonly offers: readonly Offer[];
}

/** Where somebody has turned on notices. */
export interface Phone extends Subscription {
  readonly stores: readonly StoreWithOffers[];
}

export interface Database {
  phonesToTell(): Promise<readonly Phone[]>;
  /** The person with the phone knows about everything that is on offer now. */
  saveTold(endpoint: string): Promise<unknown>;
  removePhone(endpoint: string): Promise<unknown>;
}

/** The database refuses everyone but the job, which sends the key with full access. */
export function databaseFor(request: Request, supabaseUrl: string | undefined): Database {
  const call = (name: string, body: object) => callDatabase({ request, supabaseUrl }, `rpc/${name}`, body);
  return {
    phonesToTell: () => call("phones_to_tell", {}),
    saveTold: (endpoint) => call("save_told", { endpoint }),
    removePhone: (endpoint) => call("remove_phone", { endpoint }),
  };
}
