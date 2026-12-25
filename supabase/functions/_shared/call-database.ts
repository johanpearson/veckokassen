export interface Caller {
  readonly request: Request;
  readonly supabaseUrl: string | undefined;
}

const signedInAs = ({ headers }: Request) => ({ authorization: headers.get("authorization") ?? "", apikey: headers.get("apikey") ?? "" });

/** Asks as the caller, so the same rules decide here as in the rest of the app. The functions have no key of their own to the database. */
export async function callDatabase({ request, supabaseUrl }: Caller, path: string, body?: object) {
  const response = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: { ...signedInAs(request), "content-type": "application/json" },
    ...(body && { method: "POST", body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`the database answered ${response.status}`);
  return response.status === 204 ? undefined : response.json();
}
