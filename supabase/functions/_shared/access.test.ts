import { afterEach, expect, test, vi } from "vitest";
import { accessOf } from "./access.ts";

afterEach(() => vi.unstubAllGlobals());

const askWith = (answer: Response) => {
  vi.stubGlobal("Deno", { env: { get: () => "https://projekt.example" } });
  vi.stubGlobal("fetch", async () => answer);
  return accessOf(new Request("https://projekt.example", { headers: { authorization: "Bearer x", apikey: "y" } }));
};

test("BR-11-B ett fel i databasen är inte samma sak som att vara utloggad", async () => {
  expect(await askWith(new Response(null, { status: 401 }))).toBe("signed-out");
  expect(await askWith(Response.json([]))).toBe("no-household");
  expect(await askWith(Response.json([{ id: 1 }]))).toBe("member");
  await expect(askWith(new Response(null, { status: 503 }))).rejects.toThrow("503");
});
