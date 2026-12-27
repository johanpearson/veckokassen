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
  invite: "Bjud in ett nytt hushåll",
};
