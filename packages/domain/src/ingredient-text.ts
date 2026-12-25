import { noteKind } from "./ingredient-note.ts";
import { asOneProduct } from "./ingredient-products.ts";
import { inShape } from "./ingredient-preparation.ts";
import { forPortions, pantry } from "./ingredient-words.ts";

const fractions: Readonly<Record<string, string>> = { "½": "1/2", "¼": "1/4", "¾": "3/4", "⅓": "1/3", "⅔": "2/3", "⅛": "1/8" };
const numberWords: Readonly<Record<string, string>> = { en: "1", ett: "1", två: "2", tre: "3", fyra: "4", fem: "5", sex: "6", sju: "7", åtta: "8", nio: "9", tio: "10", elva: "11", tolv: "12", femton: "15", tjugo: "20" };

const bitsOf = /(bitar (?:fryst )?)av (?=(?:lax|torsk|sej|kolja|kyckling|fisk)(?:filé|rygg)?(?!\p{L}))/u;
const ripe = /(?<= )mog(?:en|et|na) (?=(?:avokad|banan|mango|melon|papaya|persik|plommon|päron|tomat)\p{L}*)/u;

/** One way to write everything, with numbers as digits: "½", "en halv" and "två". */
const clean = (original: string) =>
  asOneProduct(original.normalize("NFC"))
    // Soft hyphens and zero-width characters, which web pages use to break long words.
    .replace(/[\u00AD\u200B-\u200D\uFEFF]/gu, "")
    // Arla puts its own brand before the name. Other brands stay, since they may say what it is.
    .replace(/Arla(?: Ko| Köket)?® ?/gu, "")
    .replace(/[®™]/gu, " ")
    .toLowerCase()
    .replace(/[–—−]/gu, "-")
    .replaceAll("c:a", "ca")
    .replace(/(?<=\d) ?%/gu, " %")
    .replace(/[½¼¾⅓⅔⅛]/gu, (sign) => ` ${fractions[sign]}`)
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/^(?:finrivet |rivet )?(?:saft|saften|skal|skalet|zest) (?:av|från) (?=\d|en |ett )/u, "")
    .replace(/^(?:en |ett )?halvt? /u, "1/2 ")
    .replace(/(?<=^\d+ )tärning(?:ar)? (\p{L}*buljong)(?= |$)/u, "$1tärning")
    .replace(new RegExp(String.raw`${forPortions}(?=\))`, "u"), "")
    .replace("()", "")
    // "600 g potatis (ca 8 st)" says the amount again, but "1 lök (3 st)" says something else.
    .replace(/^(\S+ (?:g|hg|kg) [^()]+) \((?:ca )?\d+ (?:st|pkt|förp|paket|burkar)\)$/u, "$1")
    .replace(/djupfryst/gu, "fryst")
    // "4 frysta portionsbitar av lax"
    .replace(/^(\d+) (fryst)a (?:portions)?bitar /u, "$1 bitar $2 ")
    .replace(bitsOf, "$1")
    .replace(ripe, "")
    .replaceAll(" eller motsvarande mängd ", " eller ")
    .replace(/^\p{L}+(?=[ -])|(?<=^\p{L}+-)\p{L}+(?= )/gu, (word) => numberWords[word] ?? word);

const purpose =
  /(?:^|,? )(?:\+ ?(?:lite |extra )+)?(?:(?:eller )?efter (?:smak|behov|tycke)|vid behov|som (?:tillbehör|garnering)|till (?:servering|garnering|dekoration|topping|toppning|stekning|stekpannan|fritering|panering|pensling|kokning|formen|plåten)|att (?:steka|fräsa|fritera|servera|garnera|toppa|pensla|strö)(?: i| med| till| över)?)$/u;

const optional = /,? \(?valfritt\)?$/u;

/** "salt, peppar" */
const lastInList = new RegExp(`, ?(${[...pantry].join("|")})$`, "u");

export interface Essentials {
  /** The amount and the name. */
  readonly row: string;
  readonly toTaste: boolean;
  /** Starts with a capital letter, as headings do. */
  readonly startsAsHeading: boolean;
  readonly notes: readonly string[];
}

/** Separates the amount and the name from other text. undefined when some of that text is not understood. */
export function essentials(original: string): Essentials | undefined {
  const startsAsHeading = /^\P{L}*\p{Lu}/u.test(original);
  const cleaned = clean(original);
  const withoutOptional = cleaned.replace(optional, "");
  const withAlternatives = withoutOptional.replace(lastInList, " och $1").replace(/ ?\((eller [^()]*)\)/gu, " $1");
  const inParentheses = [...withAlternatives.matchAll(/\(([^()]*)\)/gu)].map(([, note = ""]) => withoutRepetition({ note: note.trim(), row: withAlternatives }));
  const outside = withAlternatives.replace(/ ?\([^()]*\)/gu, "");
  const withoutPurpose = outside.replace(purpose, "");
  const [row = "", ...afterComma] = withoutPurpose.split(/, |,(?!\d)/u);

  const notes = [...inParentheses.filter((note) => note.replace(purpose, "") !== ""), ...afterComma].filter((note) => noteKind(note) !== "detail");
  if (afterComma.some((note) => noteKind(note) === "unclear") || /[\d/]/u.test(notes.join())) return undefined;
  const named = row.replace(/^(?:lite|ev\.?|eventuellt) /u, "");
  const toTaste = withoutPurpose !== outside || row.startsWith("lite ") || (withoutOptional !== cleaned && !startsAsHeading);
  return { row: named.replace(inShape, ""), toTaste, startsAsHeading, notes };
}

/** "4 lökar (4 lökar motsvarar ca 500 g)" says the amount again, in another unit. */
function withoutRepetition({ note, row }: { readonly note: string; readonly row: string }): string {
  const [same = "", other = ""] = note.split(" motsvarar ");
  return /^(?:ca )?\d/u.test(other) && row.startsWith(`${same} `) ? other : note;
}
