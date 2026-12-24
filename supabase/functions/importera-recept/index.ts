import { accessOf } from "../_shared/access.ts";
import { serve } from "../_shared/serve.ts";
import { denoNetwork } from "./deno-network.ts";
import { importRecipe } from "./import-recipe.ts";
import { fetchPage } from "./page.ts";

const maxSeconds = 10;

serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return importRecipe(request, { accessOf, fetchPage: (link) => fetchPage(link, denoNetwork(signal)) });
});
