import type { Guide } from "../guide/guide";
import { signedInAccount, supabase } from "./supabase";

export const startTabs = ["home", "list"] as const;
export type StartTab = (typeof startTabs)[number];

export interface Profile {
  readonly name: string | null;
  /** null: has joined a household, but has not answered yet. */
  readonly startTab: StartTab | null;
}

interface OwnRow extends Profile {
  readonly householdId: string;
  readonly isOwner: boolean;
  readonly household: { readonly name: string; readonly hasStorePrices: boolean; readonly guide: Guide | null };
}

/** null when the account has no household. */
export const askForProfile = () =>
  supabase
    .from("members")
    .select("name, startTab:start_tab, householdId:household_id, isOwner:is_owner, household:households(name, hasStorePrices:has_store_prices, guide)")
    .eq("user_id", signedInAccount())
    .maybeSingle()
    .overrideTypes<OwnRow, { merge: false }>();
