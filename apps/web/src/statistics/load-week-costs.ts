import { answerOf, supabase } from "../account/supabase";
import { dayOf } from "../shopping/own-item";
import { mondayBefore } from "../week/iso-week";
import { type PricedPurchase, type WeekCost, weekCosts, weeksShown } from "./week-costs";

export async function loadWeekCosts(): Promise<readonly WeekCost[] | undefined> {
  const today = new Date();
  const asked = supabase.from("purchases").select("item, bought_on, kronor").gte("bought_on", dayOf(mondayBefore({ date: today, weeks: weeksShown - 1 }))).not("kronor", "is", null);
  const purchases = await answerOf(asked.overrideTypes<PricedPurchase[], { merge: false }>());
  return purchases ? weekCosts(purchases, today) : undefined;
}
