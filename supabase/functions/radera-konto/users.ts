import type { Caller } from "../_shared/call-database.ts";
import type { Surroundings } from "./delete-account.ts";

const ask = (url: string, init: RequestInit) => fetch(url, { ...init, signal: AbortSignal.timeout(5000) });
const failed = ({ status }: Response) => new Error(`the sign-in service answered ${status}`);

/** Supabase gives its functions every secret key of the project. */
function secretKeyIn(secretKeys: string | undefined): string {
  const [key] = Object.values<string>(JSON.parse(secretKeys ?? "{}"));
  if (!key) throw new Error("SUPABASE_SECRET_KEYS has no key");
  return key;
}

/** A session that has ended is not the same as an account that is gone. */
const refusalIn = ({ error_code }: { readonly error_code?: string }) => (error_code === "user_not_found" ? "gone" : "signed-out");

async function askWhoCalls({ request: { headers }, supabaseUrl }: Caller): ReturnType<Surroundings["caller"]> {
  const authorization = headers.get("authorization");
  const apikey = headers.get("apikey");
  if (!authorization || !apikey) return "signed-out";
  const response = await ask(`${supabaseUrl}/auth/v1/user`, { headers: { authorization, apikey } });
  if (response.status === 401 || response.status === 403) return refusalIn(await response.json());
  if (!response.ok) throw failed(response);
  return response.json();
}

/** The accounts in Supabase Auth. This is the only function with a key of its own, and it only uses it to delete the caller. */
export function usersFor(request: Caller, secretKeys: string | undefined): Pick<Surroundings, "caller" | "deleteUser"> {
  // Read before anything is done, so that nobody loses the household when the account cannot go too.
  const apikey = secretKeyIn(secretKeys);
  return {
    caller: () => askWhoCalls(request),
    async deleteUser(id) {
      const response = await ask(`${request.supabaseUrl}/auth/v1/admin/users/${id}`, { method: "DELETE", headers: { apikey } });
      // Two presses at the same time: the other one was first.
      if (!response.ok && response.status !== 404) throw failed(response);
    },
  };
}
