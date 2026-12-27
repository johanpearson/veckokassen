import { afterEach, expect, test, vi } from "vitest";
import { usersFor } from "./users.ts";

afterEach(() => vi.unstubAllGlobals());

const supabaseUrl = "https://projekt.example";
const secretKeys = JSON.stringify({ default: "hemlig-nyckel" });
const usersWith = (answer: Response, headers = { authorization: "Bearer x", apikey: "publik" }) => {
  const asked = vi.fn(async (_url: string, _init: RequestInit) => answer);
  vi.stubGlobal("fetch", asked);
  return { asked, ...usersFor({ request: new Request(supabaseUrl, { headers }), supabaseUrl }, secretKeys) };
};

test("BR-19-C personen är den som inloggningstjänsten säger, och frågan ställs utan den hemliga nyckeln", async () => {
  const { asked, caller } = usersWith(Response.json({ id: "a" }));
  expect(await caller()).toEqual({ id: "a" });
  expect(asked.mock.calls[0]?.[1].headers).toEqual({ authorization: "Bearer x", apikey: "publik" });
});

test("BR-19-C ett fel i inloggningstjänsten är inte samma sak som att vara utloggad", async () => {
  expect(await usersWith(Response.json({ error_code: "session_not_found" }, { status: 403 })).caller()).toBe("signed-out");
  expect(await usersWith(Response.json({ error_code: "user_not_found" }, { status: 403 })).caller()).toBe("gone");
  await expect(usersWith(new Response(null, { status: 503 })).caller()).rejects.toThrow("503");
});

test("BR-19-C ett konto som redan är borta är inget fel, men ett nekande är det", async () => {
  await expect(usersWith(new Response(null, { status: 404 })).deleteUser("a")).resolves.toBeUndefined();
  await expect(usersWith(new Response(null, { status: 401 })).deleteUser("a")).rejects.toThrow("401");
});

test("BR-19-C utan nyckel stoppas allt innan något har raderats", () => {
  expect(() => usersFor({ request: new Request(supabaseUrl), supabaseUrl }, undefined)).toThrow("SUPABASE_SECRET_KEYS");
});
