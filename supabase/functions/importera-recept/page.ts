import { isPublicAddress } from "./address.ts";
import { type HttpResponse, readResponse } from "./http.ts";
import { readLink } from "./link.ts";

export interface Connection {
  readonly send: (bytes: Uint8Array) => Promise<void>;
  readonly received: () => AsyncIterable<Uint8Array>;
  readonly close: () => void;
}

/** What the function needs from the network. The tests have their own. */
export interface Network {
  /** IPv4 only. We never connect over IPv6, so there are fewer kinds of internal addresses to stop. */
  readonly addressesOf: (hostname: string) => Promise<readonly string[]>;
  /** Connects with TLS to exactly this address, and checks that the certificate belongs to the name. */
  readonly connect: (to: { readonly address: string; readonly hostname: string }) => Promise<Connection>;
}

export type FetchedPage =
  | { readonly kind: "page"; readonly html: string; readonly url: string }
  | { readonly kind: "invalid-link" }
  | { readonly kind: "unreachable" };

const unreachable: FetchedPage = { kind: "unreachable" };
const maxBytes = 3_000_000;
const maxRedirects = 5;

export async function fetchPage(link: string, network: Network): Promise<FetchedPage> {
  const url = readLink(link);
  return url ? follow(url, network, maxRedirects).catch(() => unreachable) : { kind: "invalid-link" };
}

/** Every address is checked again after each redirect. */
async function follow(url: URL, network: Network, redirectsLeft: number): Promise<FetchedPage> {
  const response = await ask(url, network);
  if (response.status === 200) return { kind: "page", html: response.body, url: url.href };
  const next = redirectFrom(url, response);
  return next && redirectsLeft > 0 ? follow(next, network, redirectsLeft - 1) : unreachable;
}

const redirectFrom = (url: URL, { status, headers }: HttpResponse) =>
  [301, 302, 303, 307, 308].includes(status) ? readLink(fromBytes(headers.get("location") ?? ""), url) : undefined;

/** Some sites write å, ä and ö in the address as they are. */
const fromBytes = (written: string) => new TextDecoder().decode(Uint8Array.from(written, (character) => character.charCodeAt(0)));

/** Throws when there is no whole answer from a public address. */
async function ask(url: URL, network: Network): Promise<HttpResponse> {
  const addresses = await network.addressesOf(url.hostname);
  const [address] = addresses;
  if (!address || !addresses.every(isPublicAddress)) throw new Error("not a public address");
  // The checked address and not the name, because the name could have another address the next time it is looked up.
  const connection = await network.connect({ address, hostname: url.hostname });
  try {
    await connection.send(new TextEncoder().encode(requestFor(url)));
    return await readResponse(connection.received(), maxBytes);
  } finally {
    connection.close();
  }
}

const requestFor = (url: URL) =>
  [
    `GET ${url.pathname}${url.search} HTTP/1.1`,
    `Host: ${url.hostname}`,
    "User-Agent: Veckokassen/1.0 (one recipe, asked for by a person)",
    "Accept: text/html",
    "Accept-Language: sv",
    "Accept-Encoding: identity",
    "Connection: close",
    "\r\n",
  ].join("\r\n");
