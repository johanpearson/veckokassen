import { type Connection, maxLookups, maxRows, primat, type ProductKey, Refused, type StoreKey, type StorePrice } from "@veckokassen/price-sources";

/** The rows of the day do not allow another call. */
export class UsedUp extends Error {}

interface Surroundings {
  readonly connection: Connection;
  /** Between two calls. */
  readonly pause: () => Promise<unknown>;
  /** How many rows we may use. */
  readonly rows: number;
}

/** Primat, but it counts the rows, and after a refusal or the last row it makes no more calls. */
export function countedSource({ connection, pause, rows }: Surroundings) {
  const source = primat(connection);
  let rowsLeft = rows;
  let stopped: Refused | UsedUp | undefined;

  async function call<T extends { readonly rows: number }>(needed: number, question: () => Promise<T>): Promise<T> {
    if (rowsLeft < needed) stopped ??= new UsedUp();
    if (stopped) throw stopped;
    await pause();
    const answer = await question().catch((error: unknown) => {
      if (error instanceof Refused) stopped = error;
      throw error;
    });
    rowsLeft = Math.max(rowsLeft - answer.rows, 0);
    return answer;
  }

  return {
    rowsLeft: () => rowsLeft,
    whyStopped: () => stopped,

    async pricesOf(store: StoreKey, products: readonly ProductKey[]): Promise<readonly StorePrice[]> {
      const found: StorePrice[] = [];
      for (let start = 0; start < products.length; start += maxLookups) {
        const some = products.slice(start, start + maxLookups);
        found.push(...(await call(some.length, () => source.pricesOf(store, some))).prices);
      }
      return found;
    },

    /** A page at a time, so that those before a failure can be used. */
    async *offers(store: StoreKey) {
      let cursor: string | undefined;
      do {
        const page = await call(1, () => source.offers(store, { limit: Math.min(maxRows, rowsLeft), cursor }));
        yield page.prices;
        cursor = page.next;
      } while (cursor !== undefined);
    },
  };
}
