import type { Network } from "./page.ts";

/** Everything stops when the signal says so, also a connection that sends a little at a time. */
export const denoNetwork = (signal: AbortSignal): Network => ({
  addressesOf: (hostname) => orAborted(signal, Deno.resolveDns(hostname, "A")),
  connect: async ({ address, hostname }) => {
    const plain = await orAborted(signal, Deno.connect({ hostname: address, port: 443 }));
    const closePlain = () => close(plain);
    signal.addEventListener("abort", closePlain);
    // The name decides which certificate is accepted.
    const secure = await Deno.startTls(plain, { hostname, alpnProtocols: ["http/1.1"] });
    signal.removeEventListener("abort", closePlain);
    signal.addEventListener("abort", () => close(secure));
    signal.throwIfAborted();
    return {
      send: async (bytes) => {
        const writer = secure.writable.getWriter();
        await writer.write(bytes);
        writer.releaseLock();
      },
      received: () => secure.readable,
      close: () => close(secure),
    };
  },
});

const orAborted = <T>(signal: AbortSignal, answer: Promise<T>): Promise<T> =>
  Promise.race([answer, new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)))]);

/** Closing twice throws in Deno. */
function close(connection: { close: () => void }): void {
  try {
    connection.close();
  } catch {
    // Already closed.
  }
}
