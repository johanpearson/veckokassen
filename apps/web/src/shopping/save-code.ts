import { supabase } from "../account/supabase";
import type { CodeChange } from "./barcodes";
import { sendChange } from "./send-change";

export const saveCode = ({ code, ware }: CodeChange) => sendChange(() => supabase.from("barcodes").upsert({ code, ware }));
