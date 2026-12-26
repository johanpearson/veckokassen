import { serve } from "../_shared/serve.ts";
import { databaseFor } from "./database.ts";
import { fetchPrices } from "./fetch-prices.ts";

// Shorter than the database keeps others away, see claim_primat_prices, and than Supabase lets a function run.
const maxSeconds = 110;
// So that one that never answers leaves time for the others.
const maxSecondsPerCall = 15;
// Primat allows 60 calls a minute.
const pauseInMs = 1000;

serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return fetchPrices({
    key: Deno.env.get("PRIMAT_API_KEY"),
    isOnlyWaiting: new URL(request.url).searchParams.get("only") === "waiting",
    database: databaseFor(request, Deno.env.get("SUPABASE_URL")),
    fetch: (question) => fetch(question, { signal: AbortSignal.any([signal, AbortSignal.timeout(maxSecondsPerCall * 1000)]) }),
    pause: () => new Promise((resolve) => setTimeout(resolve, pauseInMs)),
  });
});
