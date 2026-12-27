import type { HouseholdInApp } from "./households";

export const householdsTexts = {
  title: "Hushåll i appen",
  onlyYou: "Syns bara för dig som driver appen",
  explanation: "Du ser inte vad hushållen planerar eller handlar här.",
  loading: "Hämtar hushållen.",
  unreachable: "Vi når inte hushållen. Kontrollera nätet och försök igen.",
  notYours: "Den här sidan är bara för den som driver appen.",
  list: "Hushåll",
  people: ({ people }: HouseholdInApp) => (people === 1 ? "1 person" : `${people} personer`),
  prices: (hasStorePrices: boolean) => (hasStorePrices ? "Butikernas priser" : "Bara uppskattade priser"),
  pricesFor: ({ name }: HouseholdInApp) => `Butikernas priser för ${name}`,
  notSaved: "Det sparades inte. Kontrollera nätet och försök igen.",
  invite: "Bjud in ett nytt hushåll",
};
