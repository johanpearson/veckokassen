import { isNoteWord } from "./ingredient-preparation.ts";
import { mayDescribe, pantry, words } from "./ingredient-words.ts";

// shortcut: written by hand from rows we have seen, replace with the list of ingredients when stage 2 has one.
/** Put on top or beside, so recipes often leave out how much. None of them is likely to be a heading. */
const toppings = words("koriander bladpersilja persilja dill gräslök basilika timjan rosmarin oregano mynta dragon körvel krasse parmesan parmesanost pinjenötter sesamfrön gräddfil naanbröd pitabröd korianderblad chiliflakes sriracha limeklyftor citronklyftor");
/** Can also be the heading above how to make it, as in "Pesto". Headings start with a capital letter. */
const mayBeMade = /(?:bröd|sallad|majonnäs|pesto|tzatziki|aioli)$/u;
const chiliOil = /^(?:crispy )?chili (?:oil|crisp)$/u;
const sides = words("ris basmatiris jasminris fullkornsris potatis pasta spaghetti nudlar bulgur couscous quinoa matvete");

interface NamedRow {
  readonly items: readonly string[];
  readonly startsAsHeading: boolean;
}

/** Whether the row can be complete without an amount. Meat without one has lost it, or is a heading. */
export function isFineWithoutAmount({ items, startsAsHeading }: NamedRow): boolean {
  const names = items.map((item) => item.split(" "));
  const isCooked = /^(?:ny)?kokta? /u.test(items[0] ?? "");
  const mayEnd = (word: string) => pantry.has(word) || toppings.has(word) || (isCooked && sides.has(word)) || (!startsAsHeading && mayBeMade.test(word));
  return names.every((name) => chiliOil.test(name.join(" ")) || mayEnd(name.at(-1) ?? "") && name.slice(0, -1).every(describes));
}

const describes = (word: string) => /^(?:neutral|mild|osalta[dt])$/u.test(word) || (!/(?:sall|chokl|marmel|marin|remoul)ad$/u.test(word) && (mayDescribe(word) || isNoteWord(word)));
