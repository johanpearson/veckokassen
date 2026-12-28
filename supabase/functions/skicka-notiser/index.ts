import { senderWith } from "../_shared/push.ts";
import { serve } from "../_shared/serve.ts";
import { databaseFor } from "./database.ts";
import { sendNotices } from "./send-notices.ts";

/** Until the next fetch. After that the phone gets newer offers instead. */
const secondsToWait = 3 * 24 * 60 * 60;

serve((request) =>
  sendNotices({
    database: databaseFor(request, Deno.env.get("SUPABASE_URL")),
    send: senderWith(Deno.env.get("PUSH_KEY"), secondsToWait),
  }),
);
