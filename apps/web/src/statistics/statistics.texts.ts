import type { FoodGroup } from "@veckokassen/domain";
import { weekNumber } from "../week/week.texts";

const groups: Readonly<Record<FoodGroup, string>> = { fisk: "Fisk", vego: "Vego", kyckling: "Kyckling", kött: "Kött" };

export const statisticsTexts = {
  loading: "Räknar.",
  unreachable: "Vi når inte statistiken. Kontrollera nätet och öppna sidan igen.",
  costs: "Mat per vecka",
  aboutCosts: "Uppskattat, efter maten ni har bockat av",
  noCosts: "Kommer när ni bockar av mat med pris.",
  noPrice: "Inga priser",
  week: (name: string) => `v. ${weekNumber({ name })}`,
  /** Not over yet, so its sum can grow. */
  now: ", nu",
  eaten: "Vad ni har ätit",
  nothingEaten: "Kommer när en vecka med recept har gått.",
  groups,
  unsure: (count: number) => (count === 1 ? "1 rätt är inte med, eftersom vi inte vet vad den innehåller." : `${count} rätter är inte med, eftersom vi inte vet vad de innehåller.`),
  common: "Era vanligaste rätter",
  noCommon: "Kommer efter två veckor med samma rätt.",
  times: (count: number) => `${count} gånger`,
  reset: {
    open: "Återställ statistiken",
    question: "Återställa statistiken?",
    explanation: "Statistiken börjar om för hela hushållet. Kostnaden räknas från och med i morgon och rätterna i hela veckor. Det går inte att ångra. Recept, veckor, listor och förslag påverkas inte.",
    confirm: "Återställ",
    cancel: "Avbryt",
    statuses: { busy: "", notDone: "Det gick inte. Kontrollera nätet och försök igen." },
    done: "Statistiken är återställd.",
  },
};
