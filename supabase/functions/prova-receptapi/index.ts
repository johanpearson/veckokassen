import { accessOf } from "../_shared/access.ts";
import { serve } from "../_shared/serve.ts";
import { tryReceptApi } from "./try-receptapi.ts";

const maxSeconds = 60;
const pauseInMs = 500;

serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return tryReceptApi(request, {
    accessOf,
    key: Deno.env.get("RECEPTAPI_KEY"),
    fetch: (question) => fetch(question, { signal }),
    pause: () => new Promise((resolve) => setTimeout(resolve, pauseInMs)),
  });
});
