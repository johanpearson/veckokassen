import { accessOf } from "../_shared/access.ts";
import { callDatabase } from "../_shared/call-database.ts";
import { senderWith } from "../_shared/push.ts";
import { secretKeyIn } from "../_shared/secret-key.ts";
import { serve } from "../_shared/serve.ts";
import { tellHousehold } from "./tell-household.ts";

/** Somebody can have done the shopping by then. */
const secondsToWait = 12 * 60 * 60;

serve((request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  // The key with full access, only for the two functions in Q-meddela in docs/plan/plan.json. Everything else is asked as the caller.
  const askWithKey = (name: "phones_for_list_notice" | "remove_phone", body: object) => {
    const apikey = secretKeyIn(Deno.env.get("SUPABASE_SECRET_KEYS"));
    return callDatabase({ request: new Request(request.url, { headers: { apikey } }), supabaseUrl }, `rpc/${name}`, body);
  };
  return tellHousehold(request, {
    accessOf,
    claim: (listId, memberId) => callDatabase({ request, supabaseUrl }, "rpc/claim_list_notice", { list_id: listId, member_id: memberId }),
    phonesFor: (notice) => askWithKey("phones_for_list_notice", { notice }),
    removePhone: (endpoint) => askWithKey("remove_phone", { endpoint }),
    send: senderWith(Deno.env.get("PUSH_KEY"), secondsToWait),
  });
});
