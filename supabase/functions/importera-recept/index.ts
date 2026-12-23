import { denoNetwork } from "./deno-network.ts";
import { accessOf } from "./access.ts";
import { importRecipe } from "./import-recipe.ts";
import { fetchPage } from "./page.ts";

const maxSeconds = 10;

// Any page may call this, because it needs the caller's own sign-in, which the browser never sends by itself.
const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: cors });
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  const answer = await importRecipe(request, { accessOf, fetchPage: (link) => fetchPage(link, denoNetwork(signal)) });
  for (const [name, value] of Object.entries(cors)) answer.headers.set(name, value);
  return answer;
});
