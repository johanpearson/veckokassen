import { createPublicKey, verify } from "node:crypto";
import { expect, test } from "vitest";
import { encrypted } from "./encrypted.ts";
import { send } from "./push.ts";

// The example in RFC 8291, appendix A.
const phone = { endpoint: "https://fcm.googleapis.com/fcm/send/exempel", p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" };
const sender = { public: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8", private: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", salt: "DGv6ra1nlYgDCS1FRnbzlw" };
const answer = "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN";

/** Both halves of a key on the curve that browsers use, from the raw public one. */
function jwkOf(publicKey: string, d: string) {
  const bytes = Buffer.from(publicKey, "base64url");
  return { kty: "EC", crv: "P-256", x: bytes.subarray(1, 33).toString("base64url"), y: bytes.subarray(33).toString("base64url"), d };
}
const importOwn = async () => {
  const { d, ...open } = jwkOf(sender.public, sender.private);
  const curve = { name: "ECDH", namedCurve: "P-256" };
  return { publicKey: await crypto.subtle.importKey("jwk", open, curve, true, []), privateKey: await crypto.subtle.importKey("jwk", { ...open, d }, curve, false, ["deriveBits"]) };
};

test("BR-18-B texten krypteras som i exemplet i RFC 8291", async () => {
  const body = await encrypted("When I grow up, I want to be a watermelon", phone, { own: await importOwn(), salt: Buffer.from(sender.salt, "base64url") });
  expect(Buffer.from(body).toString("base64url")).toBe(answer);
});

async function sendWith(answerTo: () => Response) {
  const key = await crypto.subtle.exportKey("jwk", (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"])).privateKey);
  const asked: Request[] = [];
  const outcome = await send(phone, "Kaffe", { key: JSON.stringify(key), secondsToWait: 3600, fetch: async (request) => (asked.push(request), answerTo()) });
  return { outcome, key, asked };
}

test("BR-18-B anropet är signerat med vår nyckel och gäller bara mobilens egen tjänst", async () => {
  const { outcome, key, asked: [request] } = await sendWith(() => new Response(null, { status: 201 }));
  expect(outcome).toBe("sent");
  expect(request).toMatchObject({ url: phone.endpoint, method: "POST", redirect: "error" });
  expect(request?.headers.get("content-encoding")).toBe("aes128gcm");
  expect(request?.headers.get("ttl")).toBe("3600");
  const [, head, claims, signature = "", shared = ""] = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(request?.headers.get("authorization") ?? "") ?? [];
  const { d: _, ...open } = key;
  expect(verify("sha256", Buffer.from(`${head}.${claims}`), { key: createPublicKey({ key: { ...open }, format: "jwk" }), dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url"))).toBe(true);
  expect(jwkOf(shared, "")).toMatchObject({ x: key.x, y: key.y });
  const { aud, exp, sub } = JSON.parse(Buffer.from(claims ?? "", "base64url").toString());
  expect(aud).toBe("https://fcm.googleapis.com");
  expect(sub).toMatch(/^https:/);
  // The services refuse more than a day.
  expect(exp - Date.now() / 1000).toBeGreaterThan(3600);
  expect(exp - Date.now() / 1000).toBeLessThan(86_400);
  // The text is not readable on the way.
  expect(await request?.text()).not.toContain("Kaffe");
});

test.each([
  [404, "gone"],
  [410, "gone"],
])("BR-18-B svaret %i betyder att mobilen inte längre tar emot", async (status, outcome) => {
  expect((await sendWith(() => new Response(null, { status }))).outcome).toBe(outcome);
});

test("BR-18-B andra svar är fel, och mobilen kan fungera nästa gång", async () => {
  await expect(sendWith(() => new Response(null, { status: 503 }))).rejects.toThrow("503");
});
