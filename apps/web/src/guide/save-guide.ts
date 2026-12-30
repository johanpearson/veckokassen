import { oneAtATime } from "../account/in-turn";
import { answerOf, supabase } from "../account/supabase";
import { timeLimit } from "../account/time-limit";
import { type Guide, guideSteps } from "./guide";

export const inTurn = oneAtATime();

/** "finished" when the guide was finished on another phone. That one is right, so nothing is saved. */
export const saveGuide = (guide: Guide) =>
  inTurn(async (): Promise<"saved" | "finished" | "notSaved"> => {
    const before = guide === "closed" ? ["left"] : guideSteps;
    const changed = await answerOf(supabase.from("households").update({ guide }).in("guide", before).select("id").abortSignal(timeLimit()));
    if (!changed) return "notSaved";
    return changed.length > 0 ? "saved" : "finished";
  });

/** false when it was not saved. The database takes the answer back when somebody adds an allergy. */
export const saveNoAllergies = (isAnswered: boolean) =>
  inTurn(async () => {
    // The row rules leave only the own household, but the database refuses a change of every row.
    const changed = await answerOf(supabase.from("households").update({ no_allergies: isAnswered }).not("id", "is", null).select("id").abortSignal(timeLimit()));
    return changed?.length === 1;
  });
