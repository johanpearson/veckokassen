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

const boneless = "benfri(?:a|tt)?|utan ben";
const withBones = "med ben";
const says = (words: string, { note }: Pick<Noted, "note">) => new RegExp(`(?<!\\p{L}|(?:gärna|helst|inte) )(?:${words})(?!\\p{L})`, "u").test(note);

/** products.ts has "fläskkarré", not "benfri fläskkarré" or "fläskkarré med ben". */
export const withoutBones = (name: string) => name.replace(new RegExp(`^(?:${boneless}) | (?:${boneless}|${withBones})$`, "gu"), "");

/** Whether the weight is only what is eaten, also for a ware that has waste. */
export const hasNoWasteLeft = (row: Pick<Noted, "note">) => row.note.includes("skalad vikt") || says(boneless, row);

/** A fillet with bones has a waste that nobody has given. */
const hasKnownBones = ({ mustSayBones, edible }: NutritionWare, row: Noted) => (says(withBones, row) ? edible < 1 : !mustSayBones || says(boneless, row));

/** Whether the values and weights are for the ware as the row has it. */
export const isSameWare = (ware: NutritionWare, row: Noted): boolean => !isChanged(row) && !hasOwnSize(row) && (!ware.mustBePeeled || isPeeled(row)) && hasKnownBones(ware, row);
