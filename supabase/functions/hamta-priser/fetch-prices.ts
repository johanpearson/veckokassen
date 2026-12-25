import { waresOf } from "@veckokassen/domain";
import { type Connection, Refused, type StorePrice } from "@veckokassen/price-sources";
import { countedSource } from "./counted-source.ts";
import type { Database, PriceToSave, StoreToPrice } from "./database.ts";
import { type Fetched, productsIn, type StorePrices, withShelves } from "./shelves.ts";

export type { Database, StoreToPrice } from "./database.ts";

interface Surroundings extends Omit<Connection, "key"> {
  readonly key: string | undefined;
  readonly database: Database;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
}

interface Visit extends Pick<Surroundings, "database"> {
  readonly source: ReturnType<typeof countedSource>;
}

/** The answers are described in docs/plan/plan.json, interface job-priser. They end up in a public log, so they never name a price, a ware or a store. */
export async function fetchPrices({ key, fetch, database, pause }: Surroundings): Promise<Response> {
  const claim = await database.claim();
  if (claim.status !== "free") return answerWith({ problem: claim.status });
  const source = countedSource({ connection: { key: key ?? "", fetch }, pause, rows: claim.rows });
  try {
    const stores = await database.storesToPrice();
    if (!key && stores.some(({ links }) => links.length > 0)) return answerWith({ problem: "noKey" });
    const counts = await fetchStores({ source, database }, stores);
    const problem = whyStopped(source) ?? (counts.failed > 0 ? "failed" : undefined);
    return answerWith({ ...counts, rows: claim.rows - source.rowsLeft(), ...(problem && { problem }) });
  } finally {
    const stopped = source.whyStopped();
    await database.release({ rowsLeft: source.rowsLeft(), refusedStatus: stopped instanceof Refused ? stopped.status : undefined });
  }
}

function whyStopped(source: Visit["source"]) {
  const stopped = source.whyStopped();
  return stopped && (stopped instanceof Refused ? "refused" : "usedUp");
}

/** The status makes the job red in GitHub. */
const answerWith = (answer: { readonly problem?: string; readonly rows?: number }) => Response.json(answer, { status: answer.problem ? 502 : 200 });

/** One store at a time, so that a broken one does not stop the others. The linked products first in all of them, since the campaigns can use up the rows. */
async function fetchStores({ source, database }: Visit, stores: readonly StoreToPrice[]) {
  const { isDone, broken } = attemptsWith(source);
  const fetched: Fetched[] = [];
  for (const store of stores) {
    await isDone(store, async () => void fetched.push({ store, linked: await source.pricesOf(keyOf(store), productsIn(store)) }));
  }
  let saved = 0;
  for (const prices of withShelves(fetched)) {
    const { store } = prices;
    const offers: StorePrice[] = [];
    const isComplete = await isDone(store, () => addOffers(source, prices, offers));
    if (await isDone(store, () => database.save(store, { prices: toSave(prices, offers), isComplete }))) saved += 1;
  }
  return { saved, failed: broken.size };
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

/** What is linked, and the campaigns on other products that are certain for a ware. */
function toSave({ linked, shelves }: StorePrices, offers: readonly StorePrice[]): PriceToSave[] {
  const withWares = (price: StorePrice): PriceToSave => ({ ...price, wares: price.offerPrice === null ? [] : [...new Set(waresOf({ ...price, isForSale: true }, shelves))] });
  const inStore = offers.filter(({ offerLabel }) => !/endast online/iu.test(offerLabel ?? ""));
  const certain = inStore.map(withWares).filter(({ wares }) => wares.length > 0);
  // The linked last, so that a product that is in both is there once.
  return [...new Map([...certain, ...linked.map(withWares)].map((price) => [price.id, price])).values()];
}
