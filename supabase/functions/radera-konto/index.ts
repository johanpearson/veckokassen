import { callDatabase } from "../_shared/call-database.ts";
import { serve } from "../_shared/serve.ts";
import { deleteAccount } from "./delete-account.ts";
import { usersFor } from "./users.ts";

serve((request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  return deleteAccount(request, {
    ...usersFor({ request, supabaseUrl }, Deno.env.get("SUPABASE_SECRET_KEYS")),
    leaveHousehold: (andDeleteIt) => callDatabase({ request, supabaseUrl }, "rpc/leave_household", { and_delete_it: andDeleteIt }),
  });
});
