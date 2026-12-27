import { supabase } from "../account/supabase";

/** Without a name, the household sees a number. */
export const saveName = (name: string) => supabase.rpc("save_my_name", { name });
