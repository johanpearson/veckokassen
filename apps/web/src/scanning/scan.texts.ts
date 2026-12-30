import type { ListRow } from "../shopping/list-rows";
import { correctPriceTexts } from "../shopping/correct-price.texts";

const capitalized = (ware: string) => correctPriceTexts.wareName({ name: ware });

export const scanTexts = {
  scan: "Skanna streckkod",
  titles: {
    camera: "Håll streckkoden i rutan",
    denied: "Appen får inte använda kameran",
    broken: "Kameran startade inte",
    noReader: "Skanningen gick inte att hämta",
    storesOwn: "Butikens egen kod",
    unknown: "Vilken vara är det?",
  },
  notOnList: (ware: string) => `${capitalized(ware)} står inte på listan`,
  aboutDenied: {
    android: "Öppna Inställningar i Chrome, sedan Webbplatsinställningar och Kamera. Tillåt den här sidan och skanna igen. Hjälper det inte har Chrome själv ingen kamera. Slå på den i mobilens inställningar för appar. Listan fungerar som vanligt under tiden.",
    iphone: "Stäng appen, öppna den igen och tillåt kameran när mobilen frågar. Frågar den inte, öppna Inställningar och tillåt kameran för Safari eller den webbläsare du använder. Listan fungerar som vanligt under tiden.",
  },
  aboutTryAgain: {
    broken: "Försök igen. Hjälper det inte kan en annan app använda kameran, så stäng den först. Listan fungerar som vanligt under tiden.",
    noReader: "Kontrollera nätet och försök igen. Hjälper det inte, stäng appen och öppna den igen. Efter första gången går det att skanna utan nät. Bocka av på listan så länge.",
  },
  aboutStoresOwn: "Lösvikt har ofta en kod som butiken gör själv, så den går inte att spara. Bocka av varan på listan i stället.",
  remembers: "Vi minns koden till nästa gång.",
  whatIsIt: "Skriv vad det är",
  example: "Till exempel knäckebröd",
  noWare: "Skriv vad varan är.",
  toBasket: "Lägg i korgen",
  orChoose: "Eller välj från listan",
  addAsBought: "Lägg till som köpt",
  wrongWare: "Fel vara",
  tryAgain: "Försök igen",
  scanOn: "Skanna vidare",
  aboutCamera: "Varan bockas av när koden har lästs.",
  nameOf: ({ item }: Pick<ListRow, "item">) => capitalized(item.name),
  isInBasket: "Ligger i korgen",
  wasInBasket: "Ligger redan i korgen",
};
