export const longWare = "Körsbärstomater på kvist, 250 g";

export const sheetSampleTexts = {
  heading: "Ark",
  intro: "Stäng med drag i arkets överkant, krysset, bakåt eller ett tryck utanför. Innehållet i det långa arket ska gå att skrolla utan att arket följer med.",
  short: "Kort ark",
  shortTitle: longWare,
  choices: ["Har hemma", "Rätta pris", "Ta bort"],
  long: "Långt ark",
  longTitle: "Lägg till grönsaker och rotfrukter till torsdagens långkok",
  wares: ["Potatis", "Gul lök", "Vitlök", "Purjolök", "Morötter", "Palsternacka", "Rotselleri", "Jordärtskocka", "Kålrot", "Vitkål", "Grönkål", "Brysselkål", "Broccoli", "Blomkål", "Zucchini", "Aubergine"],
  busy: "Upptaget ark",
  busyTitle: "Spara veckan",
  aboutBusy: "Tryck på Spara och försök sedan stänga arket. Det ska ligga kvar i fyra sekunder och sedan stängas av sig självt.",
  save: "Spara",
  saving: "Sparar",
};

export const checkRowSampleTexts = {
  heading: "Rader på listan",
  intro: "Svep åt höger för att bocka av och åt vänster för Har hemma. Menyn på raden har samma val. Toalettpapperet går bara att svepa åt höger. Prova även att skrolla med fingret på en rad, och bakåtgesten från skärmkanten.",
  haveIt: "Har hemma",
  own: "Egna varor kan inte läggas i Har hemma.",
  atHome: (name: string) => `${name} ligger i Har hemma`,
};

/** In the order of the list. */
export const checkRowWares = [
  { name: longWare, quantity: "", about: "Extrapris för medlemmar, 2 för 50 kr", kind: "offer", kronor: 25 },
  { name: "Mellanmjölk", quantity: "1,5 l", kind: "fetched", kronor: 19 },
  { name: "Färsk ekologisk västerbottensostfyllning med rostade solroskärnor", quantity: "2 förpackningar", about: "Räcker till två recept", kind: "estimated", kronor: 118 },
  { name: "Toalettpapper", quantity: "", kind: "corrected", kronor: 59, isOwn: true },
  { name: "Gul lök", quantity: "3 st", kind: "estimated", kronor: 9, isChecked: true },
] as const;

export const choiceSampleTexts = {
  heading: "Val",
  weeks: "Visa listan för",
  week: [
    { value: "this", text: "Den här veckan" },
    { value: "next", text: "Nästa vecka" },
  ],
  sorting: "Ordning",
  order: [
    { value: "place", text: "Avdelning" },
    { value: "name", text: "Bokstavs\u00adordning" },
    { value: "price", text: "Pris" },
  ],
  wishes: "Önskemål",
  wish: ["Vegetariskt", "Snabbt", "Barnens favoriter", "Något som räcker till matlådor hela veckan", "Fisk"],
  places: "Avdelningar",
  place: ["Frukt och grönt", "Mejeri", "Skafferi"],
  pressed: (place: string) => `Du tryckte på ${place}`,
} as const;

export const priceSampleTexts = {
  heading: "Märken och priser",
  badges: [
    { tone: "sage", text: "Ni sparar 42 kr" },
    { tone: "terracotta", text: "Går ut i dag" },
    { tone: "ochre", text: "Uppskattat" },
    { tone: "mist", text: "Hämtat i morse" },
    { tone: "terracotta", text: "Innehåller kanske jordnötter eller andra nötter, kontrollera förpackningen" },
  ],
  prices: [
    { about: "Hämtat pris", kind: "fetched", kronor: 32 },
    { about: "Extrapris", kind: "offer", kronor: 25 },
    { about: "Uppskattat pris", kind: "estimated", kronor: 24 },
    { about: "Pris som hushållet har rättat", kind: "corrected", kronor: 1249 },
  ],
} as const;

export const cardSampleTexts = {
  heading: "Kort och karusell",
  milk: "Mjölkvit yta för innehåll, utan oskärpa.",
  tonight: "I kväll",
  dinner: "Ugnslax med dill och potatis",
  left: "Kvar att handla",
  leftCount: "14 varor",
  sum: "Hela veckan",
  sumKronor: 1248,
  store: "Billigaste butiken för hela listan",
  storeName: "Stormarknaden vid Järnvägstorget",
  saved: "Ni sparar 42 kr",
  yesterday: "Gårdagens middag",
  question: "I går: Linsbolognese. Blev den inte av?",
  no: "Vi åt den",
  yes: "Flytta",
  week: "Resten av veckan och rätter som inte har fått någon dag",
  days: ["Fredag", "Lördag", "Söndag", "Måndag"],
  oneDay: "En enda dag kvar, med en knapp vid rubriken",
  change: "Ändra",
  pressed: (day: string) => `Du tryckte på ${day.toLowerCase()}`,
};

export const toastSampleTexts = {
  heading: "Meddelanden",
  intro: "Meddelandet kommer ovanför dockan och försvinner efter åtta sekunder.",
  withUndo: "Med Ångra",
  removed: "Ugnslax med dill och potatis är borttagen",
  back: "Ugnslax med dill och potatis är tillbaka",
  withoutUndo: "Utan Ångra",
  saved: "Veckan är sparad",
  busy: "Upptaget",
  sending: "Ändringen skickas till hushållet",
};

export const dockSampleTexts = { heading: "Docka", intro: "Dockan ligger längst ner på sidan. Tryck på flikarna så flyttar sig markeringen. Sidan byts inte." };
