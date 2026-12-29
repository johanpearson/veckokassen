import type { NutritionWare } from "./read-wares.ts";

/** At least and at most. */
export type Span = readonly [least: number, most: number];

/** Pasta, rice and the like take up water, so boiled they hold much less. Boiled potatoes are about the same as raw. */
export const isDry = ({ perGram }: NutritionWare) => perGram.kcal > 3 && perGram.fat < 0.1;
/** Beans and fruit, but not a dry wine. */
const canBeDried = (ware: NutritionWare) => !isDry(ware) && ware.perGram.fiber > 0;

/** A word in the row that changes the ware, and how much of the values that may be left then. Beans from a can hold less than dry ones, and most of the oil stays in the pan. */
const changes: readonly { readonly words: RegExp; readonly share: Span; readonly isFor?: typeof isDry }[] = [
  { words: /friter/u, share: [0, 0.2] },
  { words: /(?<!\p{L})(?:ny|för|färdig)?(?:kokt|kokta|tillaga[dt]|tillagade|lagat|lagad)(?!\p{L})/u, share: [0.35, 1], isFor: isDry },
  { words: /(?<!\p{L})(?:torkad|torkat|torkade|torra?|torrt)(?!\p{L})/u, share: [1, 3], isFor: canBeDried },
  { words: /(?<!\p{L})(?:lätt|light|mager|magert|magra)(?!\p{L})/u, share: [0.4, 1] },
];
/** For another brand, another part of the animal or a guessed weight. */
const usual: Span = [0.75, 1.25];

/** How much of the ware's values that the row can have. The note is the row in lower case, without the name of the ware. */
export const eatenShare = (note: string, ware: NutritionWare): Span => changes.find(({ words, isFor = () => true }) => words.test(note) && isFor(ware))?.share ?? usual;
