import { kronorText, priceText } from "../recipes/price.texts";
import { quantityText } from "../recipes/quantity.texts";
import type { CorrectableWare } from "./correctable-wares";
import type { ListStore } from "./list-stores";
import type { PaidInStore } from "./CorrectPriceFields";

export const correctPriceTexts = {
  title: "Rätta ett pris",
  store: "Butik",
  chooseStore: "Välj butik",
  ware: "Vara",
  chooseWare: "Välj vara",
  /** The database has the names in lower case. */
  wareName: ({ name }: CorrectableWare) => name.charAt(0).toUpperCase() + name.slice(1),
  about: ({ pack, estimate, paid }: CorrectableWare, store: Pick<ListStore, "name">) =>
    `${quantityText(pack)} på ${store.name}. ${paid === undefined ? "" : `Ert pris: ${kronorText(paid)}. `}Uppskattat pris: ${priceText(estimate)}.`,
  whatPaid: ({ pack }: CorrectableWare) => `Vad kostade ${quantityText(pack)}?`,
  /** As a person writes it, "24,9". */
  paid: ({ paid }: CorrectableWare) => paid?.toLocaleString("sv-SE", { useGrouping: false }),
  wrong: "Skriv ett belopp över 0 och högst 1 000 kr, till exempel 24,90.",
  notSaved: "Priset sparades inte. Kontrollera nätet och försök igen.",
  saving: "Sparar.",
  save: "Spara",
  cancel: "Avbryt",
  remove: "Ta bort ert pris",
  /** The list can suggest another store afterwards, so say which one it was. */
  saved: ({ ware, store, kronor }: PaidInStore) => `Ert pris för ${ware} på ${store.name} är ${kronor === undefined ? "borttaget" : "sparat"}.`,
};
