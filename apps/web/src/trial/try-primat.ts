import { orAfter, supabase } from "../account/supabase";
import type { Chain } from "./chains";

/** What one costs when buying that many. */
interface Multi {
  readonly price: number;
  readonly quantity: number;
}

export interface Prices {
  readonly regular: number | null;
  /** With the store's card. */
  readonly member: number | null;
  readonly multi: Multi | null;
  readonly memberMulti: Multi | null;
  /** The least that anyone can pay for each. */
  readonly effective: number | null;
  readonly offer: { readonly price: number | null; readonly normal: number | null; readonly label: string | null; readonly hasEnd: boolean } | null;
}

export interface Product {
  readonly name: string;
  readonly brand: string | null;
  readonly amount: number | null;
  readonly unit: string | null;
  readonly isByWeight: boolean;
  readonly isAvailable: boolean;
  readonly hasBarcode: boolean;
  readonly prices: Prices;
}

/** The answer from the function prova-primat, for one store. */
export interface StoreTrial {
  /** null when the chain has no store near the place. isWhole is false when Primat has little more than its offers. */
  readonly store: { readonly name: string; readonly isWhole: boolean } | null;
  /** Another search would go past what the trial may fetch in a day. */
  readonly isUsedUp: boolean;
  readonly found: readonly { readonly ware: string; readonly products: readonly Product[] }[];
  readonly usage: { readonly rowsPerDay: number | null; readonly rowsToday: number; readonly expires: string | null } | null;
  readonly calls: number;
  /** Set when a call failed. Without a status there was no answer that we could read. */
  readonly stopped: { readonly status: number | null } | null;
}

export type TrialError = "signedOut" | "noHousehold" | "noPlace" | "unknownPlace" | "noKey" | "offline" | "failed";

const errors: Readonly<Record<number, TrialError>> = { 400: "noPlace", 401: "signedOut", 403: "noHousehold", 422: "unknownPlace", 501: "noKey" };

/** The function itself gives up after 90 seconds. */
export async function tryPrimat(place: string, chain: Chain): Promise<StoreTrial | TrialError> {
  if (!navigator.onLine) return "offline";
  const result = await orAfter(105, undefined, supabase.functions.invoke<StoreTrial>("prova-primat", { body: { place, chain } }));
  return result?.data ?? errors[result?.response?.status ?? 0] ?? "failed";
}
