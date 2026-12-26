import { estimatedWares, shoppingList, suggestedProduct } from "@veckokassen/domain";
import { Failed, type primat, Refused, rowsPerSearch } from "@veckokassen/price-sources";
import type { Database, WareToSearch } from "./primat-database.ts";

export interface Visit {
  readonly source: ReturnType<typeof primat>;
  readonly database: Database;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

/** What the week's recipes need first, also what our own price list lacks, and then the rest of the price list. */
export async function waresLeft(database: Database) {
  const households = await database.ingredientsToSearch();
  // One row at a time, since the list puts alternatives together only in the weeks when one of them is bought anyway.
  const first = Object.fromEntries(households.map(({ household_id, ingredients }) => [household_id, ingredients.flatMap((row) => shoppingList([row])).map(({ name }) => name)]));
  return database.waresToSearch(estimatedWares, first);
}

/** Some of what is left. The app and the nightly job ask again until nothing is. */
export async function searchWares(visit: Visit) {
  const { database } = visit;
  const todo = await waresLeft(database);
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
    const hits = await source.search({ ware, chain, storeId }).catch((error: unknown) => noHitsFor(ware, error));
    if (hits) {
      // One at a time, since the rows are already paid for if the next one fails.
      await database.saveSearch(next, hits, suggestedProduct(ware, hits));
      yield next;
    } else broken.add(`${chain}:${storeId}`);
  }
}

/** A recipe can call something anything. It is searched first, so it would be in the way of the others every night. */
const cannotBeSearched = (ware: string, error: unknown) => !estimatedWares.includes(ware) && error instanceof Failed && error.isWrongQuestion;

/** A store that does not answer must not stop the others. A refusal is for all of them. */
function noHitsFor(ware: string, error: unknown): readonly [] | undefined {
  if (error instanceof Refused) throw error;
  return cannotBeSearched(ware, error) ? [] : undefined;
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
