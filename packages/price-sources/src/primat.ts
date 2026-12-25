import { ask, type Connection, Refused } from "./connection.ts";
import { readProducts, readStores } from "./read-answer.ts";
import type { NearbyStore, StoreKey } from "./stores.ts";

/** Primat counts every product in an answer as a row, and gives a limited number of rows a day. */
export const rowsPerSearch = 8;

export interface WareInStore extends StoreKey {
  readonly ware: string;
}

/** The only place that knows Primat's addresses, see docs/sources/primat.md. */
export const primat = (connection: Connection) => ({
  /** The nearest first. undefined when Primat does not know the place. Costs no rows. */
  storesNear: (place: string): Promise<readonly NearbyStore[] | undefined> =>
    ask(connection, { path: "stores/resolve", search: { place }, read: readStores }).catch((error: unknown) => {
      if (error instanceof Refused && error.status === 404) return undefined;
      throw error;
    }),
  /** The best match first. */
  search: ({ ware, chain, storeId }: WareInStore) =>
    ask(connection, { path: "products", search: { q: ware, stores: `${chain}:${storeId}`, limit: String(rowsPerSearch) }, read: readProducts }),
});
