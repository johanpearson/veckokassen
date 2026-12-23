import { quantityText } from "./quantity.texts";
import type { Recipe, RecipeRow } from "./load-recipe";
import { recipesTexts } from "./recipes.texts";
import { siteOf } from "./site-of";

const wordsIn = (text: string): string[] => text.toLowerCase().match(/\p{L}+|\p{N}+(?:[.,/]\p{N}+)*/gu) ?? [];

/** The row as written, when it says something that the list does not: "1 msk riven färsk ingefära". */
function originalNote(row: Extract<RecipeRow, { status: "clear" }>): string | undefined {
  const shown = new Set(wordsIn(`${quantityText(row)} ${row.item} ${row.unit}`));
  return wordsIn(row.original).every((word) => shown.has(word)) ? undefined : `I receptet: ${row.original}`;
}

export const recipeTexts = {
  back: "Tillbaka till Våra recept",
  loading: "Hämtar receptet.",
  unreachable: "Vi når inte receptet. Kontrollera nätet och försök igen.",
  missing: "Receptet finns inte. Det kan ha tagits bort.",
  facts: ({ minutes, servings, url }: Recipe) =>
    [recipesTexts.minutes(minutes), recipesTexts.servings(servings), url && `från ${siteOf(url)}`].filter(Boolean).join(", "),
  heart: { save: "Spara i Våra recept", remove: "Ta bort från Våra recept", saving: "", saved: "Sparat i Våra recept.", removed: "Borttaget från Våra recept.", failed: "Våra recept ändrades inte. Kontrollera nätet och försök igen." },
  ingredients: "Det här behövs",
  note: (row: RecipeRow) => (row.status === "clear" ? originalNote(row) : { skipped: "Hoppades över när receptet sparades.", unsure: "Osäker rad." }[row.status]),
  allergy: "Är någon allergisk? Läs alltid originalreceptet och förpackningen. Appen kan ha tolkat något fel.",
  notes: "Egna anteckningar",
  notesHint: "Till exempel: marinera kvällen innan. Hela hushållet ser dem.",
  saveNotes: "Spara anteckningar",
  notesStatus: { saving: "Sparar.", saved: "Anteckningarna är sparade.", conflict: "Någon annan har ändrat anteckningarna. Kopiera din text, ladda om sidan och försök igen.", failed: "Anteckningarna sparades inte. Kontrollera nätet och försök igen." },
  steps: (url: string) => `Läs stegen på ${siteOf(url)}`,
};
