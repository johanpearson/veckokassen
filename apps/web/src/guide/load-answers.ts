import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import type { GuideAnswers } from "./guide-answers";

const columns = "guide, noAllergies:no_allergies, exclusions(kind, name), recipes:saved_recipes(recipe_id), stores(chain, name)";
/** undefined when we can't reach them. */
export function loadAnswers(): Promise<GuideAnswers | null | undefined> {
  const asked = supabase.from("households").select(columns).eq("stores.is_chosen", true).order("name", { referencedTable: "exclusions" }).abortSignal(timeLimit()).single();
  return answerOf(asked.overrideTypes<GuideAnswers, { merge: false }>());
}
