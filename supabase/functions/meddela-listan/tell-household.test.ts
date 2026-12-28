import { expect, test } from "vitest";
import type { Access } from "../_shared/access.ts";
import { type Claim, type HouseholdPhone, tellHousehold } from "./tell-household.ts";

const listId = "dddddddd-0000-0000-0000-00000000000a";
const ali = "aaaaaaaa-0000-0000-0000-000000000002";
const adam = "aaaaaaaa-0000-0000-0000-000000000003";
const phone = (name: string, member_id: string): HouseholdPhone => ({ endpoint: `https://fcm.googleapis.com/${name}`, p256dh: "p", auth: "a", member_id });

interface Situation {
  access?: Access;
  isKeyMissing?: boolean;
  claim?: Claim;
  phones?: readonly HouseholdPhone[];
  /** By the name of the phone. */
  outcomes?: Record<string, "gone" | "broken">;
}

async function run(body: unknown, { access = "member", isKeyMissing = false, claim = { id: "n", from: "Johan", list: null }, phones = [phone("ali", ali)], outcomes = {} }: Situation = {}) {
  const steps: string[] = [];
  const notices: unknown[] = [];
  const request = new Request("https://projekt.example", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
  const response = await tellHousehold(request, {
    accessOf: async () => access,
    claim: async (list, member) => (steps.push(`claim ${list} ${member}`), claim),
    phonesFor: async () => phones,
    removePhone: async (endpoint) => void steps.push(`remove ${endpoint.split("/").at(-1)}`),
    send: isKeyMissing
      ? undefined
      : async ({ endpoint }, text) => {
          const outcome = outcomes[endpoint.split("/").at(-1) ?? ""];
          if (outcome === "broken") throw new Error("the service answered 503");
          notices.push(JSON.parse(text));
          return outcome ?? "sent";
        },
  });
  return { status: response.status, answer: response.body && (await response.json()), steps, notices };
}
const toEveryone = { listId: null, memberId: null, text: "Nytt: mjölk, kaffe" };

test("BR-22-B notisen säger vem som har ändrat vilken lista, och texten följer med", async () => {
  const { status, answer, steps, notices } = await run({ ...toEveryone, text: "  Nytt: mjölk, kaffe\n" });
  expect({ status, answer }).toEqual({ status: 200, answer: { reached: [ali] } });
  expect(steps).toEqual(["claim null null"]);
  expect(notices).toEqual([{ title: "Johan har ändrat Mat", body: "Nytt: mjölk, kaffe", listId: null }]);
});

test("BR-22-B, BR-22-C notisen vet vilken lista den gäller, och går att skicka till bara en person", async () => {
  const { steps, notices } = await run({ listId, memberId: ali, text: "Nytt: plåster" }, { claim: { id: "n", from: null, list: "Apoteket" } });
  expect(steps).toEqual([`claim ${listId} ${ali}`]);
  // Without a name in the profile.
  expect(notices).toEqual([{ title: "Någon i hushållet har ändrat Apoteket", body: "Nytt: plåster", listId }]);
});

test("BR-22-B svaret säger vilka som nåddes på minst en mobil, och ett fel stoppar inte de andra", async () => {
  const phones = [phone("borta", ali), phone("trasig", ali), phone("ali", ali), phone("ali-2", ali), phone("adam", adam)];
  const { answer, steps } = await run(toEveryone, { phones, outcomes: { borta: "gone", trasig: "broken", adam: "gone" } });
  expect(answer).toEqual({ reached: [ali] });
  expect(steps).toEqual(["claim null null", "remove borta", "remove adam"]);
});

test("BR-22-E når notisen ingen säger svaret det", async () => {
  expect((await run(toEveryone, { phones: [] })).answer).toEqual({ reached: [] });
  expect((await run(toEveryone, { outcomes: { ali: "broken" } })).answer).toEqual({ problem: "failed" });
});

test("BR-22-E när gränsen är nådd skickas inget", async () => {
  expect(await run(toEveryone, { claim: { problem: "tooMany" } })).toMatchObject({ status: 200, answer: { problem: "tooMany" }, notices: [] });
});

test("BR-22-B utan vår nyckel räknas inget utskick", async () => {
  expect(await run(toEveryone, { isKeyMissing: true })).toMatchObject({ status: 200, answer: { problem: "noKey" }, steps: [] });
});

test.each([
  ["inte är JSON", "{"],
  ["är null", "null"],
  ["har tom text", { ...toEveryone, text: " \n" }],
  ["har för lång text", { ...toEveryone, text: "a".repeat(301) }],
  ["saknar mottagare", { listId: null, text: "Nytt: mjölk" }],
  ["har en mottagare som inte är ett id", { ...toEveryone, memberId: "alla" }],
  ["saknar lista", { memberId: null, text: "Nytt: mjölk" }],
])("BR-22-B en fråga som %s nekas", async (_, body) => {
  expect(await run(body)).toEqual({ status: 400, answer: null, steps: [], notices: [] });
});

test("BR-22-B 300 tecken går bra", async () => {
  expect((await run({ ...toEveryone, text: "å".repeat(300) })).status).toBe(200);
});

test.each<[number, Situation]>([
  [401, { access: "signed-out" }],
  [403, { access: "no-household" }],
  [403, { claim: { problem: "unknown" } }],
])("BR-8-C svaret är %i för den som inte får skicka", async (status, situation) => {
  expect(await run(toEveryone, situation)).toMatchObject({ status, notices: [] });
});
