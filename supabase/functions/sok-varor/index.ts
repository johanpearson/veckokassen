import { databaseFor } from "../_shared/primat-database.ts";
import { serve } from "../_shared/serve.ts";
import { searchAtNight } from "./search-at-night.ts";

// Shorter than the database keeps others away, see claim_primat.
const maxSeconds = 45;
// So that one that never answers leaves time for the others.
const maxSecondsPerCall = 15;
// Primat allows 60 calls a minute.
const pauseInMs = 1000;

// The database decides who may do what. A member who calls this gets the same as from the button in the app.
serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return searchAtNight({
    key: Deno.env.get("PRIMAT_API_KEY"),
    database: databaseFor(request, Deno.env.get("SUPABASE_URL")),
    fetch: (question) => fetch(question, { signal: AbortSignal.any([signal, AbortSignal.timeout(maxSecondsPerCall * 1000)]) }),
    pause: () => new Promise((resolve) => setTimeout(resolve, pauseInMs)),
  });
});
