/** Asks the database as the caller, so the same rules decide here as in the rest of the app. This function has no key of its own. */
export async function accessOf({ headers }: Request) {
  const authorization = headers.get("authorization");
  const apikey = headers.get("apikey");
  if (!authorization || !apikey) return "signed-out";
  const response = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/members?select=id&limit=1`, { headers: { authorization, apikey } });
  if (!response.ok) return "signed-out";
  const members: readonly unknown[] = await response.json();
  return members.length > 0 ? "member" : "no-household";
}
