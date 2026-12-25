import { inShape, isNoteWord } from "./ingredient-preparation.ts";
import { words } from "./ingredient-words.ts";

const size = /^(?:ca |à |a |totalt )*(?:\d+\/\d+|\d+(?:[.,]\d+)?(?:-\d+)?) ?(?:ml|cl|dl|l|g|hg|kg|cm)(?: ?(?:\/|per )?(?:st|styck))?(?: |$)/u;
const share = /^(?:max |högst )?\d+(?:,\d+)? %(?: fett)?$/u;
const frozen = /^(?:djup)?frysta?$/u;

const partUsed = /^(?:juicen|saften|skalet|zesten) av$/u;

const commentStarts = words("se gärna helst t t.ex. tex exempelvis till på i med utan från enligt tillagad tillagat tillagade den det de");

/**
 * detail: says nothing about what to buy, as in "finhackad", "i bitar" or "ca 400 g".
 * comment: can be kept as it is, as in "gärna mandel".
 * unclear: may be one more ingredient, as in "dill".
 */
export function noteKind(note: string): "detail" | "comment" | "unclear" {
  if (share.test(note) || partUsed.test(note)) return "detail";
  if (frozen.test(note)) return "comment";
  const rest = note.replace(size, "").replace(inShape, "").split(" ").filter(Boolean);
  if (rest.every(isNoteWord)) return "detail";
  // "delad på mitten" is a comment, but "hackade mandlar" may be one more ingredient.
  const afterWork = rest.slice(rest.findIndex((word) => !isNoteWord(word)));
  return [rest, afterWork].some(startsComment) ? "comment" : "unclear";
}

const startsComment = ([first = "", ...others]: readonly string[]) => others.length > 0 && commentStarts.has(first);
