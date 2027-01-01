import { type Eaters, portionsFor, type StoreWithPrices } from "@veckokassen/domain";
import { isRounded, measuredText } from "./measured.texts";
import { quantityText } from "./quantity.texts";
import { recipePriceText } from "./price.texts";
import type { Recipe } from "./load-recipe";
import { isOwn } from "./is-own";
import { recipesTexts } from "./recipes.texts";
import { recipesUrl } from "./recipes-url";
import type { RecipeRow, SavedRecipe } from "./saved-recipes";
import { siteOf } from "./site-of";
import type { Week } from "../week/use-week";
import { lunchboxesTexts } from "../week/lunchboxes.texts";
import { weekNumber } from "../week/week.texts";

const wordsIn = (text: string): string[] => text.toLowerCase().match(/\p{L}+|\p{N}+(?:[.,/]\p{N}+)*/gu) ?? [];

interface Noted {
  /** As in the recipe. */
  readonly row: RecipeRow;
  /** The amount in the list, for those who eat. */
  readonly amount: string;
  /** The recipe's own. */
  readonly servings: number;
}

/** The row as written, when the amount is another or it says something that the list does not: "För 4 portioner: 1 msk riven färsk ingefära". */
function originalNote(row: Extract<RecipeRow, { status: "clear" }>, { amount, servings }: Noted): string | undefined {
  const shown = new Set(wordsIn(`${amount} ${quantityText(row)} ${row.item} ${row.unit}`));
  const isOwnAmount = amount === measuredText(row) && !isRounded(row);
  return isOwnAmount && wordsIn(row.original).every((word) => shown.has(word)) ? undefined : `För ${recipesTexts.servings(servings)}: ${row.original}`;
}

interface Needs {
  readonly eaters: Eaters;
  /** From this recipe. */
  readonly lunchboxes: number | undefined;
  /** Whose prices to show. */
  readonly store: StoreWithPrices | undefined;
}

/** "2 vuxna, 1 barn och 4 matlådor" */
const list = new Intl.ListFormat("sv-SE");

/** "4 portioner, ca 30 kr/portion" */
const portionsText = (recipe: SavedRecipe, portions: number, store?: StoreWithPrices) => [recipesTexts.servings(portions), recipePriceText(recipe, portions, store)].filter(Boolean).join(", ");

export const recipeTexts = {
  back: (path: string) => {
    if (path === import.meta.env.BASE_URL) return "Tillbaka till Hem";
    return path === recipesUrl ? "Tillbaka till Våra recept" : "Tillbaka till veckans recept";
  },
  loading: "Hämtar receptet.",
  unreachable: "Vi når inte receptet. Kontrollera nätet och försök igen.",
  missing: "Receptet finns inte. Det kan ha tagits bort.",
  facts: (recipe: Recipe) => {
    const { minutes, servings, url } = recipe;
    return [recipesTexts.minutes(minutes), recipesTexts.servings(servings), url ? `från ${siteOf(url)}` : isOwn(recipe) ? "eget recept" : "från Veckokassen"].join(", ");
  },
  heart: { save: "Spara i Våra recept", remove: "Ta bort från Våra recept", saving: "", saved: "Sparat i Våra recept.", removed: "Borttaget från Våra recept.", failed: "Våra recept ändrades inte. Kontrollera nätet och försök igen." },
  ingredients: "Det här behövs",
  portionsFor: (week: Week, { eaters, lunchboxes, store }: Needs, recipe: SavedRecipe) => {
    const { adults, children } = eaters;
    const who = [`${adults} ${adults === 1 ? "vuxen" : "vuxna"}`, ...(children.length > 0 ? [`${children.length} barn`] : []), ...(lunchboxes ? [lunchboxesTexts.count(lunchboxes)] : [])];
    return `Vecka ${weekNumber(week)}, för ${list.format(who)}: ${portionsText(recipe, portionsFor(eaters, lunchboxes), store)}.`;
  },
  ownPortions: (recipe: SavedRecipe) => `För receptets ${portionsText(recipe, recipe.servings)}.`,
  note: (noted: Noted) => (noted.row.status === "clear" ? originalNote(noted.row, noted) : { skipped: "Hoppades över när receptet sparades.", unsure: "Osäker rad." }[noted.row.status]),
  allergy: ({ url }: Recipe) =>
    url
      ? "Är någon allergisk? Läs alltid originalreceptet och förpackningen. Appen kan ha tolkat något fel."
      : "Är någon allergisk? Läs alltid förpackningen.",
  notes: "Egna anteckningar",
  notesHint: "Till exempel: marinera kvällen innan. Hela hushållet ser dem.",
  saveNotes: "Spara anteckningar",
  notesStatus: { saving: "Sparar.", saved: "Anteckningarna är sparade.", conflict: "Någon annan har ändrat anteckningarna. Kopiera din text, ladda om sidan och försök igen.", failed: "Anteckningarna sparades inte. Kontrollera nätet och försök igen." },
  steps: "Gör så här",
  stepsAt: (url: string) => `Läs stegen på ${siteOf(url)}`,
  change: "Ändra receptet",
  remove: "Ta bort receptet",
  removal: {
    question: "Ta bort receptet?",
    explanation: "Det försvinner för hela hushållet, även ur veckan, med anteckningarna. Det går inte att ångra.",
    confirm: "Ta bort",
    cancel: "Behåll receptet",
    removing: "Tar bort receptet.",
    failed: "Receptet togs inte bort. Kontrollera nätet och försök igen.",
  },
};
