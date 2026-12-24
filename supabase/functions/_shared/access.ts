export type Access = "member" | "no-household" | "signed-out";

/** Asks the database as the caller, so the same rules decide here as in the rest of the app. This function has no key of its own. */
export async function accessOf({ headers }: Request): Promise<Access> {
  const authorization = headers.get("authorization");
  const apikey = headers.get("apikey");
  if (!authorization || !apikey) return "signed-out";
  const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/members?select=id&limit=1`, { headers: { authorization, apikey } });
  if (response.status === 401) return "signed-out";
  if (!response.ok) throw new Error(`the database answered ${response.status}`);
  const members: readonly unknown[] = await response.json();
  return members.length > 0 ? "member" : "no-household";
}
