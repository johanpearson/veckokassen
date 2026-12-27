import { answerOf, supabase } from "../account/supabase";
import { dayOf } from "../shopping/own-item";
import { daysSinceMonday } from "../week/iso-week";
import { type PricedPurchase, type WeekCost, weekCosts, weeksShown } from "./week-costs";

export async function loadWeekCosts(): Promise<readonly WeekCost[] | undefined> {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() - daysSinceMonday(today) - 7 * (weeksShown - 1));
  const asked = supabase.from("purchases").select("bought_on, kronor").gte("bought_on", dayOf(firstDay)).not("kronor", "is", null);
  const purchases = await answerOf(asked.overrideTypes<PricedPurchase[], { merge: false }>());
  return purchases ? weekCosts(purchases, today) : undefined;
}
