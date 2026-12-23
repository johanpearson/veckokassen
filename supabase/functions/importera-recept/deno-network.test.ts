import { afterEach, expect, test, vi } from "vitest";
import { denoNetwork } from "./deno-network.ts";

afterEach(() => vi.unstubAllGlobals());

const never = () => new Promise<never>(() => {});
const target = { address: "93.184.216.34", hostname: "recept.example" };

test("BR-11-B ansluter till adressen och kontrollerar certifikatet mot namnet", async () => {
  const connect = vi.fn(async () => ({ close: vi.fn() }));
  const startTls = vi.fn(async () => ({ close: vi.fn() }));
  vi.stubGlobal("Deno", { connect, startTls });
  await denoNetwork(new AbortController().signal).connect(target);
  expect(connect).toHaveBeenCalledWith({ hostname: "93.184.216.34", port: 443 });
  expect(startTls).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ hostname: "recept.example" }));
});

test("BR-11-B slutar vänta när tiden är slut, på namnet, anslutningen och svaret", async () => {
  const abort = new AbortController();
  const network = denoNetwork(abort.signal);
  const close = vi.fn();
  vi.stubGlobal("Deno", { resolveDns: never, connect: async () => ({ close: vi.fn() }), startTls: async () => ({ close }) });
  const lookup = network.addressesOf("recept.example");
  await network.connect(target);
  vi.stubGlobal("Deno", { connect: never });
  const connection = network.connect(target);
  abort.abort(new Error("time is up"));
  await expect(lookup).rejects.toThrow("time is up");
  await expect(connection).rejects.toThrow("time is up");
  expect(close).toHaveBeenCalled();
});
