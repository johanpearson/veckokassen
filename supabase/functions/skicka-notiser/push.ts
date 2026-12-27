import { base64url } from "./base64url.ts";
import { encrypted, type PhoneKeys } from "./encrypted.ts";

/** What a browser gives us for one phone, see public.phones. */
export interface Subscription extends PhoneKeys {
  readonly endpoint: string;
}

interface Surroundings {
  /** The private key as JSON, see docs/SETUP.md. */
  readonly key: string;
  readonly fetch: (request: Request) => Promise<Response>;
}

const { subtle } = crypto;
const encoder = new TextEncoder();
const signing = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
const asPart = (part: object) => base64url.write(encoder.encode(JSON.stringify(part)));

// The services want to know who sends.
const sender = "https://johanpearson.github.io/veckokassen/";
const hoursToSign = 12;
/** Until the next fetch. After that the phone gets newer offers instead. */
const secondsToWait = 3 * 24 * 60 * 60;

/** Says that it is us, as RFC 8292 says. */
async function authorizationFor({ endpoint }: Subscription, { key }: Surroundings): Promise<string> {
  const jwk: { readonly x: string; readonly y: string } = JSON.parse(key);
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + hoursToSign * 60 * 60, sub: sender };
  const token = `${asPart({ typ: "JWT", alg: "ES256" })}.${asPart(claims)}`;
  const signature = await subtle.sign(signing, await subtle.importKey("jwk", jwk, signing, false, ["sign"]), encoder.encode(token));
  const publicKey = Uint8Array.of(4, ...base64url.read(jwk.x), ...base64url.read(jwk.y));
  return `vapid t=${token}.${base64url.write(new Uint8Array(signature))}, k=${base64url.write(publicKey)}`;
}

/** "gone" when the phone has stopped listening. Everything else that goes wrong throws. */
export async function send(phone: Subscription, text: string, surroundings: Surroundings): Promise<"sent" | "gone"> {
  const response = await surroundings.fetch(
    new Request(phone.endpoint, {
      method: "POST",
      headers: { authorization: await authorizationFor(phone, surroundings), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: String(secondsToWait) },
      body: await encrypted(text, phone),
      // The address is checked in the database, and must not lead anywhere else.
      redirect: "error",
    }),
  );
  if (response.status === 404 || response.status === 410) return "gone";
  if (!response.ok) throw new Error(`the service answered ${response.status}`);
  return "sent";
}
