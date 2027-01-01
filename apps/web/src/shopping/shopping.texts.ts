import { type Cost, type OfferPurchase, type Purchase, purchaseOf, type ShopGroup, type ShoppingItem, type StoreCost, type StorePurchase, wholeQuantities } from "@veckokassen/domain";
import { storeName } from "@veckokassen/price-sources";
import { kronorText, priceText } from "../recipes/price.texts";
import { quantityText } from "../recipes/quantity.texts";
import { productName } from "../stores/product-name";
import type { Week } from "../week/use-week";
import { lunchboxesTexts } from "../week/lunchboxes.texts";
import { weekNumber } from "../week/week.texts";
import { correctPriceTexts } from "./correct-price.texts";
import { inSpoons, type ItemInRow } from "./in-spoons";
import type { ListRow } from "./list-rows";
import type { FetchedList } from "./phone-list";
import type { StoreChoice } from "./store-choice";

/** "24 december kl. 14:05" */
export const fetchedTime = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

/** "potatis, ris och salt" */
const list = new Intl.ListFormat("sv-SE");

const groups: Record<ShopGroup, string> = {
  produce: "Frukt och grönt",
  meat: "Kött och fisk",
  dairy: "Mejeri och ägg",
  pantry: "Skafferi och frys",
  other: "Övrigt",
};

/** Shorter than the headings that they lead to, so that all of them fit on one line in 360 px. */
const chips: Record<ShopGroup, string> = { ...groups, produce: "Grönt", meat: "Kött, fisk", dairy: "Mejeri", pantry: "Skafferi" };

const weightsAndVolumes = new Set(["g", "kg", "ml", "dl", "l"]);
/** Packages of a weight or volume are counted, so that nobody looks for a package of 1 kg when there are two of 500 g. */
function packsText({ packs, pack }: Purchase, hasUnmeasured: boolean): string {
  if (!weightsAndVolumes.has(pack.unit)) return withMore(quantityText({ ...pack, amount: packs * pack.amount }), hasUnmeasured);
  // A pinch more is nearly always in a package of a weight or volume.
  return packs > 1 ? `${packs} × ${quantityText(pack)}` : quantityText(pack);
}
const withMore = (quantity: string, hasUnmeasured: boolean) => (hasUnmeasured ? `${quantity} och lite till` : quantity);

/** What to buy, "2 × 500 g" or "3 st". Without a known package it is what the recipes need, "500 g + 1 st". */
function quantityIn({ quantities, hasUnmeasured }: ShoppingItem, purchase: Purchase | undefined): string {
  if (purchase) return packsText(purchase, hasUnmeasured);
  const measured = quantities.map(quantityText).join(" + ");
  return measured && withMore(measured, hasUnmeasured);
}
/** In our own packages. Also saved with a marked item, to see if the amount has changed since, so it must not depend on the store. */
const quantityOf = (item: ShoppingItem) => quantityIn(item, purchaseOf(item));

/** undefined for a rough one too, since it says nothing about how much to buy. */
const knownPurchase = ({ item }: ItemInRow, purchase: Purchase | undefined = purchaseOf(item)) => (purchase?.isRough ? undefined : purchase);

/** An own ware without an amount and a known package is only its name. */
function rowQuantity(row: ItemInRow, purchase?: Purchase): string {
  const known = knownPurchase(row, purchase);
  if (known) return quantityIn(row.item, known);
  const item = { ...row.item, quantities: inSpoons(row).rest };
  return item.isAnyPack ? "" : quantityIn({ ...item, quantities: wholeQuantities(item) }, undefined);
}

/** "Receptet behöver 1,5 tsk". Empty when rowQuantity says it all. */
function spoonText(row: ItemInRow, purchase?: Purchase): string {
  const { spoons } = inSpoons(row);
  if (spoons.length === 0 || knownPurchase(row, purchase)) return "";
  const measured = list.format(spoons.map(quantityText));
  return rowQuantity(row, purchase) ? `Receptet behöver också ${measured}` : `Receptet behöver ${withMore(measured, row.item.hasUnmeasured)}`;
}

/** "Kräver kort och köp av 2." */
function termsText({ count, needsCard }: OfferPurchase["terms"]): string {
  const asked = [needsCard && "kort", count > 1 && `köp av ${count}`].filter((each) => each !== false);
  return asked.length > 0 ? `Kräver ${list.format(asked)}.` : "";
}

/** The product, and what the price takes. */
function offerText({ product, terms }: OfferPurchase): string {
  return [product && productName(product), termsText(terms)].filter(Boolean).join(". ");
}

const noEstimates = ({ corrected }: StoreCost) => (corrected > 0 ? "Inga priser är uppskattade" : "Alla priser är hämtade");

const itemsWithoutPrice = ({ withoutPrice }: Pick<Cost, "withoutPrice">) => (withoutPrice === 1 ? "1 vara saknar pris" : `${withoutPrice} varor saknar pris`);
const estimatesIn = (cost: StoreCost) => (cost.estimated === 0 ? noEstimates(cost) : `${cost.estimated} ${cost.estimated === 1 ? "pris är uppskattat" : "priser är uppskattade"}`);

/** The whole list in one store. */
type StoreTotal = Pick<StoreChoice, "store" | "cost">;

export const shoppingTexts = {
  title: "Inköpslista",
  add: "Lägg till en vara",
  newWare: "Ny vara",
  added: (text: string) => `${text} ligger på listan`,
  recipes: "Välj recept",
  week: (week: Week) => `Vecka ${weekNumber(week)}`,
  recipesOnList: "Recepten på listan",
  weekIn: (week: Pick<Week, "name">, isThisWeek: boolean) => `Vecka ${weekNumber(week)}, ${isThisWeek ? "den här veckan" : "nästa vecka"}`,
  shown: "Visas nu",
  loading: "Hämtar listan.",
  nothingLeft: "Inga fler varor behövs den här veckan.",
  withoutDish: (lunchboxes: number) => `${lunchboxesTexts.count(lunchboxes)} saknar rätt och är inte med på listan. Tryck på Välj recept och ge varje matlåda en rätt.`,
  inBasket: (items: readonly { readonly isChecked: boolean }[]) => `${items.filter(({ isChecked }) => isChecked).length} av ${items.length} i korgen`,
  groups,
  jumpTo: "Hoppa till",
  chips,
  atHomeGroup: "Har hemma, räknas inte in",
  inBasketGroup: "I korgen",
  /** The recipes can have the same ware with the same amount. */
  moreFor: ({ item, recipe }: ListRow, quantity: string) => `Mer om ${item.name} ${quantity}`.trim() + (recipe ? "" : ", egen vara"),
  /** "Citron 2 st" */
  itemTitle: (item: ShoppingItem, quantity: string) => `${correctPriceTexts.wareName(item)} ${quantity}`.trim(),
  haveIt: "Har hemma",
  aboutHaveIt: "Räknas inte i summan",
  isAtHome: (item: ShoppingItem) => `${correctPriceTexts.wareName(item)} finns hemma`,
  isInBasket: (item: ShoppingItem) => `${correctPriceTexts.wareName(item)} ligger i korgen`,
  remove: "Ta bort från listan",
  aboutRemove: "Räknas inte som köpt",
  isRemoved: (item: ShoppingItem) => `${correctPriceTexts.wareName(item)} är borttagen, inte köpt`,
  correctPrice: "Rätta priset",
  writePrice: "Skriv vad ni betalade",
  chooseProduct: "Välj rätt produkt",
  aboutChooseProduct: "Om butikens pris saknas eller är fel",
  putBack: "Lägg tillbaka",
  putBackFor: (row: ListRow) => `Lägg tillbaka ${row.item.name} ${rowQuantity(row)}`.trim() + (row.recipe ? "" : ", egen vara"),
  compare: "Jämför",
  inStores: "Hela listan i era butiker",
  chooseStore: "Tryck på en butik för att välja den.",
  aboutSum: "Om summan",
  estimates: (cost: StoreCost) => `${estimatesIn(cost)}.`,
  estimatesIn,
  itemsWithoutPrice,
  uncertain: (stores: readonly StoreTotal[]) => `Skillnaden är osäker. De flesta priserna är uppskattade för ${list.format(stores.map(({ store }) => storeName(store)))}.`,
  storeNotSaved: "Butiken byttes inte. Kontrollera nätet och försök igen.",
  withoutPrice: (cost: Pick<Cost, "withoutPrice">) => `${itemsWithoutPrice(cost)} och är inte med i summan.`,
  partlyAtHome: "Ni har redan lite hemma",
  noAmount: "Receptet anger ingen mängd.",
  isEstimated: "ca är vårt uppskattade pris.",
  isCorrected: "Ert pris är vad ni har betalat.",
  fetched: ({ estimated, corrected }: StoreCost) => {
    if (corrected > 0) return "Övriga priser är butikens.";
    return estimated > 0 ? "Priser utan ca är butikens." : "Priserna är butikens.";
  },
  whyMore: ({ toBuy, used }: Cost) => (toBuy - used < 1 ? "" : `Ni behöver varor för ${priceText(used)}. Resten blir över i förpackningarna.`),
  /** In the packages of the store that the purchase is from. */
  rowQuantity,
  spoonText,
  price: ({ kind, kronor }: StorePurchase) => (kind === "estimated" ? priceText(kronor) : kronorText(kronor)),
  offer: offerText,
  quantity: quantityOf,
  unreachable: "Vi når inte listan. Kontrollera nätet och försök igen.",
  /** A list besides Mat can be known when the week is not. */
  saved: (fetched: FetchedList | undefined, hasNetwork: boolean) => {
    const [reason, later] = hasNetwork ? ["Vi når inte servern.", "vi når den igen"] : ["Du är utan nät.", "nätet är tillbaka"];
    return `${reason} ${fetched ? `Listan hämtades ${fetchedTime.format(fetched.fetchedAt)}. ` : ""}Det du ändrar sparas i mobilen och skickas när ${later}.`;
  },
  refused: "Ändringen gick inte att spara. Försök igen.",
};
