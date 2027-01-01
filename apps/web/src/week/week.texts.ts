import { recipesTexts } from "../recipes/recipes.texts";
import { freshWares, mostExtraToUseUp, type TypeCount } from "@veckokassen/domain";
import { tagsTexts } from "../recipes/tags.texts";
import { lunchboxesTexts } from "./lunchboxes.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { Week } from "./use-week";
import type { WeekPlan } from "./week-plan";

/** "2027-W01" is week 1. */
export const weekNumber = ({ name }: Pick<Week, "name">) => Number(name.slice(-2));

interface Facts {
  readonly recipe: SavedRecipe;
  readonly lunchboxes: number | undefined;
  readonly price: string | undefined;
  readonly nutrition: string | undefined;
}

const list = new Intl.ListFormat("sv");

/** "Ris och spiskummin". More than three names would fill the row. */
export function namesOf(wares: readonly string[]): string {
  const names = wares.length > 3 ? `${wares.length} varor` : list.format(wares);
  return `${names.charAt(0).toUpperCase()}${names.slice(1)}`;
}

export const weekTexts = {
  title: (week: Week) => `Vad blir det vecka ${weekNumber(week)}?`,
  toPlan: "Planera",
  whichWeek: "Vilken vecka?",
  thisWeek: "Den här veckan",
  nextWeek: "Nästa vecka",
  chosenRecipes: "Valda recept",
  days: ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"],
  fullDays: ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"],
  nothingChosen: "Inget valt",
  /** For a day that cannot be planned any more. */
  hasBeen: "Har varit, inget valt",
  /** "35 min, 4 matlådor", "ca 30 kr/portion" and "620 kcal/portion, exempel.se". A row each, without those that are not known. */
  facts: ({ recipe, lunchboxes, price, nutrition }: Facts) =>
    [
      [recipesTexts.minutes(recipe.minutes), lunchboxes && lunchboxesTexts.count(lunchboxes)],
      [price],
      [nutrition, recipesTexts.from(recipe)],
    ].flatMap((group) => group.filter(Boolean).join(", ") || []),
  /** "Använder resten av dillen och crème fraichen" */
  usesRest: (wares: readonly string[]) => `Använder resten av ${list.format(new Set(wares.map((name) => freshWares.get(name) ?? name)))}`,
  /** "Använder upp purjo och grädde" */
  usesUp: (wares: readonly string[]) => `Använder upp ${list.format(wares)}`,
  /** "Ingen rätt i veckan använder purjo." */
  notUsedUp: (wares: readonly string[], plan: Pick<WeekPlan, "priceLevel"> | undefined) => `Ingen rätt i veckan använder ${wares.join(" eller ")}.${plan?.priceLevel === "cheapest" ? ` Veckan får bli högst ${mostExtraToUseUp}\u00a0kr dyrare för det.` : ""}`,
  /** "Laxfilé och räkor på extrapris" */
  offers: (wares: readonly string[]) => `${namesOf(wares)} på extrapris`,
  choose: ({ title }: SavedRecipe) => `Välj ${title}`,
  remove: ({ title }: SavedRecipe) => `Ta bort ${title}`,
  count: (chosen: readonly string[], dinners: number) => `${chosen.length} av ${dinners} valda`,
  /** "Fisk 3 av 2", "Fisk 3, minst 2" */
  typeCount: ({ type, count, wanted, isAtLeast }: TypeCount) => `${tagsTexts.names[type]} ${count}${isAtLeast ? ", minst" : " av"} ${wanted}`,
  suggestions: "Förslag",
  suggesting: "Letar recept till veckan.",
  suggestAnother: "Föreslå en ny vecka",
  noOtherWeek: "Det finns ingen annan vecka som är nästan lika billig. Ändra valen eller byt ett recept.",
  another: {
    question: "Byta ut hela veckan?",
    explanation: "Recepten som ligger i veckan nu byts mot nya förslag. Det gäller för hela hushållet.",
    confirm: "Föreslå en ny vecka",
    cancel: "Behåll veckan",
  },
  clear: "Rensa veckan",
  clearing: "Rensar veckan",
  cleared: "Veckan är rensad",
  noWeek: "Inga recept passar ihop till en vecka som följer era val.",
  few: (count: number) => `Bara ${count} recept följer era val.`,
  withoutSwapped: "Recept som ni har bytt bort räknas inte.",
  swap: "Byt",
  swapLabel: ({ title }: SavedRecipe, to?: SavedRecipe) => (to ? `Byt ${title} mot ${to.title}` : `Byt ${title}`),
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
    choicesFailed: "Ditt senaste val sparades inte. Försök igen under Planera eller Standardval.",
    notEased: "Valet sparades inte. Kontrollera nätet och försök igen.",
    full: "Veckan är full. Ta bort ett recept först.",
  },
};
