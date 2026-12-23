import { describing, mayDescribe, notInName } from "./ingredient-words.ts";

type Words = readonly string[];

/** Foods that are also the end of longer words, as in "havregrädde". */
const foods =
  "mjölk|grädde|smör|margarin|ost|olja|vin|öl|vatten|buljong|fond|lök|kål|nötter|filé|filéer|färs|kött|bröst|korv|skinka|mjöl|socker|salt|peppar|" +
  "senap|sås|yoghurt|pasta|nudlar|bönor|linser|ärtor|bröd|juice|saft|vinäger|dryck|gryn|kli|rygg|bitar|potatis|potatisar|svamp|tomater|panko|honung|buljongtärning";
const wholeFood = new RegExp(`^(?:${foods})$`, "u");
export const isFood = (word: string) => wholeFood.test(word);
const endsAsFood = new RegExp(`(?:${foods})$`, "u");

/** Without a vowel it is an abbreviation, maybe of a unit: "brk". */
const isWord = /^(?=.*[aeiouyåäöéèêëàáüíóæø])\p{L}+(?:['’-]\p{L}+)*$/u;

export function isName(words: Words): boolean {
  const name = words.join(" ").replace(/ \d+(?:,\d+)? %$/u, "");
  // "grytbitar av nöt" is a name, "av marinaden" is not.
  return name.split(/ (?:av )?/u).every((word) => isWord.test(word) && !notInName.has(word)) && !isUnfinished(words);
}

const joins = /^(?:med|utan|i|på)$/u;

/** "grädde mjölk" has lost the word between, and "potatis med" the word after. */
function isUnfinished([first = "", second = "", ...others]: Words): boolean {
  const last = others.at(-1) ?? second;
  return joins.test(last) || describing.has(last || first) || (isFood(first) && endsAsFood.test(second));
}

/** Something to count. In "2 pack bacon" the first word is a unit that the app does not know. */
export function isPiece(words: Words): boolean {
  const [first = "", ...others] = words;
  const oneThing = others.length === 0 || /^(?:med|utan) (?:ben|skinn|svål|skal|kärnor)$/u.test(others.join(" "));
  return isName(words) && (oneThing || (mayDescribe(first) && isPiece(others)));
}

/** Whether each name can stand on its own. In "gravad eller rökt lax" and "jord- eller hasselnötter" the first one cannot. */
export function clearlySeparate([first = [], ...others]: readonly Words[]): boolean {
  if (others.length === 0) return true;
  if (first.length === 1 && others.some((name) => name.length > 1)) return false;
  // "müsli med nötter eller frön" may be another müsli, or only the seeds.
  if (first.some((word) => joins.test(word))) return false;
  const lastWords = [first, ...others].map((name) => name.at(-1) ?? "");
  return !lastWords.some(mayDescribe) && lastWords.slice(1).every((word, index) => !mayBeShortenedBefore(word, lastWords[index]));
}

function mayBeShortenedBefore(compound: string, word = ""): boolean {
  const longer = compound.length - word.length >= 5 || (endsAsFood.test(compound) && !isFood(compound));
  return longer && !endsAsFood.test(word);
}
