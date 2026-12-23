import { plainText } from "./plain-text.ts";

export type JsonNode = Readonly<Record<string, unknown>>;

/** Every object in the page's JSON-LD that can be a recipe, in the order they are written. */
export function jsonLdNodes(html: string): readonly JsonNode[] {
  // Grows while it is read. Calling a function for each level would run out of stack on a page made to do that.
  const waiting = [...jsonLdBlocks(html)].map(parse);
  const nodes: JsonNode[] = [];
  for (const value of waiting) {
    if (Array.isArray(value)) for (const part of value) waiting.push(part);
    if (!isNode(value)) continue;
    nodes.push(value);
    waiting.push(value["@graph"], value.mainEntity);
  }
  return nodes;
}

const isNode = (value: unknown): value is JsonNode => typeof value === "object" && value !== null && !Array.isArray(value);

/** Searches forward only. One pattern for the whole block takes minutes on a page made to be slow. */
function* jsonLdBlocks(html: string): Generator<string> {
  const start = /<script\b/gi;
  const end = /<\/script/gi;
  while (start.exec(html)) {
    const open = html.indexOf(">", start.lastIndex);
    end.lastIndex = open;
    const close = open === -1 ? null : end.exec(html);
    if (!close) return;
    // Some servers write the plus sign as an HTML entity.
    if (/application\/ld\+json/i.test(plainText(html.slice(start.lastIndex, open)))) yield html.slice(open + 1, close.index);
    start.lastIndex = close.index;
  }
}

/** A broken block must not stop the others. */
function parse(json: string): unknown {
  try {
    // Some pages put the block in an HTML comment.
    const data = json.slice(json.search(/[[{]/), Math.max(json.lastIndexOf("}"), json.lastIndexOf("]")) + 1);
    // Line breaks inside a text are not allowed in JSON, but are common on real pages.
    return JSON.parse(data.replace(/[\n\r\t]/g, " "));
  } catch {
    return undefined;
  }
}
