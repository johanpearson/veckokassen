import type { FoodGroup } from "@veckokassen/domain";
import { weekNumber } from "../week/week.texts";

const groups: Readonly<Record<FoodGroup, string>> = { fisk: "Fisk", vego: "Vego", kyckling: "Kyckling", kött: "Kött" };

export const statisticsTexts = {
  loading: "Räknar.",
  unreachable: "Vi når inte statistiken. Kontrollera nätet och öppna sidan igen.",
  costs: "Mat per vecka",
  aboutCosts: "Uppskattat, efter det ni har bockat av",
  noCosts: "Bocka av varor med pris på listan Mat, så visas veckans kostnad här.",
  noPrice: "Inga priser",
  week: (name: string) => `v. ${weekNumber({ name })}`,
  eaten: "Vad ni har ätit",
  nothingEaten: "Här ser ni hur mycket fisk, vego, kyckling och kött ni äter när en vecka med recept har gått.",
  share: ({ group, percent }: { readonly group: FoodGroup; readonly percent: number }) => `${groups[group]} ${percent} %`,
  unsure: (count: number) => (count === 1 ? "1 rätt är inte med, eftersom vi inte vet vad den innehåller." : `${count} rätter är inte med, eftersom vi inte vet vad de innehåller.`),
  common: "Era vanligaste rätter",
  noCommon: "Här står rätterna som ni har haft mer än en gång.",
  times: (count: number) => `${count} gånger`,
};
