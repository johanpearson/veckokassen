import { recipesTexts } from "../recipes/recipes.texts";
import type { SavedRecipe } from "../recipes/saved-recipes";
import type { ItemToBuy } from "../shopping/by-place";
import type { FetchedList } from "../shopping/phone-list";
import { fetchedTime } from "../shopping/shopping.texts";
import { weekTexts } from "../week/week.texts";
import type { HomeDish } from "./home-dishes";

const weekday = new Intl.DateTimeFormat("sv-SE", { weekday: "long" });

const fullDay = (day: number) => weekTexts.fullDays[day - 1] ?? "";

export const homeTexts = {
  today: (date: Date) => `I dag, ${weekday.format(date)}`,
  loading: "Hämtar veckan.",
  unreachable: "Vi når inte veckan. Kontrollera nätet och försök igen.",
  old: ({ fetchedAt }: FetchedList, hasNetwork: boolean) => `${hasNetwork ? "Vi når inte servern." : "Du är utan nät."} Veckan hämtades ${fetchedTime.format(fetchedAt)}.`,
  noDinnerToday: "Ingen middag planerad",
  showRecipe: "Visa receptet",
  left: (items: readonly ItemToBuy[]) => {
    if (items.length === 0) return "Allt är handlat";
    return items.length === 1 ? "1 vara kvar" : `${items.length} varor kvar`;
  },
  /** undefined when we can't know. */
  missingTonight: (count: number | undefined) => {
    if (count === undefined) return "Visa inköpslistan";
    // Not that everything is there, since a ware can be taken off the list without being bought.
    if (count === 0) return "Inget att handla till i kväll";
    return count === 1 ? "1 vara saknas till i kväll" : `${count} varor saknas till i kväll`;
  },
  rest: "Resten av veckan",
  lunchboxes: "Planerade matlådor",
  onlyPlanned: "Så många har ni planerat. Appen vet inte hur många som är kvar.",
  lastDay: "I dag är veckans sista dag.",
  noDinner: "Ingen middag",
  add: "Lägg till en rätt",
  added: "Rätten är tillagd",
  dinnerOn: (day: number) => `Middag på ${fullDay(day).toLowerCase()}`,
  noSuggestions: "Vi når inte förslagen. Kontrollera nätet och försök igen.",
  facts: (recipe: SavedRecipe) => [recipesTexts.minutes(recipe.minutes), recipesTexts.from(recipe)].join(", "),
  /** Instead of a day, when the week has more dishes than days. */
  withoutDay: "Extra",
  /** "Fredag: Högrevschili" */
  dishOn: ({ title, day }: HomeDish) => (day ? `${fullDay(day)}: ${title}` : title),
  changeDish: ({ title }: HomeDish) => `Byt, flytta eller ta bort ${title}`,
  move: "Flytta till en annan dag",
  moveTo: "Flytta till",
  moveResult: (other: HomeDish | undefined) => (other ? `Byter plats med ${other.title}` : "Ledig"),
  moved: "Rätten är flyttad",
  remove: "Ta bort från veckan",
  removed: "Rätten är borttagen",
  saving: "Sparar",
  change: "Ändra",
  changeWeek: "Ändra veckan",
  swap: "Byt recept",
  planNext: "Planera nästa vecka",
  empty: {
    title: "Vad vill ni äta i veckan?",
    explanation: "Välj hur många middagar ni vill ha, så föreslår vi recept.",
    plan: "Planera veckan",
    list: "Skriv en inköpslista",
  },
};
