import type { ShopGroup, ShoppingItem } from "@veckokassen/domain";
import { quantityText } from "../recipes/quantity.texts";
import type { Week } from "../week/use-week";
import { weekNumber } from "../week/week.texts";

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
  problems: {
    unreachable: "Vi når inte det som är avbockat. Kontrollera nätet och försök igen.",
    failed: "Avbockningen sparades inte. Kontrollera nätet och försök igen.",
  },
};
