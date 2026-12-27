import { answerOf, supabase } from "../account/supabase";

/** Only for the owner. false when the database refused, or did not answer in time. */
export const renameHousehold = async (name: string) => (await answerOf<unknown>(supabase.rpc("rename_household", { name }))) === true;
