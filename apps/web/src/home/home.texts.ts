import type { ChildAge, Frequency } from "@veckokassen/domain";
import type { WeekPlan } from "../week/week-plan";
import { weekNumber } from "../week/week.texts";

const numbers = ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju"];

export const homeTexts = {
  ourRecipes: "Våra recept",
  family: "Vårt hushåll",
  stores: "Våra butiker",
  check: "Stickprov",
  /** On two lines, as in the design. */
  title: (week: { readonly name: string }, plan?: WeekPlan) => {
    const number = `Vecka ${weekNumber(week)}`;
    return plan ? `${number},\n${numbers[plan.dinners]} ${plan.dinners === 1 ? "middag" : "middagar"}` : number;
  },
  isFilledIn: "Förra veckans val är ifyllda.",
  adults: "Vuxna",
  children: "Barn",
  dinners: "Middagar",
  lunchboxes: "Matlådor",
  childAge: (index: number, children: readonly ChildAge[]) => (children.length === 1 ? "Barnets ålder" : `Ålder, barn ${index + 1}`),
  ages: { child_1_3: "1-3 år", child_4_9: "4-9 år", child_10_17: "10-17 år" },
  howOften: "Hur ofta?",
  frequency: (dinners: Frequency) => (dinners === null ? "Fritt" : String(dinners)),
  gladly: "Gärna",
  styles: { snabb: "Snabbt", enkel: "Enkelt", långkok: "Långkok", matlåda: "Bra matlåda" },
  price: "Pris",
  priceLevels: { budget: "Budget i kronor", cheapest: "Så billigt som möjligt", any: "Spelar ingen roll" },
  budget: "Budget, kr per vecka",
  wrongBudget: "Skriv ett belopp i hela kronor, från 1 till 99 999.",
  loadingPlan: "Hämtar valen.",
  problems: {
    unreachable: "Vi når inte valen. Kontrollera nätet och försök igen.",
    failed: "Valet sparades inte. Kontrollera nätet och försök igen.",
  },
  loading: "Hämtar hushållet.",
  unreachable: "Vi når inte hushållet. Kontrollera nätet och försök igen.",
  household: (people: number) => `Ditt hushåll: ${people} ${people === 1 ? "person" : "personer"}`,
  version: (commit: string) => `Version ${commit}`,
  findRecipes: "Hitta recept",
};
