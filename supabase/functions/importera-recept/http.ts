import { readBody } from "./http-body.ts";

export interface HttpResponse {
  readonly status: number;
  readonly headers: Headers;
  readonly body: string;
}

/**
 * Reads the answer to a request that asked the server to close the connection.
 * We read HTTP ourselves because fetch looks up the name again, and then the address could be another than the one we checked.
 * Throws when the answer is too big, cut off or not HTTP.
 */
export async function readResponse(received: AsyncIterable<Uint8Array>, maxBytes: number): Promise<HttpResponse> {
  const answer = await collect(received, maxBytes);
  const [head = ""] = answer.split("\r\n\r\n", 1);
  const [statusLine = "", ...lines] = head.split("\r\n");
  const [, status] = /^HTTP\/1\.[01] (\d{3})\b/.exec(statusLine) ?? [];
  if (!status) throw new Error("not HTTP");
  const headers = readHeaders(lines);
  // Nobody reads the text of a redirect or an error.
  const body = status === "200" ? readBody({ headers, written: answer.slice(head.length + 4) }) : "";
  return { status: Number(status), headers, body };
}

/** One character per byte, so that the lengths in HTTP can be used on it. */
async function collect(received: AsyncIterable<Uint8Array>, maxBytes: number): Promise<string> {
  let answer = "";
  try {
    for await (const part of received) {
      for (const byte of part) answer += String.fromCharCode(byte);
      if (answer.length > maxBytes) break;
    }
  } catch {
    // Some servers close without saying goodbye. readBody notices if something is missing.
  }
  if (answer.length > maxBytes) throw new Error("too big");
  return answer;
}

function readHeaders(lines: readonly string[]): Headers {
  const headers = new Headers();
  for (const line of lines) {
    const [, name, value = ""] = /^([\w-]+):(.*)$/.exec(line) ?? [];
    if (name) headers.append(name, value.trim());
  }
  return headers;
}
