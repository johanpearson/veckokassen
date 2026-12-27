import { shelvesOf, waresOf } from "@veckokassen/domain";
import { type Connection, Refused, type StorePrice } from "@veckokassen/price-sources";
import { countedSource } from "./counted-source.ts";
import type { Database, PriceToSave, StoreToPrice } from "./database.ts";
import { type Fetched, productsIn, type StorePrices, withShelves } from "./shelves.ts";

export type { Database, StoreToPrice } from "./database.ts";

interface Surroundings extends Omit<Connection, "key"> {
  readonly key: string | undefined;
  /** On the extra days, when the stores that are ready keep their campaigns. */
  readonly isOnlyWaiting: boolean;
  readonly database: Database;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

interface Visit extends Pick<Surroundings, "database"> {
  readonly source: ReturnType<typeof countedSource>;
}

/** The answers are described in docs/plan/plan.json, interface job-priser. They end up in a public log, so they never name a price, a ware or a store. */
export async function fetchPrices({ key, isOnlyWaiting, fetch, database, pause }: Surroundings): Promise<Response> {
  const claim = await database.claim();
  if (claim.status !== "free") return answerWith({ problem: claim.status });
  const source = countedSource({ connection: { key: key ?? "", fetch }, pause, rows: claim.rows });
  try {
    const stores = await database.storesToPrice();
    const turns = turnsFor(stores, isOnlyWaiting);
    if (!key && turns.flat().length > 0) return answerWith({ problem: "noKey" });
    const counts = await fetchStores({ source, database }, stores, turns);
    const problem = problemAfter(source, counts.failed);
    return answerWith({ ...counts, rows: claim.rows - source.rowsLeft(), ...(problem && { problem }) });
  } finally {
    const stopped = source.whyStopped();
    await database.release({ rowsLeft: source.rowsLeft(), refusedStatus: stopped instanceof Refused ? stopped.status : undefined });
  }
}

/** The rows last, so that they never hide a broken store. */
function problemAfter(source: Visit["source"], failed: number) {
  const stopped = source.whyStopped();
  if (stopped instanceof Refused) return "refused";
  if (failed > 0) return "failed";
  return stopped && "usedUp";
}

/** The status makes the job red in GitHub. Not when the rows are used up, since the job goes on another day. */
const answerWith = (answer: { readonly problem?: string; readonly rows?: number }) => Response.json(answer, { status: answer.problem && answer.problem !== "usedUp" ? 502 : 200 });

/** The stores to fetch in the same turn. In a turn the linked products go first in all stores, since the campaigns can use up the rows. */
type Turns = readonly (readonly StoreToPrice[])[];

/** One store at a time on the extra days. Then the linked products are already fetched, and looking them up everywhere could leave too few rows for a big store. */
function turnsFor(stores: readonly StoreToPrice[], isOnlyWaiting: boolean): Turns {
  // Where the chain has nothing linked we know nothing to fetch.
  const linked = new Set(stores.filter(({ links }) => links.length > 0).map(({ chain }) => chain));
  const wanted = stores.filter(({ chain }) => linked.has(chain));
  return isOnlyWaiting ? wanted.filter((store) => store.is_waiting).map((store) => [store]) : [wanted];
}

/** One store at a time, so that a broken one does not stop the others. */
async function fetchStores({ source, database }: Visit, stores: readonly StoreToPrice[], turns: Turns) {
  const { isDone, broken } = attemptsWith(source);
  const waiting = new Set(turns.flat().filter((store) => store.is_waiting));
  let saved = 0;
  for (const turn of turns) {
    const fetched: Fetched[] = [];
    for (const store of turn) {
      await isDone(store, async () => void fetched.push({ store, linked: await source.pricesOf(keyOf(store), productsIn(store)) }));
    }
    for (const prices of withShelves(fetched, stores)) {
      const { store } = prices;
      const offers: StorePrice[] = [];
      const isComplete = await isDone(store, () => addOffers(source, prices, offers));
      if (!(await isDone(store, () => database.save(store, { prices: toSave(prices, offers), isComplete })))) continue;
      saved += 1;
      if (isComplete) waiting.delete(store);
    }
  }
  return { saved, failed: broken.size, waiting: waiting.size };
}

function attemptsWith(source: Visit["source"]) {
  const broken = new Set<StoreToPrice>();
  /** false when it failed. That we may not ask any more is not the store's fault. */
  const isDone = async (store: StoreToPrice, work: () => Promise<unknown>) => {
    try {
      await work();
      return true;
    } catch (error) {
      if (error !== source.whyStopped()) broken.add(store);
      return false;
    }
  };
  return { isDone, broken };
}

/** To offers, so that the pages before a failure are kept. */
async function addOffers(source: Visit["source"], { store, shelves }: StorePrices, offers: StorePrice[]) {
  // Then no campaign is certain, so there is nothing to ask for.
  if (shelves.length === 0) return;
  for await (const page of source.offers(keyOf(store))) offers.push(...page);
}

const keyOf = ({ chain, store_id: storeId }: StoreToPrice) => ({ chain, storeId });

/** What is linked, and the campaigns on other products that are certain for a ware or on the shelf of a watched one. */
function toSave({ linked, shelves, watchedShelves }: StorePrices, offers: readonly StorePrice[]): PriceToSave[] {
  const withWares = (price: StorePrice): PriceToSave => {
    if (price.offerPrice === null) return { ...price, wares: [], shelfWares: [] };
    return { ...price, wares: [...new Set(waresOf({ ...price, isForSale: true }, shelves))], shelfWares: [...new Set(shelvesOf(price, watchedShelves))] };
  };
  const inStore = offers.filter(({ offerLabel }) => !/endast online/iu.test(offerLabel ?? ""));
  const wanted = inStore.map(withWares).filter(({ wares, shelfWares }) => wares.length + shelfWares.length > 0);
  // The linked last, so that a product that is in both is there once.
  return [...new Map([...wanted, ...linked.map(withWares)].map((price) => [price.id, price])).values()];
}
