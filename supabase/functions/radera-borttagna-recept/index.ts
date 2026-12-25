import { serve } from "../_shared/serve.ts";
import { databaseFor } from "./database.ts";
import { removeRecipes } from "./remove-recipes.ts";

// Shorter than the database keeps others away, see claim_receptapi_removals.
const maxSeconds = 20;

serve((request) =>
  removeRecipes({
    key: Deno.env.get("RECEPTAPI_KEY"),
    fetch: (question) => fetch(question, { signal: AbortSignal.timeout(maxSeconds * 1000) }),
    database: databaseFor(request, Deno.env.get("SUPABASE_URL")),
  }),
);
