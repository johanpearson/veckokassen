import { estimatedWares, suggestedProduct } from "@veckokassen/domain";
import { type primat, Refused, rowsPerSearch } from "@veckokassen/price-sources";
import type { Database, WareToSearch } from "./primat-database.ts";

export interface Visit {
  readonly source: ReturnType<typeof primat>;
  readonly database: Database;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

/** Some of what is left. The app and the nightly job ask again until nothing is. */
export async function searchWares(visit: Visit) {
  const { database } = visit;
  const todo = await database.waresToSearch(estimatedWares);
  let left = todo[0]?.left_to_search ?? 0;
  if (left === 0) return { left };
  const before = left;
  const problem = await visitPrimat(database, todo.length * rowsPerSearch, async () => {
    for await (const _ of savedSearches(visit, todo)) left -= 1;
    // Asking again would only give the same.
    if (left === before) throw new Error("no store answered");
  });
  return { left, ...(problem && { problem }) };
}

/** Gives each search when it is saved. */
async function* savedSearches({ source, database, pause }: Visit, todo: readonly WareToSearch[]) {
  const broken = new Set<string>();
  for (const next of todo) {
    const { ware, chain, store_id: storeId } = next;
    if (broken.has(`${chain}:${storeId}`)) continue;
    await pause();
    const hits = await source.search({ ware, chain, storeId }).catch(unlessRefused);
    if (hits) {
      // One at a time, since the rows are already paid for if the next one fails.
      await database.saveSearch(next, hits, suggestedProduct(ware, hits));
      yield next;
    } else broken.add(`${chain}:${storeId}`);
  }
}

/** A store that does not answer must not stop the others. A refusal is for all of them. */
function unlessRefused(error: unknown): undefined {
  if (error instanceof Refused) throw error;
}

/** Returns why the visit ended early. A refusal is saved, so that nobody tries to get past it. */
export async function visitPrimat(database: Database, rows: number, visit: () => Promise<void>) {
  const claim = await database.claim(rows);
  if (claim !== "free") return claim;
  const failure = await visit().catch((error: unknown) => error ?? "failed");
  const refusedStatus = failure instanceof Refused ? failure.status : undefined;
  await database.release(refusedStatus);
  if (refusedStatus !== undefined) return "refused";
  return failure === undefined ? undefined : "failed";
}
