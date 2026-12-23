import { parseIngredient } from "./ingredient.ts";

/** Somebody can be allergic to these, so they are never hidden as a heading. */
const food = /(?:filé|filéer|färs|kött|bröst|korv|skinka|bacon|fisk|lax|torsk|räkor|musslor|ost|halloumi|mjölk|grädde|yoghurt|smör|ägg|nötter|mandel|mandlar|frön|mjöl|tofu|bönor|linser|kikärter|jordnötssmör|sojasås)$/iu;
/** A few words that start with a capital letter, without an amount or a list of things. */
const looksLikeHeading = /^\p{Lu}[\p{L}'’-]*(?: [\p{L}'’-]+){0,3}$/u;
const writtenAsHeading = /^[^\d,()]+:$/u;

/** For each row, whether it is a heading such as "Guacamole" above what goes into it. Such a row is nothing to buy. */
export function headingsIn(originals: readonly string[]): readonly boolean[] {
  const rows = originals.map((original) => original.trim());
  const withoutAmount = rows.filter((row) => /^\p{L}[^\d]*$/u.test(row));
  const items = withoutAmount.filter((row) => parseIngredient(row).confident);
  // Only when the page itself shows that it writes ingredients in lower case. On other pages "Tahini" can be either.
  const itemsAreLowerCase = items.length > 0 && items.every((row) => /^\p{Ll}/u.test(row));
  return rows.map((row, index) => {
    const isCandidate = index < rows.length - 1 && !food.test(row.replace(/:$/u, "")) && !parseIngredient(row).confident;
    return isCandidate && (writtenAsHeading.test(row) || (itemsAreLowerCase && looksLikeHeading.test(row)));
  });
}
