import { accessOf } from "../_shared/access.ts";
import { serve } from "../_shared/serve.ts";
import { tryPrimat } from "./try-primat.ts";

const maxSeconds = 90;
// Primat allows 60 calls a minute.
const pauseInMs = 1000;

serve((request) => {
  const signal = AbortSignal.timeout(maxSeconds * 1000);
  return tryPrimat(request, {
    accessOf,
    key: Deno.env.get("PRIMAT_API_KEY"),
    fetch: (question) => fetch(question, { signal }),
    pause: () => new Promise((resolve) => setTimeout(resolve, pauseInMs)),
  });
});
