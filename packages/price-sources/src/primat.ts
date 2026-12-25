import type { StoreProduct } from "@veckokassen/domain";
import { ask, type Connection, Failed } from "./connection.ts";
import { readLookups, readOffers, readProducts, readStores } from "./read-answer.ts";
import type { NearbyStore, StoreKey } from "./stores.ts";

/** Primat counts every product in an answer as a row, and gives a limited number of rows a day. */
export const rowsPerSearch = 8;

export interface WareInStore extends StoreKey {
  readonly ware: string;
}

/** How many products one lookup can have. */
export const maxLookups = 100;
/** How many rows one answer can have. */
export const maxRows = 200;

export type ProductKey = Pick<StoreProduct, "id" | "gtin">;

interface Page {
  readonly limit: number;
  /** next from the page before. */
  readonly cursor?: string | undefined;
}

const keyOf = ({ chain, storeId }: StoreKey) => `${chain}:${storeId}`;

/** The only place that knows Primat's addresses, see docs/sources/primat.md. */
export const primat = (connection: Connection) => ({
  /** The nearest first. undefined when Primat does not know the place. Costs no rows. */
  storesNear: (place: string): Promise<readonly NearbyStore[] | undefined> =>
    ask(connection, { path: "stores/resolve", search: { place }, read: readStores }).catch((error: unknown) => {
      if (error instanceof Failed && error.status === 404) return undefined;
      throw error;
    }),
  /** The best match first. */
  search: ({ ware, chain, storeId }: WareInStore) =>
    ask(connection, { path: "products", search: { q: ware, stores: keyOf({ chain, storeId }), limit: String(rowsPerSearch) }, read: readProducts }),
  /** At most maxLookups products. Those that the store does not have cost no rows. */
  pricesOf: (store: StoreKey, products: readonly ProductKey[]) =>
    ask(connection, {
      path: "batch",
      body: { lookups: products.map(({ id, gtin }) => (gtin === null ? { chain: store.chain, product_id: id } : { gtin })), stores: [keyOf(store)] },
      read: readLookups,
    }),
  /** The store's campaigns, on everything that it sells. */
  offers: (store: StoreKey, { limit, cursor }: Page) =>
    ask(connection, { path: "prices", search: { stores: keyOf(store), offers: "1", limit: String(limit), ...(cursor !== undefined && { cursor }) }, read: readOffers }),
});
