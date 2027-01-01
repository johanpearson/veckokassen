import { expect, test } from "vitest";
import { type Phone, sendNotices, type StoreWithOffers } from "./send-notices.ts";

const offer = (ware: string, more = {}) => ({ ware, name: ware, brand: null, amount: 1, unit: "kg", price: 40, memberPrice: null, multiPrice: null, multiCount: null, memberMultiPrice: null, memberMultiCount: null, offerPrice: 30, normalPrice: 40, offerLabel: null, isTold: false, ...more });
const ica = (...offers: StoreWithOffers["offers"]): StoreWithOffers => ({ chain: "ica", name: "ICA Exempel", hasCard: false, offers });
const phone = (id: string, stores: readonly StoreWithOffers[] = [ica(offer("kaffe"))]): Phone => ({ endpoint: `https://fcm.googleapis.com/${id}`, p256dh: "p", auth: "a", stores });
const idOf = ({ endpoint }: Pick<Phone, "endpoint">) => endpoint.split("/").at(-1);

async function run(phones: readonly Phone[], { isKeyMissing = false, outcomes = {} }: { isKeyMissing?: boolean; outcomes?: Record<string, "gone" | "broken"> } = {}) {
  const steps: string[] = [];
  const texts: string[] = [];
  const response = await sendNotices({
    send: isKeyMissing
      ? undefined
      : async (to, text) => {
          const outcome = outcomes[idOf(to) ?? ""];
          if (outcome === "broken") throw new Error("the service answered 503");
          steps.push(`send ${idOf(to)}`);
          texts.push(JSON.parse(text).body);
          return outcome ?? "sent";
        },
    database: {
      phonesToTell: async () => phones,
      saveTold: async (endpoint) => void steps.push(`told ${idOf({ endpoint })}`),
      removePhone: async (endpoint) => void steps.push(`remove ${idOf({ endpoint })}`),
    },
  });
  return { answer: { status: response.status, ...(await response.json()) }, steps, texts };
}

test("BR-18-B alla nedsatta varor samlas i en notis, med bara varor och butik", async () => {
  const lidl: StoreWithOffers = { chain: "lidl", name: "Exempelvägen 1", hasCard: false, offers: [offer("smör")] };
  const { answer, steps, texts } = await run([phone("anna", [ica(offer("blöjor"), offer("kaffe")), lidl])]);
  expect(steps).toEqual(["send anna", "told anna"]);
  expect(texts).toEqual(["ICA Exempel: blöjor, kaffe\nLidl Exempelvägen 1: smör"]);
  // The answer ends up in a public log, so it has no wares, stores or phones.
  expect(answer).toEqual({ status: 200, sent: 1, removed: 0, failed: 0 });
});

test.each<[string, StoreWithOffers]>([
  ["inget är nedsatt", ica()],
  ["personen redan vet om kampanjen", ica(offer("kaffe", { isTold: true }))],
  ["kampanjen kräver ett kort som hushållet inte har", ica(offer("kaffe", { offerPrice: 40, memberPrice: 30 }))],
  ["en dyrare kampanj på samma vara är ny", ica(offer("kaffe", { isTold: true }), offer("kaffe", { price: 35, offerPrice: 35 }))],
  ["en annan sort har samma pris", ica(offer("kaffe"), offer("kaffe", { isTold: true }))],
])("BR-18-B ingen notis när %s, men den räknas som känd", async (_, store) => {
  expect((await run([phone("anna", [store])])).steps).toEqual(["told anna"]);
});

test("BR-18-B bara det nya står i notisen", async () => {
  expect((await run([phone("anna", [ica(offer("blöjor", { isTold: true }), offer("kaffe"))])])).texts).toEqual(["ICA Exempel: kaffe"]);
});

test("BR-18-B en billigare kampanj på en vara som redan är nedsatt är ny", async () => {
  expect((await run([phone("anna", [ica(offer("kaffe", { isTold: true }), offer("kaffe", { price: 20, offerPrice: 20 }))])])).texts).toEqual(["ICA Exempel: kaffe"]);
});

test("BR-18-B en mobil som inte tar emot tas bort, och ett fel stoppar inte de andra", async () => {
  const { answer, steps } = await run([phone("borta"), phone("trasig"), phone("anna")], { outcomes: { borta: "gone", trasig: "broken" } });
  // The broken one is not told, so it gets the same offers the next time.
  expect(steps).toEqual(["send borta", "remove borta", "send anna", "told anna"]);
  expect(answer).toEqual({ status: 502, sent: 1, removed: 1, failed: 1, problem: "failed" });
});

test("BR-18-B utan nyckel blir jobbet rött bara om någon har slagit på notiser", async () => {
  expect((await run([], { isKeyMissing: true })).answer).toEqual({ status: 200, sent: 0, removed: 0, failed: 0 });
  expect(await run([phone("anna")], { isKeyMissing: true })).toEqual({ answer: { status: 502, problem: "noKey" }, steps: [], texts: [] });
});

test("BR-18-B många varor med långa namn ryms i en notis", async () => {
  const { texts } = await run([phone("anna", [ica(...Array.from({ length: 30 }, (_, index) => offer(`${index} ${"å".repeat(190)}`)))])]);
  // The services take 4096 bytes, encrypted.
  expect(Buffer.byteLength(texts[0] ?? "")).toBeLessThan(3500);
  expect(texts[0]).toMatch(/…$/);
});
