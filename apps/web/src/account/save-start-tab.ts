import type { StartTab } from "./profile";
import { supabase } from "./supabase";

export const saveStartTab = (tab: StartTab) => supabase.rpc("save_my_start_tab", { start_tab: tab });
