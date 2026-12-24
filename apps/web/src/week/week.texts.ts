import { recipesTexts } from "../recipes/recipes.texts";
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
