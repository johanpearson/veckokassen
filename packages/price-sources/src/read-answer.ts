import type { StoreProduct } from "@veckokassen/domain";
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
  const { product_id, gtin, name, brand, amount, unit, available, prices } = record(value);
  return {
    id: text(product_id),
    gtin: orNull(text, gtin),
    name: text(name),
    brand: orNull(text, brand),
    amount: orNull(number, amount),
    unit: orNull(text, unit),
    isForSale: available !== false && orNull(number, record(prices).effective) !== null,
  };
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
