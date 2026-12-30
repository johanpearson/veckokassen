import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import type { Guide } from "./guide";

/** The row rules leave only the own household. false when it was not saved. */
async function changeHousehold(change: { guide: Guide } | { no_allergies: boolean }): Promise<boolean> {
  // The database refuses an update of every row, so the filter says so in words.
  const changed = await answerOf(supabase.from("households").update(change).not("id", "is", null).select("id").abortSignal(timeLimit()));
  return changed?.length === 1;
}

export const saveGuide = (guide: Guide) => changeHousehold({ guide });
export const saveNoAllergies = (isAnswered: boolean) => changeHousehold({ no_allergies: isAnswered });
