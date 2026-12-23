export interface WrittenBody {
  readonly headers: Headers;
  /** One character per byte. */
  readonly written: string;
}

/** Throws when something is missing. */
export function readBody({ headers, written }: WrittenBody): string {
  if (!/^(?:identity)?$/i.test(headers.get("content-encoding") ?? "")) throw new Error("compressed, which we did not ask for");
  const isChunked = headers.get("transfer-encoding")?.toLowerCase() === "chunked";
  const whole = isChunked ? [...chunks(written)].join("") : take(written, parseInt(headers.get("content-length") ?? `${written.length}`, 10));
  return decode({ headers, written: whole });
}

function* chunks(written: string): Generator<string> {
  const sizeLine = /([\da-f]{1,8}) *(?:;[^\r\n]*)?\r\n/iy;
  for (let found = sizeLine.exec(written); Number(`0x${found?.[1]}`) !== 0; found = sizeLine.exec(written)) {
    // NaN when the size is missing, and then take throws.
    const chunk = take(written.slice(sizeLine.lastIndex), Number(`0x${found?.[1]}`));
    yield chunk;
    sizeLine.lastIndex += chunk.length + "\r\n".length;
  }
}

function take(written: string, length: number): string {
  if (!(written.length >= length)) throw new Error("cut off");
  return written.slice(0, length);
}

function decode({ headers, written }: WrittenBody): string {
  const bytes = Uint8Array.from(written, (character) => character.charCodeAt(0));
  // Said by the server, or else at the top of the page.
  const [, charset] = /charset=["']?([\w-]+)/i.exec(headers.get("content-type") + written.slice(0, 1024)) ?? [];
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}
