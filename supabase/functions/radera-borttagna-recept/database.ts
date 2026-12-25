import { callDatabase } from "../_shared/call-database.ts";
import { type Release, releaseFor } from "../_shared/release.ts";

export interface Database {
  /** Only "free" allows a visit to ReceptAPI. "done": there is nothing to ask about yet. */
  claim(): Promise<{ readonly status: "free"; readonly since: string } | { readonly status: "done" | "refused" | "busy" | "usedUp" }>;
  readonly release: Release;
  /** Ends the visit too. Returns how many recipes it deleted, in all households. */
  remove(slugs: readonly string[]): Promise<number>;
}

/** The database refuses everyone but the job, which sends the key with full access. */
export function databaseFor(request: Request, supabaseUrl: string | undefined): Database {
  const caller = { request, supabaseUrl };
  return {
    claim: () => callDatabase(caller, "rpc/claim_receptapi_removals", {}),
    release: releaseFor(caller),
    remove: (slugs) => callDatabase(caller, "rpc/remove_receptapi_recipes", { slugs }),
  };
}
