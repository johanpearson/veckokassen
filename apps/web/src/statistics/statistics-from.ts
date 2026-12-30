import { answerOf, supabase } from "../account/supabase";

interface StatisticsFrom {
  /** The first day that counts. null when everything does. */
  readonly from: string | null;
}

export const loadStatisticsFrom = () => answerOf(supabase.from("households").select("from:statistics_from").single().overrideTypes<StatisticsFrom, { merge: false }>());
