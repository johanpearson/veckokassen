// Three decimals would be a thousand: "1.000 g".
const number = String.raw`\d+ \d+/\d+|\d+/\d+|\d+(?:[.,]\d{1,2})?`;
const amount = new RegExp(String.raw`^(?:(?:ca|cirka|ungefär) )?(${number})(?:(?: ?- ?| till )(${number}))?(?![\d/.,])`, "u");

interface FoundAmount {
  readonly kind: "found";
  readonly value: number;
  readonly rest: string;
}

/** Reads the amount that starts the row. A range gives its highest number, so that there is enough food. */
export function readAmount(row: string): FoundAmount | { readonly kind: "none" | "unclear" } {
  const match = amount.exec(row);
  if (!match) return { kind: "none" };
  const [found, ...range] = match;
  const values = range.filter((end) => end !== undefined).map(toNumber);
  return isAmount(values) ? { kind: "found", value: Math.max(...values), rest: row.slice(found.length).trim() } : { kind: "unclear" };
}

function isAmount([low = 0, high]: readonly number[]): boolean {
  return low > 0 && (high === undefined ? Number.isFinite(low) : low < high);
}

const toNumber = (digits: string) => digits.split(" ").reduce((sum, part) => sum + (part.includes("/") ? toFraction(part) : Number(part.replace(",", "."))), 0);

/** NaN for "11/2", which is "1 1/2" without its space. */
function toFraction(part: string): number {
  const [top = NaN, bottom = NaN] = part.split("/").map(Number);
  return top < bottom ? top / bottom : NaN;
}
