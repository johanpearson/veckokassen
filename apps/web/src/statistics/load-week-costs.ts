import { answerOf, supabase } from "../account/supabase";
import { dayOf } from "../shopping/own-item";
import { mondayBefore } from "../week/iso-week";
import { loadStatisticsFrom } from "./statistics-from";
import { type PricedPurchase, type WeekCost, weekCosts, weeksShown } from "./week-costs";

export async function loadWeekCosts(): Promise<readonly WeekCost[] | undefined> {
  const counted = await loadStatisticsFrom();
  if (!counted) return undefined;
  const today = new Date();
  const monday = dayOf(mondayBefore({ date: today, weeks: weeksShown - 1 }));
  const first = counted.from && counted.from > monday ? counted.from : monday;
  const asked = supabase.from("purchases").select("item, bought_on, kronor").gte("bought_on", first).not("kronor", "is", null);
  const purchases = await answerOf(asked.overrideTypes<PricedPurchase[], { merge: false }>());
  return purchases ? weekCosts(purchases, today) : undefined;
}
