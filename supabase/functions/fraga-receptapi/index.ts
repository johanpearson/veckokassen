import { accessOf } from "../_shared/access.ts";
import { serve } from "../_shared/serve.ts";
import { askReceptApi } from "./ask-receptapi.ts";
import { databaseFor } from "./database.ts";

// Shorter than the app waits, and than the database keeps others away, see claim_receptapi.
const maxSeconds = 20;
const pauseInMs = 300;

serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return askReceptApi(request, {
    accessOf,
    databaseFor: (caller) => databaseFor(caller, Deno.env.get("SUPABASE_URL")),
    key: Deno.env.get("RECEPTAPI_KEY"),
    fetch: (question) => fetch(question, { signal }),
    pause: () => new Promise((resolve) => setTimeout(resolve, pauseInMs)),
    random: Math.random,
  });
});
