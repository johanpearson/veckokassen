import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import type { GuideAnswers } from "./guide-answers";
import { inTurn } from "./save-guide";

const columns = "guide, noAllergies:no_allergies, exclusions(kind, name), recipes:saved_recipes(recipe_id), stores(chain, name)";
/** Nothing when we can't reach them. After an answer that is on its way. */
export const loadAnswers = (): Promise<GuideAnswers | null | undefined> =>
  inTurn(() => {
    const asked = supabase.from("households").select(columns).eq("stores.is_chosen", true).order("name", { referencedTable: "exclusions" }).abortSignal(timeLimit()).single();
    return answerOf(asked.overrideTypes<GuideAnswers, { merge: false }>());
  });
