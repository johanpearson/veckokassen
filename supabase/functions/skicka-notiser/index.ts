import { serve } from "../_shared/serve.ts";
import { databaseFor } from "./database.ts";
import { send } from "./push.ts";
import { sendNotices } from "./send-notices.ts";

// So that one that never answers leaves time for the others.
const maxMsPerPhone = 5000;

serve((request) => {
  const key = Deno.env.get("PUSH_KEY");
  return sendNotices({
    database: databaseFor(request, Deno.env.get("SUPABASE_URL")),
    send: key ? (phone, text) => send(phone, text, { key, fetch: (question) => fetch(question, { signal: AbortSignal.timeout(maxMsPerPhone) }) }) : undefined,
  });
});
