import { type Cost, type Purchase, purchaseOf, type ShopGroup, type ShoppingItem } from "@veckokassen/domain";
import { priceText } from "../recipes/price.texts";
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

const weightsAndVolumes = new Set(["g", "kg", "ml", "dl", "l"]);
/** Packages of a weight or volume are counted, so that nobody looks for a package of 1 kg when there are two of 500 g. */
function packsText({ packs, pack }: Purchase, hasUnmeasured: boolean): string {
  if (!weightsAndVolumes.has(pack.unit)) return withMore(quantityText({ ...pack, amount: packs * pack.amount }), hasUnmeasured);
  // A pinch more is nearly always in a package of a weight or volume.
  return packs > 1 ? `${packs} × ${quantityText(pack)}` : quantityText(pack);
}
const withMore = (quantity: string, hasUnmeasured: boolean) => (hasUnmeasured ? `${quantity} och lite till` : quantity);

export const shoppingTexts = {
  title: "Inköpslista",
  recipes: "Recepten",
  week: (week: Week) => `Vecka ${weekNumber(week)}`,
  loading: "Hämtar listan.",
  empty: (week: Week) => `Inga recept är valda för vecka ${weekNumber(week)}. Gå till Recepten och välj, så fylls listan.`,
  inBasket: (items: readonly { readonly isChecked: boolean }[]) => `${items.filter(({ isChecked }) => isChecked).length} av ${items.length} i korgen`,
  shared: "Delas med familjen",
  groups,
  estimatedFor: (week: Week) => `uppskattat för vecka ${weekNumber(week)}`,
  withoutPrice: ({ withoutPrice }: Cost) => (withoutPrice === 1 ? "1 vara saknar pris och är inte med i summan." : `${withoutPrice} varor saknar pris och är inte med i summan.`),
  about: "ca",
  whyMore: ({ toBuy, used }: Cost) =>
    toBuy - used < 1 ? "är vårt uppskattade pris." : `är vårt uppskattade pris. Recepten använder varor för ${priceText(used)}. Resten blir över i förpackningarna.`,
  price: (item: ShoppingItem) => {
    const purchase = purchaseOf(item);
    return purchase && priceText(purchase.kronor);
  },
  /** What to buy, "2 × 500 g" or "3 st". Without a known package it is what the recipes need, "500 g + 1 st". Also saved with a checked item, to see if the amount has changed since. */
  quantity: (item: ShoppingItem) => {
    const { quantities, hasUnmeasured } = item;
    const purchase = purchaseOf(item);
    if (purchase) return packsText(purchase, hasUnmeasured);
    const measured = quantities.map(quantityText).join(" + ");
    return measured && withMore(measured, hasUnmeasured);
  },
  unreachable: "Vi når inte listan. Kontrollera nätet och försök igen.",
  saved: ({ fetchedAt }: FetchedList, hasNetwork: boolean) => {
    const [reason, later] = hasNetwork ? ["Vi når inte servern.", "vi når den igen"] : ["Du är utan nät.", "nätet är tillbaka"];
    return `${reason} Listan hämtades ${time.format(fetchedAt)}. Det du bockar av sparas i mobilen och skickas när ${later}.`;
  },
  refused: "Avbockningen gick inte att spara. Försök igen.",
};
