import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import { type Unit, unitFor } from "./ingredient-words.ts";

export interface Price {
  /** The smallest that the shop sells. */
  readonly pack: Quantity;
  readonly kronor: number;
  /** How many packages one of each unit is. Only the units that someone has given a value for. */
  readonly packsPer: ReadonlyMap<Unit, number>;
}

const layout = /^(?<name>[^|]+?)\s*\|\s*(?<size>[^|]+?)\s*\|\s*(?<kronor>[1-9]\d*) kr(?:\s*\|\s*(?<conversions>[^|]+))?$/u;

/** Reads the lines of prices.ts. Anything it does not understand stops everything, so that a slip is put right before anyone sees it. */
export function readPrices(text: string): ReadonlyMap<string, Price> {
  const prices = new Map<string, Price>();
  for (const line of text.trim().split("\n").map((each) => each.trim())) {
    const { name = "", size = "", kronor, conversions } = layout.exec(line)?.groups ?? {};
    if (prices.has(name)) throw new Error(`Has a price already: ${line}`);
    try {
      const pack = readQuantity(size);
      prices.set(name, { pack, kronor: Number(kronor), packsPer: readConversions(pack, conversions) });
    } catch (cause) {
      throw new Error(`Wrong price: ${line}`, { cause });
    }
  }
  return prices;
}

/** "1 st = 100 g, 1 dl = 60 g" */
function readConversions(pack: Quantity, text: string | undefined): Price["packsPer"] {
  const base = inBaseUnit(pack);
  const packsPer = new Map([[base.unit, 1 / base.amount]]);
  for (const conversion of text?.split(", ") ?? []) {
    const [from, to] = readConversion(conversion);
    if (to.unit !== base.unit) throw new Error(`Not to the measure of the package: ${conversion}`);
    if (packsPer.has(from.unit)) throw new Error(`Has a conversion already: ${conversion}`);
    packsPer.set(from.unit, to.amount / base.amount / from.amount);
  }
  return packsPer;
}

function readConversion(text: string): readonly [from: Quantity, to: Quantity] {
  const [from = "", to = ""] = text.split(" = ");
  return [inBaseUnit(readQuantity(from)), inBaseUnit(readQuantity(to))];
}

/** "1,5 kg" */
function readQuantity(text: string): Quantity {
  const [, digits = "", word] = /^(\d+(?:,\d+)?) (\p{L}+)$/u.exec(text) ?? [];
  const amount = Number(digits.replace(",", "."));
  const unit = unitFor(word);
  if (!unit || amount === 0) throw new Error(`Not an amount: ${text}`);
  return { amount, unit };
}
