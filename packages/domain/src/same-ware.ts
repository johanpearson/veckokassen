import { inBaseUnit, type Quantity } from "./added-quantities.ts";
import type { NutritionWare } from "./read-wares.ts";

interface Noted {
  /** The row in lower case, without the ware's name. */
  readonly note: string;
  readonly quantity: Quantity;
}

/** The values are for the raw ware with its usual fat, and for the first of two wares. What is only fried in is mostly not eaten. */
const changes = new Set(
  `eller lätt light mager magert magra torkad torkat torkade torr torrt torra blöt blötlagd blötlagda tillagad tillagat tillagade färdiglagad färdiglagat kokt kokta nykokt nykokta förkokt förkokta färdigkokt
  färdigkokta stekt stekta färdigstekt grillad grillat grillade rökt rökta fritera fritering`.split(/\s+/u),
);
const isChanged = ({ note }: Noted) => note.includes("%") || (note.match(/\p{L}+/gu) ?? []).some((word) => changes.has(word));

const sizesIn = ({ note }: Pick<Noted, "note">): readonly string[] => note.match(/\d\s*(?:g|gram|hg|kg|ml|cl|dl|l|liter)(?!\p{L})/gu) ?? [];

/** "4 laxfiléer (ca 600 g)" may not weigh what prices.ts says. A can that says 400 is the usual one. */
function hasOwnSize({ note, quantity }: Noted): boolean {
  const { unit } = inBaseUnit(quantity);
  if (unit === "g" || unit === "ml") return false;
  return sizesIn({ note: unit === "burk" ? note.replace(/(?<!\d)400\s*(?:g|gram|ml)(?!\p{L})/u, "") : note }).length > 0;
}

const isPeeled = (row: Noted) => /(?<!\p{L}|gärna )(?:hand)?skala(?:de|t|d)(?!\p{L})/u.test(row.note) && sizesIn(row).length < 2;

const boneless = /(?<!\p{L})(?:benfri(?:a|tt)?|utan ben)(?!\p{L})/u;
const saysBones = ({ note }: Noted) => boneless.test(note) || /(?<!\p{L})med ben(?!\p{L})/u.test(note);

/** Whether the weight is only what is eaten, also for a ware that has waste. */
export const hasNoWasteLeft = ({ note }: Pick<Noted, "note">) => note.includes("skalad vikt") || boneless.test(note);

/** Whether the values and weights are for the ware as the row has it. */
export const isSameWare = ({ mustBePeeled, mustSayBones }: NutritionWare, row: Noted): boolean =>
  !isChanged(row) && !hasOwnSize(row) && (!mustBePeeled || isPeeled(row)) && (!mustSayBones || saysBones(row));
