import { accessOf } from "../_shared/access.ts";
import { databaseFor } from "../_shared/primat-database.ts";
import { serve } from "../_shared/serve.ts";
import { askPrimat } from "./ask-primat.ts";

// Shorter than the database keeps others away, see claim_primat.
const maxSeconds = 45;
// Primat allows 60 calls a minute.
const pauseInMs = 1000;

serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return askPrimat(request, {
    accessOf,
    databaseFor: (caller) => databaseFor(caller, Deno.env.get("SUPABASE_URL")),
    key: Deno.env.get("PRIMAT_API_KEY"),
    fetch: (question) => fetch(question, { signal }),
    pause: () => new Promise((resolve) => setTimeout(resolve, pauseInMs)),
  });
});
