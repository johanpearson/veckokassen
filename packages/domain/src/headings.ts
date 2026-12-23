import { parseIngredient } from "./ingredient.ts";

/** Never something to buy, on any page. */
const alwaysHeading = /^(?:till (?:\p{L}+(?:en|et|orna|arna)|servering|garnering)|servering|serveringsförslag|garnering|tillbehör|topping|fyllning)$/iu;
// shortcut: only dishes we know are made from the rows below, add more when they turn up. Any other name could be something to buy
// that somebody is allergic to, such as "Tahini" or "Worcestershiresås", so it stays unsure.
const madeFromTheRowsBelow = /^(?:guacamole|pico de gallo|(?:tomat|mango|majs|ananas)?salsa|sås|dressing|marinad|deg|smet|glasyr|sallad|råkostsallad|picklad (?:röd)?lök)$/iu;
const endsWithColon = /^[^\d,()]+:$/u;

const isCapitalized = (row: string) => /^\p{Lu}/u.test(row);

/** Whether the page starts its ingredients with a lower case letter, so that a capital letter means something. */
function writesInLowerCase(rows: readonly string[]): boolean {
  const items = rows.filter((row) => /^\p{L}/u.test(row) && parseIngredient(row).confident);
  return items.filter(isCapitalized).length * 2 < items.length;
}

/** For each row, whether it is a heading such as "Guacamole" above what goes into it. Such a row is nothing to buy. */
export function headingsIn(originals: readonly string[]): readonly boolean[] {
  const rows = originals.map((original) => original.trim());
  const isLowerCase = writesInLowerCase(rows);
  const isHeading = (row: string) =>
    endsWithColon.test(row) || (isCapitalized(row) && (alwaysHeading.test(row) || (isLowerCase && madeFromTheRowsBelow.test(row))));
  return rows.map((row, index) => index < rows.length - 1 && isHeading(row));
}
