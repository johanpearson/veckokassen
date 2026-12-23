import { isPreparation, manners } from "./ingredient-preparation";
import { describing, mayDescribe, notInName } from "./ingredient-words";

export interface Items {
  readonly items: readonly [string, ...string[]];
  /** "one" when the items are alternatives, as in "smör eller margarin". */
  readonly pick: "all" | "one";
}

const describingWord = `(${[...describing].join("|")})`;
/** "gul eller röd lök" is "gul lök eller röd lök". */
const sharedWord = new RegExp(`^${describingWord} eller ${describingWord} (.+)$`, "u");

/** The names in what is left of a row, or undefined when one of them is not a clear name. */
export function readItems(text: string, { packed }: { readonly packed: boolean }): Items | undefined {
  const row = text.replaceAll("/", " eller ").replaceAll("&", " och ").replace(/ +/gu, " ").replace(sharedWord, "$1 $3 eller $2 $3");
  const pick = row.includes(" eller ") ? "one" : "all";
  const words = row.split(pick === "one" ? " eller " : " och ").map((name) => name.split(" "));
  // "1 burk hackade tomater" is a product of its own.
  const names = packed ? words : words.map(withoutPreparation);
  if (!names.every(isName) || mayShareWord(words, names)) return undefined;
  const [first = "", ...others] = names.map((name) => name.join(" "));
  return { items: [first, ...others], pick };
}

/** Without a vowel it is an abbreviation, maybe of a unit: "brk". */
const isWord = /^(?=.*[aeiouyåäöéèêëàáüíóæø])\p{L}+(?:['’-]\p{L}+)*$/u;

type Words = readonly string[];

/** In "gravad eller rökt lax" the first word is no ingredient. A single word before a longer name may be the same thing. */
function mayShareWord([written = []]: readonly Words[], [first = [], ...others]: readonly Words[]): boolean {
  if (others.length === 0 || first.length > 1) return false;
  return written.slice(0, 1).some(mayDescribe) || others.some((name) => name.length > 1);
}

const withoutPreparation = (words: Words): Words =>
  words.filter((word, index) => !isPreparation(word) && !(manners.has(word) && isPreparation(words[index + 1] ?? "")));

function isName(words: Words): boolean {
  const name = words.join(" ").replace(/ \d+(?:,\d+)? %$/u, "");
  // "grytbitar av nöt" is a name, "av marinaden" is not.
  return name.split(/ (?:av )?/u).every((word) => isWord.test(word) && !notInName.has(word));
}
