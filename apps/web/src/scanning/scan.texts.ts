import type { StorePurchase } from "@veckokassen/domain";
import type { ListRow } from "../shopping/list-rows";
import { correctPriceTexts } from "../shopping/correct-price.texts";
import { shoppingTexts } from "../shopping/shopping.texts";

const capitalized = (ware: string) => correctPriceTexts.wareName({ name: ware });
const nameOf = ({ item }: Pick<ListRow, "item">) => capitalized(item.name);

export const scanTexts = {
  scan: "Skanna streckkod",
  titles: {
    camera: "Håll streckkoden i rutan",
    denied: "Appen får inte använda kameran",
    broken: "Kameran startade inte",
    storesOwn: "Butikens egen kod",
    unknown: "Vilken vara är det?",
  },
  notOnList: (ware: string) => `${capitalized(ware)} står inte på listan`,
  aboutDenied: "Öppna Inställningar i Chrome, sedan Webbplatsinställningar och Kamera. Tillåt den här sidan och skanna igen. Hjälper det inte har Chrome själv ingen kamera. Slå på den i mobilens inställningar för appar. Listan fungerar som vanligt under tiden.",
  aboutBroken: "Försök igen. Hjälper det inte kan en annan app använda kameran, så stäng den först. Listan fungerar som vanligt under tiden.",
  aboutStoresOwn: "Lösvikt har ofta en kod som butiken gör själv, så den går inte att spara. Bocka av varan på listan i stället.",
  remembers: "Vi minns koden till nästa gång.",
  whatIsIt: "Skriv vad det är",
  example: "Till exempel knäckebröd",
  noWare: "Skriv vad varan är.",
  toBasket: "Lägg i korgen",
  orChoose: "Eller välj från listan",
  addAsBought: "Lägg till som köpt",
  wrongWare: "Fel vara",
  /** "Laxfilé, 89 kr, ligger i korgen" */
  isInBasket: (row: ListRow, purchase: StorePurchase | undefined) => `${nameOf(row)}${purchase ? `, ${shoppingTexts.price(purchase)},` : ""} ligger i korgen`,
  wasInBasket: (row: ListRow) => `${nameOf(row)} ligger redan i korgen`,
};
