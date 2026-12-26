import type { ItemToBuy } from "../shopping/by-place";
import type { FetchedList } from "../shopping/phone-list";
import { fetchedTime } from "../shopping/shopping.texts";

const weekday = new Intl.DateTimeFormat("sv-SE", { weekday: "long" });

export const homeTexts = {
  today: (date: Date) => `I dag, ${weekday.format(date)}`,
  loading: "Hämtar veckan.",
  unreachable: "Vi når inte veckan. Kontrollera nätet och försök igen.",
  old: ({ fetchedAt }: FetchedList, hasNetwork: boolean) => `${hasNetwork ? "Vi når inte servern." : "Du är utan nät."} Veckan hämtades ${fetchedTime.format(fetchedAt)}.`,
  noDinnerToday: "Ingen middag planerad",
  showRecipe: "Visa receptet",
  left: (items: readonly ItemToBuy[]) => {
    if (items.length === 0) return "Allt är handlat";
    return items.length === 1 ? "1 vara kvar att handla" : `${items.length} varor kvar att handla`;
  },
  rest: "Resten av veckan",
  lastDay: "I dag är veckans sista dag.",
  noDinner: "Ingen middag",
  add: "Lägg till en rätt",
  change: "Ändra",
  changeWeek: "Ändra veckan",
  swap: "Byt recept",
  changeChoices: "Ändra valen",
  planNext: "Planera nästa vecka",
  empty: {
    title: "Vad vill ni äta i veckan?",
    explanation: "Välj hur många middagar ni vill ha, så föreslår vi recept.",
    plan: "Planera veckan",
    list: "Skriv en inköpslista",
  },
};
