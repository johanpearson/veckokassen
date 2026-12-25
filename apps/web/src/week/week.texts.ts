import { recipesTexts } from "../recipes/recipes.texts";
import type { TypeCount } from "@veckokassen/domain";
import { tagsTexts } from "../recipes/tags.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";

/** "2027-W01" is week 1. */
export const weekNumber = ({ name }: Pick<Week, "name">) => Number(name.slice(-2));

export const weekTexts = {
  title: (week: Week) => `Vad blir det vecka ${weekNumber(week)}?`,
  home: "Veckan",
  whichWeek: "Vilken vecka?",
  thisWeek: "Den här veckan",
  nextWeek: "Nästa vecka",
  chosenRecipes: "Valda recept",
  days: ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"],
  nothingChosen: "Inget valt",
  /** "35 min, ca 118 kr" */
  facts: (minutes: number, price: string | undefined) => [recipesTexts.minutes(minutes), price].filter(Boolean).join(", "),
  choose: ({ title }: SavedRecipe) => `Välj ${title}`,
  remove: ({ title }: SavedRecipe) => `Ta bort ${title}`,
  count: (chosen: readonly string[], dinners: number) => `${chosen.length} av ${dinners} valda`,
  /** "Fisk 3 av 2" */
  typeCount: ({ type, count, wanted }: TypeCount) => `${tagsTexts.names[type]} ${count} av ${wanted}`,
  suggestions: "Förslag",
  suggesting: "Letar recept till veckan.",
  suggestAnother: "Föreslå en ny vecka",
  another: {
    question: "Byta ut hela veckan?",
    explanation: "Recepten som ligger i veckan nu byts mot nya förslag. Det gäller för hela hushållet.",
    confirm: "Föreslå en ny vecka",
    cancel: "Behåll veckan",
  },
  noWeek: "Vi får inte ihop en vecka som följer era val. Antingen passar för få recept, eller så har ni valt fler gånger under Hur ofta än det finns middagar.",
  few: (count: number) => `Bara ${count} recept följer era val.`,
  withoutSwapped: "Recept som ni har bytt bort räknas inte.",
  swap: "Byt",
  swapLabel: ({ title }: SavedRecipe) => `Byt ${title}`,
  /** Read aloud. */
  swapped: ({ from, to }: { readonly from: SavedRecipe; readonly to: SavedRecipe }) => `${from.title} byttes mot ${to.title}.`,
  isSaving: "Veckan sparas fortfarande. Försök igen om en stund.",
  noneOfSameType: "Det finns inga fler recept av samma mattyp som följer era val.",
  noneLeft: "Det finns inga fler recept som följer era val.",
  changeChoices: "Ändra valen",
  showAll: "Visa alla recept",
  moreRecipes: "Fler recept",
  toShoppingList: "Till inköpslistan",
  add: "Lägg i veckan",
  takeAway: "Ta bort ur veckan",
  isIn: (week: Week) => `Ligger i vecka ${weekNumber(week)}.`,
  problems: {
    unreachable: "Vi når inte veckan. Kontrollera nätet och försök igen.",
    failed: "Veckan ändrades inte. Kontrollera nätet och försök igen.",
    choicesFailed: "Ditt senaste val på Veckan sparades inte. Gå dit och försök igen.",
    full: "Veckan är full. Ta bort ett recept först.",
  },
};
