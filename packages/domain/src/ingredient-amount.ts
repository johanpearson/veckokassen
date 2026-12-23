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

function isAmount([low = 0, high = Infinity]: readonly number[]): boolean {
  const positive = low > 0 && Number.isFinite(low);
  return positive && low < high;
}

const toNumber = (digits: string) =>
  digits.split(" ").reduce((sum, part) => {
    const [top = "", bottom = "1"] = part.replace(",", ".").split("/");
    return sum + Number(top) / Number(bottom);
  }, 0);
