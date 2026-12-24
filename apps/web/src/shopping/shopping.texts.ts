import type { ShopGroup, ShoppingItem } from "@veckokassen/domain";
import { quantityText } from "../recipes/quantity.texts";
import type { Week } from "../week/use-week";
import { weekNumber } from "../week/week.texts";
import type { FetchedList } from "./phone-list";

/** "24 december kl. 14:05" */
const time = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

const groups: Record<ShopGroup, string> = {
  produce: "Frukt och grönt",
  meat: "Kött och fisk",
  dairy: "Mejeri och ägg",
  pantry: "Skafferi och frys",
  other: "Övrigt",
};

export const shoppingTexts = {
  title: "Inköpslista",
  recipes: "Recepten",
  week: (week: Week) => `Vecka ${weekNumber(week)}`,
  loading: "Hämtar listan.",
  empty: (week: Week) => `Inga recept är valda för vecka ${weekNumber(week)}. Gå till Recepten och välj, så fylls listan.`,
  inBasket: (items: readonly { readonly isChecked: boolean }[]) => `${items.filter(({ isChecked }) => isChecked).length} av ${items.length} i korgen`,
  shared: "Delas med familjen",
  groups,
  /** "500 g + 1 st". Also saved with a checked item, to see if the amount has changed since. */
  quantity: ({ quantities, hasUnmeasured }: ShoppingItem) => {
    const measured = quantities.map(quantityText).join(" + ");
    return measured && hasUnmeasured ? `${measured} och lite till` : measured;
  },
  unreachable: "Vi når inte listan. Kontrollera nätet och försök igen.",
  saved: ({ fetchedAt }: FetchedList, hasNetwork: boolean) => {
    const [reason, later] = hasNetwork ? ["Vi når inte servern.", "vi når den igen"] : ["Du är utan nät.", "nätet är tillbaka"];
    return `${reason} Listan hämtades ${time.format(fetchedAt)}. Det du bockar av sparas i mobilen och skickas när ${later}.`;
  },
  refused: "Avbockningen gick inte att spara. Försök igen.",
};
