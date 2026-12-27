import { randomUUID } from "node:crypto";
import { expect } from "@playwright/test";
import { type Account, callSupabase, runSql } from "./accounts";

export interface Campaign {
  readonly ware: string;
  readonly size: readonly [amount: number, unit: string];
  readonly price: number;
  readonly more?: Readonly<Record<string, number | string | readonly string[]>>;
}
/** Everything here is made up. No other test has the same store, since prices are shared by all households. */
export async function addStore({ token }: Account, store: { readonly chain: string; readonly name: string; readonly has_card?: boolean }, campaigns: readonly Campaign[]) {
  const store_id = randomUUID();
  expect((await callSupabase("/rest/v1/stores", { method: "POST", body: JSON.stringify({ ...store, store_id, is_whole: true }) }, token)).ok).toBe(true);
  const prices = campaigns.map(({ ware, size: [amount, unit], price, more }) => ({ id: ware, name: ware, amount, unit, price, wares: [ware], ...more }));
  runSql(`select public.save_store_prices('${store.chain}', '${store_id}', '${JSON.stringify(prices)}', true)`);
  return store_id;
}
