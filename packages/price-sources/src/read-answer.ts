import type { StoreProduct } from "@veckokassen/domain";
import type { Prices, StorePrice } from "./store-price.ts";
import { chains, type NearbyStore } from "./stores.ts";

// Each function throws when an answer looks different from what https://primat.nu/api/v3/openapi.json says.

export const readStores = (answer: unknown): NearbyStore[] => list(record(answer).stores).flatMap(readable(readStore)).flat();

/** Nothing for a chain that we do not use. */
function readStore(value: unknown): NearbyStore[] {
  const { chain: name, store_id, name: storeName, tier, km } = record(value);
  const chain = chains.find((known) => known === name);
  return chain ? [{ chain, storeId: text(store_id), name: text(storeName), isWhole: tier === "full", km: number(km) }] : [];
}

export const readProducts = (answer: unknown): StoreProduct[] => list(record(answer).data).flatMap(readable(readProduct));

function readProduct(value: unknown): StoreProduct {
  const { available, prices } = record(value);
  return { ...readFacts(value), isForSale: available !== false && orNull(number, record(prices).effective) !== null };
}

/** What the product is. The same in all of Primat's answers. */
function readFacts(value: unknown) {
  const { product_id, gtin, name, brand, amount, unit, category } = record(value);
  return {
    id: text(product_id),
    gtin: orNull(text, gtin),
    name: text(name),
    brand: orNull(text, brand),
    amount: orNull(number, amount),
    unit: orNull(text, unit),
    category: orNull(text, category),
  };
}

/** The answer to a lookup of products. */
export function readLookups(answer: unknown): Prices {
  const products = listFrom(answer).flatMap((lookup) => list(record(lookup).results));
  return { rows: products.length, prices: products.flatMap(readable(readLookup)) };
}

/** A page of a store's campaigns. next is undefined on the last one. */
export function readOffers(answer: unknown): Prices & { readonly next: string | undefined } {
  const products = listFrom(answer);
  return { rows: products.length, prices: products.flatMap(readable(readOffer)), next: orNull(text, record(answer).next_cursor) ?? undefined };
}

function listFrom(answer: unknown) {
  const { data, unknown_stores } = record(answer);
  if (unknown_stores !== undefined && list(unknown_stores).length > 0) throw new Error("no such store");
  return list(data);
}

function readLookup(value: unknown): StorePrice {
  const { regular, member, multiprice, member_multiprice, effective, offer } = record(record(value).prices);
  const multi = record(multiprice ?? {});
  const memberMulti = record(member_multiprice ?? {});
  const { price, normal_price, label, valid_until } = record(offer ?? {});
  number(effective);
  return {
    ...readFacts(value),
    price: orNull(number, regular),
    memberPrice: orNull(number, member),
    multiPrice: orNull(number, multi.price),
    multiCount: orNull(number, multi.quantity),
    memberMultiPrice: orNull(number, memberMulti.price),
    memberMultiCount: orNull(number, memberMulti.quantity),
    offerPrice: orNull(number, price),
    normalPrice: orNull(number, normal_price),
    offerLabel: orNull(text, label),
    offerEndsOn: orNull(day, valid_until),
  };
}

/** The same facts as in a lookup, but Primat has other names for them here. */
function readOffer(value: unknown): StorePrice {
  const row = record(value);
  return readLookup({
    ...row,
    prices: {
      regular: row.price,
      member: row.member_price,
      multiprice: { price: row.multi_price, quantity: row.multi_count },
      member_multiprice: { price: row.member_multi_price, quantity: row.member_multi_count },
      effective: row.effective_price,
      offer: { price: row.offer_price, normal_price: row.offer_normal_price, label: row.offer_label, valid_until: row.offer_valid_until },
    },
  });
}

/** The day as it is written. Primat does not say in which time zone, and a day too early is better than a campaign that has ended. */
function day(value: unknown): string {
  const [written] = /^\d{4}-\d{2}-\d{2}/u.exec(text(value)) ?? [];
  if (!written) throw new TypeError("not a day");
  return written;
}

/** Leaves out what looks different, so that one odd product does not hide the others. */
const readable =
  <T>(read: (value: unknown) => T) =>
  (value: unknown): T[] => {
    try {
      return [read(value)];
    } catch {
      return [];
    }
  };

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === "object" && value !== null;

function record(value: unknown) {
  if (!isRecord(value)) throw new TypeError("not an object");
  return value;
}

function list(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) throw new TypeError("not a list");
  return value;
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new TypeError("not text");
  return value;
}

function number(value: unknown): number {
  if (typeof value !== "number") throw new TypeError("not a number");
  return value;
}

const orNull = <T>(read: (value: unknown) => T, value: unknown) => (value === null || value === undefined ? null : read(value));
