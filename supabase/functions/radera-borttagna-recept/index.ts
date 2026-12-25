import { serve } from "../_shared/serve.ts";
import { databaseFor } from "./database.ts";
import { removeRecipes } from "./remove-recipes.ts";

// Shorter than the database keeps others away, see claim_receptapi_removals.
const maxSeconds = 20;
const pauseInMs = 300;

serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return removeRecipes({
    key: Deno.env.get("RECEPTAPI_KEY"),
    fetch: (question) => fetch(question, { signal }),
    database: databaseFor(request, Deno.env.get("SUPABASE_URL")),
    pause: () => new Promise((resolve) => setTimeout(resolve, pauseInMs)),
  });
});
