import { base64url } from "./base64url.ts";

/** What a browser gives us to encrypt with, see public.phones. */
export interface PhoneKeys {
  /** The phone's public key. */
  readonly p256dh: string;
  /** A secret that only the phone and we have. */
  readonly auth: string;
}

/** New for each notice. Only the test gives its own. */
interface Secrets {
  readonly own: CryptoKeyPair;
  readonly salt: Uint8Array<ArrayBuffer>;
}

const { subtle } = crypto;
const bytesOf = (text: string) => new TextEncoder().encode(text);
const curve = { name: "ECDH", namedCurve: "P-256" };

/** The text as RFC 8291 says, so that only the phone can read it. */
export async function encrypted(text: string, { p256dh, auth }: PhoneKeys, secrets?: Secrets): Promise<Uint8Array<ArrayBuffer>> {
  const own = secrets?.own ?? (await subtle.generateKey(curve, false, ["deriveBits"]));
  const salt = secrets?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const phoneKey = base64url.read(p256dh);
  const ownKey = new Uint8Array(await subtle.exportKey("raw", own.publicKey));
  const shared = await subtle.deriveBits({ name: "ECDH", public: await subtle.importKey("raw", phoneKey, curve, false, []) }, own.privateKey, 256);
  const secret = await derived(shared, base64url.read(auth), Uint8Array.of(...bytesOf("WebPush: info\0"), ...phoneKey, ...ownKey), 32);
  const key = await subtle.importKey("raw", await derived(secret, salt, bytesOf("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const iv = await derived(secret, salt, bytesOf("Content-Encoding: nonce\0"), 12);
  // 2 marks the end of the text.
  const content = await subtle.encrypt({ name: "AES-GCM", iv }, key, bytesOf(`${text}\u0002`));
  // The size of a record, 4096, and of our key.
  return Uint8Array.of(...salt, 0, 0, 16, 0, ownKey.length, ...ownKey, ...new Uint8Array(content));
}

async function derived(from: ArrayBuffer, salt: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, bytes: number): Promise<ArrayBuffer> {
  const key = await subtle.importKey("raw", from, "HKDF", false, ["deriveBits"]);
  return subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8);
}
