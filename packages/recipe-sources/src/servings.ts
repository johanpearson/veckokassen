import { plainText } from "./plain-text.ts";

const range = String.raw`(?<![\d.,/-])(\d{1,3})(?: ?(?:[-–/]|till|to) ?\d{1,3})?`;
const counted = new RegExp(String.raw`${range} ?(?:port(?:ion(?:er)?)?|pers(?:on(?:er)?)?|serv(?:ings?)?)(?!\p{L})`, "iu");
const bare = new RegExp(`^${range}$`, "u");

/** Of a range the lowest number, so that there is enough food. null for "12 bullar", which says nothing about how many it feeds. */
export function readServings(written: readonly unknown[]): number | null {
  const texts = written.map(plainText);
  const found = first(counted, texts);
  // In ["12", "12 bullar"] the number alone counts buns too.
  return Number(found ?? (texts.every((text) => bare.test(text)) ? first(bare, texts) : null)) || null;
}

const first = (pattern: RegExp, texts: readonly string[]) => texts.map((text) => pattern.exec(text)?.[1]).find(Boolean);
