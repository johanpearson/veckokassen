import { answerOf, supabase } from "../account/supabase";
import type { HouseholdInApp } from "./households";

/** false when it was not saved. A household that is gone is not in the list the next time, so that counts as saved. */
export const saveStorePrices = async ({ id, hasStorePrices }: HouseholdInApp) => typeof (await answerOf<boolean | null>(supabase.rpc("set_store_prices", { household: id, is_on: hasStorePrices }))) === "boolean";
