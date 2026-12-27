import { expect, test } from "vitest";
import { deleteAccount, type Surroundings } from "./delete-account.ts";

const caller = "00000000-0000-0000-0000-00000000000a";

/** steps has everything that was done, in order. */
async function run({ person = { id: caller }, left = "left", body = {} }: { person?: Awaited<ReturnType<Surroundings["caller"]>>; left?: Awaited<ReturnType<Surroundings["leaveHousehold"]>>; body?: unknown } = {}) {
  const steps: string[] = [];
  const response = await deleteAccount(new Request("https://projekt.example", { method: "POST", body: JSON.stringify(body) }), {
    caller: async () => person,
    leaveHousehold: async (andDeleteIt) => (steps.push(`leave ${andDeleteIt}`), left),
    deleteUser: async (user) => void steps.push(`delete ${user}`),
  });
  return { status: response.status, answer: await response.text(), steps };
}

test("BR-19-C bara den inloggades eget konto raderas, vad som än står i frågan", async () => {
  expect(await run({ body: { id: "00000000-0000-0000-0000-00000000000b", user_id: "00000000-0000-0000-0000-00000000000b" } })).toEqual({ status: 200, answer: "{}", steps: ["leave false", `delete ${caller}`] });
});

test("BR-19-C utan inloggning raderas inget, och är kontot redan raderat får den som försöker igen samma svar", async () => {
  expect(await run({ person: "signed-out" })).toEqual({ status: 401, answer: "", steps: [] });
  expect(await run({ person: "gone" })).toEqual({ status: 200, answer: "{}", steps: [] });
});

test.each(["owner", "last"] as const)("BR-19-C säger databasen %s är kontot kvar", async (left) => {
  expect(await run({ left })).toEqual({ status: 200, answer: JSON.stringify({ problem: left }), steps: ["leave false"] });
});

test("BR-19-C hushållet raderas bara när personen har sagt ja till det", async () => {
  expect((await run({ body: { andHousehold: true } })).steps[0]).toBe("leave true");
  expect((await run({ body: { andHousehold: "ja" } })).steps[0]).toBe("leave false");
  expect((await run({ body: null })).steps[0]).toBe("leave false");
});
