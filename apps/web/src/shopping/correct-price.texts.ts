import { priceText } from "../recipes/price.texts";
import { quantityText } from "../recipes/quantity.texts";
import { storeName } from "../stores/store-name";
import type { CorrectableWare } from "./correctable-wares";
import type { ListStore } from "./list-stores";
import type { PaidInStore } from "./CorrectPriceFields";

/** Exactly what the household wrote, "44,90" or "45". */
const paidText = (kronor: number) => kronor.toLocaleString("sv-SE", { useGrouping: false, minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" });

export const correctPriceTexts = {
  title: "Rätta ett pris",
  store: "Butik",
  chooseStore: "Välj butik",
  ware: "Vara",
  chooseWare: "Välj vara",
  /** Our own names are in lower case. */
  wareName: ({ name }: CorrectableWare) => name.charAt(0).toUpperCase() + name.slice(1),
  about: ({ pack, estimate, paid }: CorrectableWare, store: Pick<ListStore, "chain" | "name">) =>
    `${quantityText(pack)} på ${storeName(store)}. ${paid === undefined ? "" : `Ert pris: ${paidText(paid)} kr. `}Uppskattat pris: ${priceText(estimate)}.`,
  whatPaid: ({ pack }: CorrectableWare) => `Vad kostade ${quantityText(pack)}?`,
  paid: ({ paid }: CorrectableWare) => paid && paidText(paid),
  wrong: "Skriv ett belopp över 0 och högst 1 000 kr, till exempel 24,90.",
  notSaved: "Priset sparades inte. Kontrollera nätet och försök igen.",
  saving: "Sparar.",
  save: "Spara",
  cancel: "Avbryt",
  remove: "Ta bort ert pris",
  /** The list can suggest another store afterwards, so say which one it was. */
  saved: ({ ware, store, kronor }: PaidInStore) => `Ert pris för ${ware} på ${storeName(store)} är ${kronor === undefined ? "borttaget" : "sparat"}.`,
};
