import { inShape, isNoteWord } from "./ingredient-preparation.ts";
import { notInName, words } from "./ingredient-words.ts";
import { isDetail } from "./ware-contents.ts";

/** "smör eller liknande" can be anything, and what is "panerad" or "marinerad" has more on it. */
const opensForMore = words("annan annat andra liknande motsvarande valfri valfritt valfria panerad panerade marinerad marinerat marinerade");
const usage = words(
  "i och med utan gärna helst se till på att efter vid behov smak servering garnering dekoration stekning topping toppning tillbehör formen pannan kvarn motsvarar ben skinn svål skal " +
    "den det del delen delad t ex tex enligt förpackningen centimeterstora mjölig mjöliga rimmat rårörda ljummet ljumma c a spara kokningen tvären",
);

/** Says how much, how it is cut or what it is for, and nothing about what is in it. */
export const saysNothingOfContents = (word: string) =>
  !opensForMore.has(word) && (isDetail(word) || isNoteWord(word) || notInName.has(word) || usage.has(word) || inShape.test(`i ${word}`));
