import { answerOf, supabase } from "../account/supabase";
import type { NoticeChoices } from "./notice-choices";

/** Only the one that was pressed, since the other can have been changed on another phone. false when it was not saved. */
export async function saveChoice(kind: keyof NoticeChoices, isWanted: boolean): Promise<boolean> {
  return (await answerOf(supabase.rpc("save_my_notice_choices", { [`wants_${kind}`]: isWanted }))) === true;
}
