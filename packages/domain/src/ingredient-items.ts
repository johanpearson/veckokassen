import { isNoteWord, isPreparation, manners } from "./ingredient-preparation.ts";
import { clearlySeparate, isFood, isName, isPiece } from "./ingredient-name.ts";
import { describing, type Unit } from "./ingredient-words.ts";

export interface Items {
  readonly items: readonly string[];
  /** "one" when the items are alternatives, as in "smör eller margarin". */
  readonly pick: "all" | "one";
}

const describingWord = `(${[...describing].join("|")})`;
/** "gul eller röd lök" is "gul lök eller röd lök". */
const sharedWord = new RegExp(`^${describingWord} eller ${describingWord} ((?:(?! eller ).)+)$`, "u");

/** "ris- eller äggnudlar" is "risnudlar eller äggnudlar". "smör- eller rapsolja" is not two oils. */
const sharedEnding = /(\p{L}+)- eller (\p{L}+)(nudlar|nötter|färs|filé|filéer|buljong|fond|mjölk|grädde|vinäger|olja)(?= |$)/gu;
const withWholeWords = (row: string) => row.replace(sharedEnding, (written, first, second, ending) => (isFood(first) ? written : `${first}${ending} eller ${second}${ending}`));

/** The names in what is left of a row, or undefined when one of them is not a clear name. */
export function readItems(text: string, unit: Unit | null): Items | undefined {
  const row = withWholeWords(text.replaceAll("/", " eller ")).replaceAll("&", " och ").replace(/ +/gu, " ").replace(sharedWord, "$1 $3 eller $2 $3");
  const pick = row.includes(" eller ") ? "one" : "all";
  const words = row.split(pick === "one" ? " eller " : " och ").map((name) => name.split(" "));
  // "1 burk hackade tomater" is a product of its own.
  const names = unit === "burk" || unit === "förpackning" ? words : words.map(withoutPreparation);
  const clear = names.every(unit === "st" ? isPiece : isName) && clearlySeparate(names);
  return clear ? { items: names.map((name) => name.join(" ")), pick } : undefined;
}

function withoutPreparation(words: readonly string[]): readonly string[] {
  const end = words.findLastIndex((word) => !isNoteWord(word)) + 1;
  // "2 dl saft" has nothing else to keep.
  const named = end === 0 ? words : words.slice(0, end);
  return named.filter((word, index) => !isPreparation(word) && !(manners.has(word) && isPreparation(named[index + 1] ?? "")));
}
