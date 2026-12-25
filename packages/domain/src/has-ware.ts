import { cuts } from "./cuts.ts";
import { productFor } from "./products.ts";
import { wordsIn } from "./words-in.ts";

const endings = "orna arna erna ena or ar er en et an na ern a e".split(" ");
/** "äpplen" and "avokador", but not "champinjon". */
const shortEnding = /(?<=[aeiouyåäö])[nrt]$/u;

/** A word without each ending that it may have: "champinjoner" to "champinjon", "dadel" and "dadlar" to "dadl". Some are no words, which does no harm. */
type Stems = readonly string[];

function stemsOf(word: string): Stems {
  const singular = word.replace(/ötter(?:na)?$/u, "öt").replace(/rot$/u, "röt");
  const shorter = endings.filter((ending) => singular.endsWith(ending)).map((ending) => singular.slice(0, -ending.length));
  const stems = [singular, singular.replace(shortEnding, ""), ...shorter];
  return [word, ...stems, ...stems.map((stem) => stem.replace(/e([lrn])$/u, "$1"))].filter((stem) => stem === word || stem.length > 2);
}

/** "röda lökar" is "rödlök". */
const stemsIn = (text: string): readonly Stems[] => wordsIn(productFor(text.trim().toLowerCase())?.name ?? text).map(stemsOf);

/** "laxfilé" is lax and "vitlöksklyftor" are vitlök. "nötfärs" is no nut. */
const part = new RegExp(`(?<!^nöt)(?:s?(?:lår|bröst|inner|klyft(?:a|or)|${cuts}))+$`, "u");
const withoutPart = (text: string) =>
  wordsIn(text)
    .map((word) => word.replace(part, "") || word)
    .join(" ");

const isSameWord = (one: Stems, other: Stems = []) => one.some((stem) => other.includes(stem));

/** Whether the text has the ware, also in another form. Only whole words, since "ris" is not in "gris". */
export function hasWare({ text, ware }: { readonly text: string; readonly ware: string }): boolean {
  const wanted = stemsIn(ware);
  const isIn = (words: readonly Stems[]) => words.some((_, start) => wanted.every((word, index) => isSameWord(word, words[start + index])));
  return wanted.length > 0 && [text, withoutPart(text)].some((each) => isIn(stemsIn(each)));
}
